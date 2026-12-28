// Model audio and pronunciation scoring.
//
// Azure's JavaScript Speech SDK is the supported way to reach the service from
// a browser (the REST endpoints are built for server-to-server and don't
// reliably send CORS headers). The SDK is vendored locally so the app keeps
// working offline once installed.
//
// An honest limitation of the web version: the browser's built-in speech
// synthesis can be *played* but not *captured*, so with no way to synthesise
// there is no model audio file to draw a waveform from or to A/B against.
// Listening still works; the visual comparison needs a real clip and the
// scoring needs Azure. On iOS the native app could capture its built-in voice
// to a file — Safari cannot.
//
// Model audio has two possible sources and scoring has one. A voice id says
// which: Azure's SDK below for the Neural voices, the Worker's /speak for the
// `say:` ones (see WORKER_VOICE in store.js). The assessment and the
// rehearsal chat's transcription are Azure's whatever voice is chosen —
// nothing else here can say which *sound* you missed.

import { audioStore, voiceFor, voiceMaxChars, voiceProvider, workerVoiceName, LANGUAGES, spokenFor } from "./store.js";
import { cardAssistant } from "./card-assistant.js";
import { toWav16k, toWav16kClip } from "./audio.js";

let sdkPromise = null;

/** Load the vendored SDK on demand — it's 370 KB, so not on first paint. */
function loadSDK() {
  if (window.SpeechSDK) return Promise.resolve(window.SpeechSDK);
  if (sdkPromise) return sdkPromise;
  sdkPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "vendor/speech-sdk.min.js";
    script.onload = () => {
      if (window.SpeechSDK) {
        resolve(window.SpeechSDK);
      } else {
        sdkPromise = null;
        script.remove();
        reject(new Error("Speech SDK loaded but didn't register."));
      }
    };
    script.onerror = () => {
      sdkPromise = null;
      script.remove();
      reject(new Error("Couldn't load the Azure Speech SDK."));
    };
    document.head.appendChild(script);
  });
  return sdkPromise;
}

function cacheKey(text, voice, language) {
  return `${language}|${voice}|${text}`;
}

/* Audio being made right now, by cache key. Real life starts the Listen audio
   the moment a phrase arrives, and a tap on Listen while that is still on its
   way must wait for it rather than pay for the same line a second time. */
const making = new Map();

export const speech = {
  lastError: null,

  /**
   * Model audio for a phrase, from cache when possible. Returns null when the
   * voice's provider isn't configured — the caller falls back to browser
   * speech, which is what a missing Azure key has always meant here.
   */
  async modelAudio(phrase, settings) {
    /* Both early returns clear the last error, and that matters now that
       `noVoice` prints it: a failure from a previous phrase must not be
       reported against this one, where the honest answer is that there is no
       provider to try rather than that something went wrong. */
    if (!phrase.text?.trim()) {
      this.lastError = null;
      return null;
    }
    if (!canSay(speakingVoice(phrase, settings), settings)) {
      this.lastError = null;
      return null;
    }

    /* `voiceFor` decides who says it — a voice the caller named, Real life's
       pinned one, the mix, or the drill voice — and `readableVoice` then asks
       whether they can manage this much text. The cache is keyed by voice, so
       a line heard in one voice is never served back in another. */
    const voice = speakingVoice(phrase, settings);
    const key = cacheKey(spokenFor(phrase, settings), voice, phrase.language);
    /* The cache read used to sit outside the try, so a database that would not
       open — a blocked version upgrade, storage evicted mid-session, private
       browsing — threw out of here, out of `loadPhrase`, and left the drill on
       "Generating audio…" for good with no way to say what had happened. A
       cache that cannot be read is a reason to synthesise, not to give up. */
    try {
      const cached = await audioStore.getModel(key);
      if (cached) return cached;
    } catch {
      // Nothing to report yet: the call below is still the real attempt.
    }

    const pending = making.get(key);
    if (pending) {
      const blob = await pending;
      /* A background warm swallows its error and resolves null. Joining one
         that failed must not end here — `lastError` would be empty and the
         drill would blame a missing key — so make it again, for real. */
      if (blob || !pending.warm) return blob;
    }
    const made = this.makeAudio(phrase, settings, voice, key);
    making.set(key, made);
    try {
      return await made;
    } finally {
      making.delete(key);
    }
  },

  async makeAudio(phrase, settings, voice, key) {
    try {
      /* Who says it is read off the voice id and nowhere else — see
         WORKER_VOICE in store.js. Everything either side of this line is
         shared: the same cache, the same key, the same blob, so a Matxa
         voice draws a waveform, plays at the drill's Slow rate and can be
         scored by *Check this card* exactly as an Azure one does. */
      const blob =
        voiceProvider(voice) === "worker"
          ? await speakThroughWorker(spokenFor(phrase, settings), phrase.language, voice, settings)
          : await this.synthesise(spokenFor(phrase, settings), phrase.language, settings, voice);
      // Failing to *keep* it is not failing to have it. A full or unavailable
      // store costs the offline copy, never the audio you just asked for.
      try {
        await audioStore.putModel(key, blob);
      } catch {}
      this.lastError = null;
      return blob;
    } catch (error) {
      this.lastError =
        voiceProvider(voice) === "worker"
          ? error?.message || "Couldn't reach the card assistant to say that."
          : describeAzureError(error);
      return null;
    }
  },

  /* Is this phrase already cached? Used to decide whether to show a spinner —
     which is why an unreadable database answers "no" rather than throwing.
     This is the first await in `loadPhrase`, before the drill has rendered
     anything at all, so a rejection here took the whole card off the screen:
     no phrase, no buttons, no way to tell what had happened. A question about
     a spinner should never be able to do that. */
  async isCached(phrase, settings) {
    /* The effective voice, not `settings.azureVoice`. It read the drill voice
       whatever the caller had asked for, so a line the chat partner had
       already said in *their* voice was reported uncached and painted a
       spinner over audio that was sitting in the store. Harmless while the
       only cost was a spinner; not harmless now that a miss can be a paid
       call, so the two agree on the voice — the same function, which is what
       keeps them agreeing as the mix and Real life's pinning arrive. */
    const voice = speakingVoice(phrase, settings);
    if (!canSay(voice, settings)) return false;
    const key = cacheKey(spokenFor(phrase, settings), voice, phrase.language);
    try {
      return Boolean(await audioStore.getModel(key));
    } catch {
      return false;
    }
  },

  async synthesise(text, language, settings, voice = settings.azureVoice) {
    const SDK = await loadSDK();
    // A dropped socket is tried once more — see `withOneRetry`. A fresh
    // synthesiser each time, since a closed one cannot be reused.
    return withOneRetry(() => synthesiseOnce(SDK, text, settings, voice));
  },

  /* Warm the cache for a whole deck so a session runs with no signal.

     Deliberately never called with a Matxa voice — Settings refuses, and the
     reason is manners as much as machinery: Azure's audio is bought by the
     month and arrives in milliseconds, where this would be four hundred
     requests at five seconds each, into a rate limit of twenty a minute, aimed
     at a free CPU box somebody else is paying for. Half an hour of hammering
     for a library you will drill anyway. The way to have a Matxa voice offline
     is to drill with it; each phrase is fetched once and kept. */
  async prefetch(phrases, settings, onProgress) {
    /* Azure's phrases only. With Mix voices on (the default) `voiceFor` deals
       most cards to ElevenLabs voices even when the drill voice is Azure's,
       and Settings' check reads only the drill voice — so the filter lives
       here, on the voice each card will actually be spoken in (v181). Those
       cards are skipped, not re-voiced: the drill would play the ElevenLabs
       clip anyway, so an Azure copy of it would be a download for nothing. */
    const drillable = phrases.filter(
      (p) => p.text?.trim() && voiceProvider(speakingVoice(p, settings)) === "azure"
    );
    let done = 0;
    let made = 0;
    let failedInARow = 0;
    for (const phrase of drillable) {
      /* Counted only once the clip is read back from the cache: a clip made
         and then refused by a full store plays now but not offline, and was
         counted as downloaded (Codex's follow-up). */
      if ((await this.modelAudio(phrase, settings)) && (await this.isCached(phrase, settings))) {
        made += 1;
        failedInARow = 0;
      } else if (++failedInARow >= 5) {
        break; // no signal, or a bad key: five in a row is not bad luck
      }
      onProgress?.(++done, drillable.length);
    }
    return { made, total: drillable.length, skipped: phrases.length - drillable.length };
  },

  /** Is this phrase's model audio, in the voice it will be spoken in, kept? */
  async isCached(phrase, settings) {
    const voice = speakingVoice(phrase, settings);
    try {
      return Boolean(await audioStore.getModel(cacheKey(spokenFor(phrase, settings), voice, phrase.language)));
    } catch {
      return false;
    }
  },

  /* Pre-warm the next card in the drill, only when Azure will speak it.
     Azure credit is plentiful (the owner's call, December 2026); ElevenLabs
     and the other Worker voices are not, so they are never fetched unasked.
     Runs without touching `lastError`, so a background failure never shows
     against the card on screen; `modelAudio` remakes after a failed warm. */
  async warmAzureNext(phrase, settings) {
    if (!phrase?.text?.trim() || !settings.hasAzure) return null;
    const voice = speakingVoice(phrase, settings);
    if (voiceProvider(voice) !== "azure") return null;
    const key = cacheKey(spokenFor(phrase, settings), voice, phrase.language);
    try {
      if (await audioStore.getModel(key)) return null;
    } catch {
      return null;
    }
    if (making.has(key)) return making.get(key).catch(() => null);
    const work = (async () => {
      try {
        const blob = await this.synthesise(spokenFor(phrase, settings), phrase.language, settings, voice);
        try {
          await audioStore.putModel(key, blob);
        } catch {}
        return blob;
      } catch {
        return null;
      }
    })();
    work.warm = true;
    making.set(key, work);
    try {
      return await work;
    } finally {
      making.delete(key);
    }
  },
};

/* The voice this text will actually be read in.

   Every voice has a ceiling on one reading and `voiceMaxChars` is the table —
   Matxa's is physics, ElevenLabs' is money, Azure has none worth the name.
   Over it the reading goes to the language's Azure voice instead. The drill,
   the replies and the rehearsal chat are far under every ceiling (the longest
   phrase in the library is 53 characters), so this only ever catches the
   reader's pages, stories and articles — and since the ceilings differ, which
   of those it catches now depends on the voice as well as the length.

   Which voice it is in the first place is `voiceFor`'s question and not this
   one: this only ever asks whether the voice already chosen can manage this
   much text. Real life's pinning and the mix both happen one step earlier.

   With no Azure key there is nothing to hand it to, and the Worker voice is
   kept so the caller gets the honest failure rather than a silent swap to
   nothing. A drill voice that is already Azure's is handed back untouched, so
   this never overrides a voice you chose — it only ever declines a Worker one.
   The cache key is built from what this returns, so a page read by Azure is
   stored as Azure's and never served back as Matxa's. */
function readableVoice(voice, phrase, settings) {
  if (voiceProvider(voice) !== "worker") return voice;
  if ((phrase.text || "").length <= voiceMaxChars(voice, phrase.language)) return voice;
  if (!settings.hasAzure) return voice;
  /* An Azure voice by name rather than `defaultVoice`, which answers with
     whatever the language's list leads with and could one day lead with a
     Worker voice — the one thing this must never hand back. */
  const azure = (LANGUAGES[phrase.language]?.voices ?? []).find((v) => voiceProvider(v.id) === "azure");
  return azure?.id ?? voice;
}

/* The voice this phrase is actually spoken in: who says it, then whether they
   can manage this much of it. Everything that synthesises goes through here,
   `isCached` included — the two have to agree on the voice or the drill paints
   a spinner over audio that is already in the store, which is exactly what
   used to happen when one of them read the drill voice and the other did not. */
function speakingVoice(phrase, settings) {
  return readableVoice(voiceFor(phrase, settings), phrase, settings);
}

/* Can this device speak in this voice at all? Azure's need the speech key,
   the Worker's need the card assistant, and either can be missing — in which
   case there is no model audio and the caller falls through to the browser
   voice, exactly as it always did with no Azure key. */
function canSay(voice, settings) {
  return voiceProvider(voice) === "worker" ? settings.hasAssistant : settings.hasAzure;
}

/* The Worker's /speak, unpacked into the same kind of Blob the Azure SDK
   hands back, so nothing above this line has to know which one answered.
   base64 in, bytes out — the drawing's shape, and for the drawing's reason:
   what the phone keeps is a blob in IndexedDB, so a URL into someone else's
   CDN would trade the offline story for one saved request. */
async function speakThroughWorker(text, language, voice, settings) {
  const { audio } = await cardAssistant.speak(
    { text, language, voice: workerVoiceName(voice) },
    settings
  );
  if (!audio?.data) throw new Error("The card assistant sent back no audio.");
  const binary = atob(audio.data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: audio.mimeType || "audio/mpeg" });
}

// ---------------------------------------------- browser speech (play only)

export const browserSpeech = {
  /** Best available browser voice for a language, or null. */
  voiceFor(language) {
    const voices = window.speechSynthesis?.getVoices?.() ?? [];
    const exact = voices.filter((v) => v.lang?.replace("_", "-") === language);
    if (exact.length) return exact.find((v) => v.localService) ?? exact[0];
    const prefix = language.slice(0, 2);
    const loose = voices.filter((v) => v.lang?.toLowerCase().startsWith(prefix));
    return loose[0] ?? null;
  },

  available(language) {
    return Boolean(window.speechSynthesis && this.voiceFor(language));
  },

  /* iOS will take an utterance, report a voice for the language, and then
     simply never say it — after an <audio> element has played, with the ringer
     switch off, or for no reason it will admit to. `speechSynthesis.speak`
     returns nothing and throws nothing, so the app had no way to tell that
     apart from working, and the button did nothing and said nothing.

     `onSilent` closes that: if the utterance has neither started nor been
     queued a beat later, nothing is going to come out and the caller can say
     so. Deliberately a callback rather than a promise — speaking is fire and
     forget, and only the failure is worth waiting around for. */
  speak(text, language, { rate = 1, onSilent = null, onEnd = null, deck = null } = {}) {
    if (!window.speechSynthesis) return false;
    this.stop();
    const utterance = new SpeechSynthesisUtterance(spokenFor({ text, language, deck }));
    const voice = this.voiceFor(language);
    // Assigning a voice can throw if the list went stale under us, and a throw
    // here would come out of the click handler as nothing at all. The default
    // voice for the utterance's `lang` is a better outcome than silence.
    try {
      if (voice) utterance.voice = voice;
    } catch {}
    utterance.lang = language;
    utterance.rate = rate;
    let started = false;
    utterance.onstart = () => (started = true);
    /* `onEnd` is for a long text with a Stop button beside it: the page has
       to know when the reading finished on its own so the button can go back
       to Listen. A cancel fires `onend` too on most engines (and `onerror`
       on some), so both hand back to the caller, which is what a Stop wants. */
    utterance.onend = () => onEnd?.();
    utterance.onerror = (event) => {
      if (event?.error === "interrupted" || event?.error === "canceled") onEnd?.();
      else onSilent?.();
    };
    window.speechSynthesis.speak(utterance);
    if (onSilent) {
      this.silentTimer = setTimeout(() => {
        const busy = window.speechSynthesis.speaking || window.speechSynthesis.pending;
        if (!started && !busy) onSilent();
      }, 800);
    }
    return true;
  },

  stop() {
    // Stopped is not silent: no "No sound came out" for a voice you cut off.
    clearTimeout(this.silentTimer);
    window.speechSynthesis?.cancel();
  },
};

// ------------------------------------------------------------------ scoring

export const scoring = {
  lastError: null,
  /* The recordings Azure ran on and heard no speech in (NoMatch), kept by
     recording because two goes can be in flight at once: a single flag let one
     go read the other's answer. A failed connection is not in here: that go
     was spoken, just not scored. */
  silent: new WeakSet(),
  heardNothing(recordingBlob) {
    return this.silent.has(recordingBlob);
  },

  /**
   * Pronunciation assessment for one recording. Catalan is on Azure's
   * supported locale list, so this returns real per-phoneme detail.
   */
  async score(recordingBlob, phrase, settings) {
    this.lastError = null;
    if (!settings.hasAzure) {
      this.lastError = "Scoring needs an Azure key — add one in Settings.";
      return null;
    }

    try {
      const SDK = await loadSDK();
      const wav = await toWav16k(recordingBlob);
      const file = new File([wav], "attempt.wav", { type: "audio/wav" });

      // One retry on a dropped socket — see `withOneRetry`. The recogniser is
      // rebuilt inside `recogniseOnce`, since a closed one cannot be reused.
      const result = await withOneRetry(() =>
        recogniseOnce(SDK, settings, phrase.language, file, (recogniser) => {
          const assessment = new SDK.PronunciationAssessmentConfig(
            phrase.text,
            SDK.PronunciationAssessmentGradingSystem.HundredMark,
            SDK.PronunciationAssessmentGranularity.Phoneme,
            true // enableMiscue — catches skipped and inserted words
          );
          assessment.applyTo(recogniser);
        })
      );

      if (result.reason === SDK.ResultReason.NoMatch) {
        this.silent.add(recordingBlob);
        this.lastError =
          "Azure couldn't make out any speech — try again, a bit closer to the mic.";
        return null;
      }

      const pa = SDK.PronunciationAssessmentResult.fromResult(result);
      const all = (pa.detailResult?.Words ?? []).map((word) => ({
        word: word.Word,
        score: word.PronunciationAssessment?.AccuracyScore ?? null,
        errorType: word.PronunciationAssessment?.ErrorType ?? null,
        phonemes: (word.Phonemes ?? []).map((p) => ({
          phoneme: p.Phoneme,
          score: p.PronunciationAssessment?.AccuracyScore ?? null,
        })),
      }));

      /* v179: Azure's miscue list puts a word it heard that is not in the
         phrase (an Insertion) among the phrase's own words, with a score of
         its own. Say *barra* as *pa* and the list read una · pa 54 · barra 0
         · de · pa 100, reported as *"it seems to grade me twice on pa"*. The
         phrase's words stay in `words`, the only list anything scores or
         chips; what was heard besides goes in `extra`, shown as a line. */
      const words = all.filter((word) => word.errorType !== "Insertion");
      const extra = all.filter((word) => word.errorType === "Insertion").map((word) => word.word);
      return {
        extra,
        overall: pa.pronunciationScore ?? null,
        accuracy: pa.accuracyScore ?? null,
        fluency: pa.fluencyScore ?? null,
        completeness: pa.completenessScore ?? null,
        transcript: result.text || null,
        words,
        engine: "Azure",
      };
    } catch (error) {
      this.lastError = describeAzureError(error);
      return null;
    }
  },
};

/* Free recognition, for the rehearsal chat: what did they say, with no
   reference text to score it against. The same SDK, the same 16k WAV and the
   same error reading as `score`, minus the assessment — a `SpeechRecognizer`
   with nothing applied to it transcribes. Resolves with the text, or null with
   `transcribeError` set, so the chat can say why nothing landed in the box. */
export const transcription = {
  lastError: null,

  async transcribe(recordingBlob, language, settings) {
    this.lastError = null;
    if (!settings.hasAzure) {
      this.lastError = "Speaking your line needs an Azure key — add one in Settings, or use the keyboard's dictation key.";
      return null;
    }
    try {
      const SDK = await loadSDK();
      const wav = await toWav16k(recordingBlob);
      const file = new File([wav], "turn.wav", { type: "audio/wav" });
      const result = await withOneRetry(() => recogniseOnce(SDK, settings, language, file));
      if (result.reason === SDK.ResultReason.NoMatch) {
        this.lastError = "Azure couldn't make out any speech — try again, a bit closer to the mic.";
        return null;
      }
      const text = (result.text || "").trim();
      if (!text) {
        this.lastError = "Azure heard nothing it could write down. Try again.";
        return null;
      }
      return text;
    } catch (error) {
      this.lastError = describeAzureError(error);
      return null;
    }
  },
};

/* The most audio one go will write down. The message reader takes 2500
   characters and Catalan runs at about fifteen a second, so three minutes is
   roughly a full box; a longer clip is cut there and the page says so. */
export const LISTEN_MAX_SECONDS = 180;

/* Audio in, text out: a whole clip written down, however many sentences it
   holds. `transcribe` above is one utterance — `recognizeOnceAsync` stops at
   the first pause, which is right for a line said into the chat and wrong for
   a voice note. This runs the recogniser continuously until the file ends.

   Resolves with `{ text, seconds, clipped }`, or null with `lastError` set.
   `onText` is handed the transcript so far as each sentence lands, so the box
   can fill while a long note is still being read. */
transcription.listen = async function (audioBlob, language, settings, onText) {
  this.lastError = null;
  if (!settings.hasAzure) {
    this.lastError = "Writing down audio needs an Azure key — add one in Settings.";
    return null;
  }
  let clip;
  try {
    clip = await toWav16kClip(audioBlob, LISTEN_MAX_SECONDS);
  } catch {
    this.lastError = "That file couldn't be opened as audio. A voice note saved as .m4a, .mp3, .wav or .opus should work.";
    return null;
  }
  try {
    const SDK = await loadSDK();
    const file = new File([clip.wav], "clip.wav", { type: "audio/wav" });
    const segments = await withOneRetry(() =>
      recogniseAll(SDK, settings, language, file, (soFar) => onText?.(joinSegments(soFar)))
    );
    const text = joinSegments(segments);
    if (!text) {
      this.lastError = "Azure couldn't make out any speech in that.";
      return null;
    }
    return { text, seconds: clip.seconds, clipped: clip.clipped };
  } catch (error) {
    this.lastError = describeAzureError(error);
    return null;
  }
};

/* Sentences into paragraphs. Azure hands back one result per stretch of
   speech with where it started and how long it ran, in 100-nanosecond ticks;
   a gap of more than a second and a half between two of them is the speaker
   stopping to think, or the next voice note, and reads as a new paragraph —
   which is what the reading page splits on. Without timings it is one block. */
const PARAGRAPH_GAP = 1.5 * 1e7;

export function joinSegments(segments) {
  let text = "";
  let lastEnd = null;
  for (const segment of segments) {
    if (!segment.text) continue;
    const gap = lastEnd != null && Number.isFinite(segment.offset) ? segment.offset - lastEnd : 0;
    text += text ? (gap > PARAGRAPH_GAP ? "\n\n" : " ") : "";
    text += segment.text;
    lastEnd = Number.isFinite(segment.offset) && Number.isFinite(segment.duration) ? segment.offset + segment.duration : null;
  }
  return text;
}

/* Continuous recognition over one WAV, on a fresh recogniser. It ends when
   the file does: the SDK cancels with EndOfStream and then stops the session,
   and whichever arrives first settles it. A cancellation that is an error —
   a refused key, a dropped socket — rejects, so `withOneRetry` and
   `describeAzureError` read it exactly as they read the one-shot path. */
function recogniseAll(SDK, settings, language, file, onSegments) {
  const config = SDK.SpeechConfig.fromSubscription(settings.azureKey.trim(), settings.azureRegion.trim());
  config.speechRecognitionLanguage = language;
  const recogniser = new SDK.SpeechRecognizer(config, SDK.AudioConfig.fromWavFileInput(file));
  return new Promise((resolve, reject) => {
    const segments = [];
    let settled = false;
    const finish = (error) => {
      if (settled) return;
      settled = true;
      const done = () => {
        try {
          recogniser.close();
        } catch {
          /* Already closed. */
        }
        if (error) reject(error);
        else resolve(segments);
      };
      try {
        recogniser.stopContinuousRecognitionAsync(done, done);
      } catch {
        done();
      }
    };
    recogniser.recognized = (_, event) => {
      const result = event?.result;
      const text = (result?.text || "").trim();
      if (result?.reason !== SDK.ResultReason.RecognizedSpeech || !text) return;
      segments.push({ text, offset: Number(result.offset), duration: Number(result.duration) });
      onSegments?.(segments);
    };
    recogniser.canceled = (_, event) => {
      if (event?.reason === SDK.CancellationReason.Error) {
        finish(new Error(event.errorDetails || "Azure cancelled the request."));
      } else {
        finish();
      }
    };
    recogniser.sessionStopped = () => finish();
    recogniser.startContinuousRecognitionAsync(
      () => {},
      (error) => finish(new Error(error))
    );
  });
}

/* One synthesis, on a fresh synthesiser. The SDK's objects are single-use once
   closed, which is why the retry below rebuilds rather than re-asks. A null
   audio config stops the SDK playing it through the speakers and hands us the
   bytes instead. */
function synthesiseOnce(SDK, text, settings, voice) {
  const config = SDK.SpeechConfig.fromSubscription(settings.azureKey.trim(), settings.azureRegion.trim());
  config.speechSynthesisVoiceName = voice;
  config.speechSynthesisOutputFormat = SDK.SpeechSynthesisOutputFormat.Audio24Khz96KBitRateMonoMp3;
  const synthesiser = new SDK.SpeechSynthesizer(config, null);
  return new Promise((resolve, reject) => {
    synthesiser.speakTextAsync(
      text,
      (result) => {
        synthesiser.close();
        if (result.reason === SDK.ResultReason.SynthesizingAudioCompleted && result.audioData?.byteLength) {
          resolve(new Blob([result.audioData], { type: "audio/mpeg" }));
        } else {
          reject(new Error(result.errorDetails || "Azure returned no audio."));
        }
      },
      (error) => {
        synthesiser.close();
        reject(new Error(error));
      }
    );
  });
}

/* One recognition of a WAV, on a fresh recogniser, with `prepare` given the
   recogniser before it runs (the scorer applies its assessment there; the
   chat's transcription applies nothing). A cancelled result is thrown from in
   here rather than read by the caller, so that a cancellation whose reason is
   a dropped socket is the thing the retry catches. */
async function recogniseOnce(SDK, settings, language, file, prepare = () => {}) {
  const config = SDK.SpeechConfig.fromSubscription(settings.azureKey.trim(), settings.azureRegion.trim());
  config.speechRecognitionLanguage = language;
  const recogniser = new SDK.SpeechRecognizer(config, SDK.AudioConfig.fromWavFileInput(file));
  prepare(recogniser);
  const result = await new Promise((resolve, reject) => {
    recogniser.recognizeOnceAsync(
      (r) => {
        recogniser.close();
        resolve(r);
      },
      (error) => {
        recogniser.close();
        reject(new Error(error));
      }
    );
  });
  if (result.reason === SDK.ResultReason.Canceled) {
    const details = SDK.CancellationDetails.fromResult(result);
    throw new Error(details.errorDetails || "Azure cancelled the request.");
  }
  return result;
}

/* A socket Azure never answered on. WebSocket close code 1006 is the socket
   going away with no close frame and no HTTP status — "Unable to contact
   server. StatusCode: 1006" in the SDK's words. A bad key is a 401 with a
   sentence attached, so this is not a wrong key; but it is not only the
   network either. Reported from the phone on 5G, on Save and Test and on
   scoring alike, with the Worker's own voice working throughout — and the
   cause turned out to be a spent Azure budget: a resource its spending cap
   has switched off refuses the handshake with no status at all, which is
   indistinguishable from a dropped connection. So the message names the
   budget first. The retry still stands: a cap costs one extra go, a real
   drop is saved by it. */
export function droppedSocket(error) {
  return /\b1006\b|Unable to contact server|Connection was closed/i.test(String(error?.message ?? error ?? ""));
}

/* Try once, and on a dropped socket only, wait a moment and try once more.

   One dropped socket used to cost the whole go — the recording you had just
   made, scored by nobody, falling through to *Couldn't reach Azure* — and a
   drop on a mobile connection is very often a one-off: the handshake that
   fell into a cell hand-off, the carrier's NAT closing an idle port. One
   retry catches that; a second would only make a real outage take twice as
   long to report. Anything that is not a drop is thrown straight through, so
   a bad key is still refused once and at once. The retried error is marked,
   so the message can say both goes failed. */
export const RETRY_WAIT_MS = 1200;

export async function withOneRetry(attempt, { wait = RETRY_WAIT_MS, retryOn = droppedSocket } = {}) {
  try {
    return await attempt();
  } catch (error) {
    if (!retryOn(error)) throw error;
    await new Promise((resolve) => setTimeout(resolve, wait));
    try {
      return await attempt();
    } catch (again) {
      if (again && typeof again === "object") again.retried = true;
      throw again;
    }
  }
}

function describeAzureError(error) {
  const message = String(error?.message ?? error ?? "");
  if (/401|403|Forbidden|Unauthorized/i.test(message)) {
    return "Azure rejected the key. Check the key, and that the region matches the resource.";
  }
  if (/429/i.test(message)) return "Azure rate limit reached. Wait a moment and try again.";
  if (droppedSocket(error)) {
    return `Azure dropped the connection before answering (1006)${
      error?.retried ? ", twice" : ""
    }. That is not a wrong key. Check the Azure budget first — a resource its spending cap has switched off fails exactly like this — then Wi-Fi, then try again in a minute.`;
  }
  if (/network|fetch|Failed to fetch|ECONN/i.test(message)) {
    return "Couldn't reach Azure — check your connection.";
  }
  return message || "Something went wrong talking to Azure.";
}
