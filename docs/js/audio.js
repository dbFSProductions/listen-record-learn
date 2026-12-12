// Recording, playback and analysis.
//
// The waveform and pitch algorithms are ports of the Swift originals, so both
// versions of the app show you the same picture of the same recording.

let sharedContext = null;

export function audioContext() {
  if (!sharedContext) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    sharedContext = new Ctor();
  }
  // iOS suspends the context until a user gesture touches it.
  if (sharedContext.state === "suspended") sharedContext.resume();
  return sharedContext;
}

// ---------------------------------------------------------------- recording

export class Recorder {
  constructor() {
    this.mediaRecorder = null;
    this.stream = null;
    this.chunks = [];
    this.analyser = null;
    this.levelData = null;
    this.startedAt = 0;
  }

  get isRecording() {
    return this.mediaRecorder?.state === "recording";
  }

  /** Waiting on the microphone: `start()` called and not yet recording. */
  get isStarting() {
    return Boolean(this.starting);
  }

  /**
   * iOS Safari records audio/mp4; other browsers prefer webm. Ask for what the
   * browser actually supports rather than assuming.
   */
  static preferredMimeType() {
    const candidates = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg"];
    for (const type of candidates) {
      if (window.MediaRecorder?.isTypeSupported?.(type)) return type;
    }
    return "";
  }

  /* Cancellable while it waits (v181). `cancel()` during the wait for the
     microphone — a second tap on Record, or leaving the page, both of which
     go through `stopEverything` — used to find nothing recording and do
     nothing, and the first start then opened the mic with no reference left
     to close it. Now the late stream is closed at once and start() rejects
     with an AbortError, which callers pass over in silence. Any failure after
     the mic is open closes it too. */
  async start() {
    this.cancelled = false;
    this.starting = true;
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
    } finally {
      this.starting = false;
    }
    if (this.cancelled) {
      stream.getTracks().forEach((track) => track.stop());
      throw new DOMException("Recording was cancelled before it started.", "AbortError");
    }
    this.stream = stream;
    try {
      this.begin();
    } catch (error) {
      this.teardown();
      throw error;
    }
  }

  begin() {
    // Live level metering, so the UI can show it's hearing you.
    const context = audioContext();
    const source = context.createMediaStreamSource(this.stream);
    this.source = source;
    this.analyser = context.createAnalyser();
    this.analyser.fftSize = 1024;
    this.levelData = new Uint8Array(this.analyser.fftSize);
    source.connect(this.analyser);

    const mimeType = Recorder.preferredMimeType();
    this.mediaRecorder = new MediaRecorder(this.stream, mimeType ? { mimeType } : undefined);
    this.chunks = [];
    this.mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) this.chunks.push(event.data);
    };
    this.mediaRecorder.start();
    this.startedAt = performance.now();
  }

  /** Current input level, 0–1. */
  level() {
    if (!this.analyser || !this.levelData) return 0;
    this.analyser.getByteTimeDomainData(this.levelData);
    let sum = 0;
    for (let i = 0; i < this.levelData.length; i++) {
      const value = (this.levelData[i] - 128) / 128;
      sum += value * value;
    }
    const rms = Math.sqrt(sum / this.levelData.length);
    return Math.min(1, rms * 4);
  }

  elapsed() {
    return this.isRecording ? (performance.now() - this.startedAt) / 1000 : 0;
  }

  /** Resolves with the recorded Blob, or null if it was too short to be real. */
  stop() {
    return new Promise((resolve) => {
      if (!this.mediaRecorder || this.mediaRecorder.state === "inactive") {
        resolve(null);
        return;
      }
      const duration = (performance.now() - this.startedAt) / 1000;
      this.mediaRecorder.onstop = () => {
        const blob = new Blob(this.chunks, { type: this.mediaRecorder?.mimeType || "audio/mp4" });
        this.teardown();
        // Anything under a fifth of a second is a mis-tap, not an attempt.
        resolve(duration > 0.2 && blob.size > 0 ? { blob, duration } : null);
      };
      this.mediaRecorder.stop();
    });
  }

  cancel() {
    this.cancelled = true;
    if (this.mediaRecorder?.state === "recording") this.mediaRecorder.stop();
    this.teardown();
  }

  teardown() {
    try {
      this.source?.disconnect();
    } catch {
      // Already disconnected.
    }
    this.source = null;
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    this.mediaRecorder = null;
    this.analyser = null;
    this.chunks = [];
  }
}

// ----------------------------------------------------------------- playback

// Two things are wrong with a stored clip as a thing to listen to, and both
// are fixed here, at play time only. Nothing below touches the stored blob,
// the analysis pipeline, or what goes to Azure for scoring: recordings are
// captured with autoGainControl off on purpose, and the pitch tracker needs
// that honest signal.
//
// Loudness. autoGainControl being off leaves a recording far quieter than the
// Azure voices, which made the you-vs-model comparison lopsided. Both halves
// are measured over their own speech and brought to the same line: a quiet
// take is boosted up to it, and a TTS clip that arrives above it is brought
// down. Matching is the whole job, so it has to work in both directions —
// only ever boosting left the model wherever Azure happened to put it, and
// Azure puts it above the line a recording can reach, so You stayed the
// quieter of the two however hard the boost worked. Boost-capped so a
// near-silent take doesn't become amplified hiss, and soft-limited on the way
// out so a peak can't clip.
//
// Dead air at the front. You tap record, then think, then speak, so playback
// opened with a second of nothing. It starts at speechStart() instead — the
// same clip-derived detector trimSilence() draws and times the clip by, so the
// picture, the sound and the pacing note all agree about where you began.
//
// Only the front, here. A Catalan final consonant is exactly the thing these
// decks teach you not to swallow, and a trailing trim that misjudges the
// threshold eats it — so playback leaves the tail alone, silence and all.

const TARGET_RMS = 0.16; // ≈ -16 dBFS over the speech, about where Azure lands
const MAX_BOOST = 12;
const CEILING = 0.98; // the loudest a boosted sample is allowed to come out
/* How far over the ceiling a peak may go before the gain is held back. The
   limiter exists to catch the occasional transient, so a plosive shouldn't
   also be allowed to veto the boost for the whole phrase the way a knock used
   to — at 1.0 the peak decides the gain again, just with a politer name.

   The number comes from the crest factor, the peak over the level of the
   words. The cap binds once the crest is over `CEILING * OVERSHOOT /
   TARGET_RMS`, so 1.25 covers everything up to a crest of about 7.7 — speech
   sits around 4 to 8, and a TTS clip is flatter than that, nearer 3. Past
   there this falls short of the line rather than limiting harder, which is
   the right way round: a clip a decibel quiet is a clip a decibel quiet, and
   a clip the limiter has reshaped is a clip that sounds wrong. */
const OVERSHOOT = 1.25;
const KNEE = 0.7; // above this the limiter starts bending rather than scaling
const LEAD_IN = 0.12; // seconds of the original quiet kept, so onsets survive
const MIN_TRIM = 0.15; // below this there's nothing worth rebuilding the clip for
const FRAME = 256; // the analysis window, so both halves count time the same way

const playbackCache = new WeakMap();

/* Where the speech starts, in samples, or 0 for "don't trim". The detector
   itself lives with the analysis half — the drawing and the duration need the
   same answer this does, and having two of them is what made the picture and
   the sound disagree. */
function speechStart(samples) {
  return speechBounds(samples)?.start ?? 0;
}

/* How loud the voice actually is, and how much room a boost has to leave —
   both read from the speech with transients thrown out, which is the whole
   fix here.

   A 20 ms knock — a tap on the phone as you reach for the stop button, the
   table, a plosive straight into the mic — is louder than anything you said,
   and it used to poison this twice over. It set `peak`, so `0.98 / peak`
   pinned the gain near 1.0 and `gain > 1.1` came out false, so *no boost was
   applied at all*; and it sat inside the trimmed region, so it dragged the
   average level up and asked for less gain in the first place. The phrase then
   played back exactly as faintly as it was recorded while the model played at
   full TTS level. Measured on a synthetic take needing 2.9× to reach TTS
   level: one click took it to 1.0×.

   Worse, it is a cliff rather than a slope. The same voice in the same room is
   boosted on the go with no knock in it and not on the go with one, which is
   what "the playback seems to have got quieter" actually looks like from the
   outside.

   So both numbers come from the frames that are plausibly voice, and that is
   a window with a lid and a floor. Anything more than four times the
   90th-percentile frame is a knock, not a word — twelve dB above a loud vowel
   is not something a person does mid-phrase. Anything under a fifth of it is
   the gap between two words, not a word either, and counting those is what
   made this measure the two halves differently: a recording pauses and a TTS
   clip is speech end to end, so the pauses dragged the recording's average
   down and asked for a boost that then overshot the model it was supposed to
   match. Both are now read over the words alone. Whatever the boost then
   overshoots by is caught by `softLimit` on the way out, rather than being
   allowed to veto the boost for the whole phrase. */
function voiceLevels(samples) {
  const frames = [];
  for (let at = 0; at + FRAME <= samples.length; at += FRAME) {
    frames.push({ at, level: rms(samples, at, at + FRAME) });
  }
  const wholeClip = () => ({
    level: rms(samples, 0, samples.length),
    headroom: samples.reduce((most, value) => Math.max(most, Math.abs(value)), 0),
  });
  if (frames.length < 8) return wholeClip();

  const sorted = frames.map((frame) => frame.level).sort((a, b) => a - b);
  const loud = sorted[Math.floor(0.9 * sorted.length)];
  const knock = loud * 4;
  const quiet = loud * 0.2;

  let energy = 0;
  let counted = 0;
  let headroom = 0;
  for (const frame of frames) {
    if (frame.level > knock) continue; // a knock, not a word
    if (frame.level < quiet) continue; // the gap between words, not a word
    energy += frame.level * frame.level * FRAME;
    counted += FRAME;
    for (let i = frame.at; i < frame.at + FRAME; i++) headroom = Math.max(headroom, Math.abs(samples[i]));
  }
  if (!counted || !headroom) return wholeClip();
  return { level: Math.sqrt(energy / counted), headroom };
}

/* What catches the overshoot. Anything above the knee is bent smoothly towards
   the ceiling instead of being clipped flat, so the one transient that does go
   over saturates rather than turning into a square-edged buzz. `tanh` has a
   slope of 1 at zero, so the curve meets the straight part cleanly and nothing
   below the knee is touched at all. */
function softLimit(value) {
  const magnitude = Math.abs(value);
  if (magnitude <= KNEE) return value;
  const over = (magnitude - KNEE) / (CEILING - KNEE);
  return Math.sign(value) * (KNEE + (CEILING - KNEE) * Math.tanh(over));
}

export async function forPlayback(blob) {
  if (playbackCache.has(blob)) return playbackCache.get(blob);
  let result = blob;
  try {
    const { samples, sampleRate } = await monoSamples(blob);
    // Read off the speech, not the whole clip: the lead-in's room noise has no
    // bearing on how loud the voice is or on how much room it needs.
    const { level, headroom } = voiceLevels(trimSilence(samples, sampleRate));

    // Towards the line from whichever side the clip is on. A boost is capped
    // — not past MAX_BOOST, and not so far that the limiter is doing more than
    // catching transients — but an attenuation has nothing to cap: bringing a
    // loud TTS clip down can neither clip nor amplify a room.
    const gain =
      level > 0 && headroom > 0
        ? Math.min(TARGET_RMS / level, MAX_BOOST, (CEILING * OVERSHOOT) / headroom)
        : 1;
    // Under a decibel either way is not worth rebuilding the clip for.
    const levelling = gain > 1.1 || gain < 0.9;

    const from = Math.max(0, speechStart(samples) - Math.round(LEAD_IN * sampleRate));
    const trimming = from / sampleRate >= MIN_TRIM;

    if (levelling || trimming) {
      const start = trimming ? from : 0;
      const prepared = new Float32Array(samples.length - start);
      // The limiter only runs when there is a boost to catch. A clip that is
      // merely being trimmed, or turned down, comes through sample for sample.
      const limiting = levelling && gain > 1;
      for (let i = 0; i < prepared.length; i++) {
        const sample = levelling ? samples[start + i] * gain : samples[start + i];
        prepared[i] = limiting ? softLimit(sample) : sample;
      }
      result = encodeWav(prepared, sampleRate);
    }
  } catch {
    // Undecodable blob — play it as it came.
  }
  playbackCache.set(blob, result);
  return result;
}

/* Sixteen silent samples, played once inside a real tap to buy every play
   after it. See `unlock` below. */
const SILENCE =
  "data:audio/wav;base64,UklGRjQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YRAAAAAAAAAAAAAAAAAAAAAAAAAA";

export class Player {
  constructor() {
    this.element = null;
    this.url = null;
    this.onEnded = null;
    this.unlocked = false;
    this.playToken = 0;
  }

  /* One element for the life of the page, and that is the whole of the iOS
     fix.

     Safari only lets a media element play without a user gesture once *that
     element* has been played from inside one. `play` used to build a
     `new Audio(url)` per clip, which handed it a fresh, never-unlocked element
     every single time — and it worked anyway whenever the clip was already in
     IndexedDB, because then `play()` still ran inside the tap that asked for
     it. It failed whenever the clip had to be fetched first, because four
     seconds of network puts the play well outside the gesture.

     That is exactly the shape of the report that found this: the Catalan
     voices that had already been heard once played, and the ones being heard
     for the first time answered *"The audio arrived but wouldn't play"* — the
     blob was there, `decodeAudioData` was fine, and `audio.play()` was refused.
     Azure's voices looked healthy for the same reason: a year of drilling has
     left almost every phrase cached. */
  ensure() {
    if (this.element) return this.element;
    const audio = new Audio();
    audio.preload = "auto";
    // Time-stretch rather than pitch-shift, so slow playback still sounds
    // like a person. Safari needs the webkit-prefixed form.
    audio.preservesPitch = true;
    audio.webkitPreservesPitch = true;
    audio.mozPreservesPitch = true;
    // Set once, on the element rather than per clip, since the element now
    // outlives the clip. `stop` clears `onEnded`, so a stopped clip's callback
    // never fires late.
    audio.onended = () => {
      const callback = this.onEnded;
      this.onEnded = null;
      callback?.();
    };
    this.element = audio;
    return audio;
  }

  /* Called from a real tap, before anything is awaited — see the pointerdown
     listener in app.js. Playing silence inside the gesture is what every later
     play borrows from. Deliberately forgiving: a browser that refuses it, or
     one that never needed it, costs nothing. */
  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    const audio = this.ensure();
    // Never interrupt a clip that is already playing to unlock an element that
    // is evidently already unlocked.
    if (audio.src && !audio.paused) return;
    try {
      audio.src = SILENCE;
      audio.play().then(() => audio.pause()).catch(() => {});
    } catch {}
  }

  async play(blob, { rate = 1, onEnded = null } = {}) {
    const audio = this.ensure();
    const token = ++this.playToken;
    const playable = await forPlayback(blob);
    if (token !== this.playToken) return null;
    audio.pause();
    const stale = this.url;
    this.url = URL.createObjectURL(playable);
    audio.src = this.url;
    // Revoked only once the element has been pointed somewhere else, so the
    // clip being replaced can never be read from a URL that has just gone.
    if (stale) URL.revokeObjectURL(stale);
    audio.playbackRate = rate;
    this.onEnded = onEnded;
    await audio.play();
    return audio;
  }

  /** Model then attempt, back to back — the most useful comparison there is. */
  async playBackToBack(modelBlob, attemptBlob, { rate = 1, gap = 350 } = {}) {
    await this.play(modelBlob, {
      rate,
      onEnded: () => setTimeout(() => this.play(attemptBlob, { rate }), gap),
    });
  }

  /* Stops the clip and keeps the element, which is the one thing that must not
     go back to how it was: throwing the element away would throw the unlock
     away with it, and the next play would be refused all over again. */
  stop() {
    this.playToken += 1;
    if (this.element) {
      this.element.pause();
      try {
        this.element.currentTime = 0;
      } catch {
        // A source that will not seek is still a source that has stopped.
      }
    }
    this.onEnded = null;
  }
}

// ----------------------------------------------------------------- analysis

/** Decode any audio blob to mono Float32 samples. */
export async function monoSamples(blob) {
  const buffer = await blob.arrayBuffer();
  const context = audioContext();
  const decoded = await context.decodeAudioData(buffer.slice(0));
  const frames = decoded.length;
  const channels = decoded.numberOfChannels;
  const samples = new Float32Array(frames);

  if (channels === 1) {
    samples.set(decoded.getChannelData(0));
  } else {
    for (let channel = 0; channel < channels; channel++) {
      const data = decoded.getChannelData(channel);
      for (let i = 0; i < frames; i++) samples[i] += data[i];
    }
    for (let i = 0; i < frames; i++) samples[i] /= channels;
  }
  return { samples, sampleRate: decoded.sampleRate };
}

function rms(samples, start, end) {
  let sum = 0;
  for (let i = start; i < end; i++) sum += samples[i] * samples[i];
  return Math.sqrt(sum / Math.max(1, end - start));
}

/* Where the speech is in a clip, in samples, or null when there is nothing to
   judge by — too short, all room, or all voice.

   The threshold is derived from the clip rather than fixed, and that is the
   whole point of this function. A fixed 0.015 RMS works in a quiet room and
   silently stops working in a normal one: `autoGainControl` is off, so a fan
   or a street outside puts the room itself above the line, the scan calls the
   first frame speech, and nothing is trimmed at all. It looks exactly like the
   feature having been reverted, because that is what it does — the drawn
   waveform opens with a second of dead air and the pacing note, which measures
   the trimmed clip, reports you at twice the model's length when you were
   close to it.

   So: take the quiet tenth of the clip as the room and the loud twentieth as
   the voice, and put the line between them. Speech has to clear it for three
   frames running at each end, so a click or a breath doesn't count as the
   first word or the last one. */
function speechBounds(samples) {
  const frames = [];
  for (let i = 0; i + FRAME <= samples.length; i += FRAME) frames.push(rms(samples, i, i + FRAME));
  if (frames.length < 8) return null;

  const sorted = [...frames].sort((a, b) => a - b);
  const at = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
  /* The room is read from the very quietest frames, not the quiet tenth. A TTS
     clip is speech almost end to end — its tenth percentile lands inside a
     syllable, which sets the line above the dips between them and shortens the
     model's measured length by a tenth. Where there is real room noise the two
     percentiles are within a few per cent of each other, so this costs nothing
     on the recordings and fixes the clip being compared against. */
  const room = at(0.02);
  const voice = at(0.95);
  if (voice < room * 2.5) return null; // all room, or all voice — nothing to cut

  /* Comfortably above the room, and capped well below the voice. Without the
     cap, a loud room drags `room * 3` up to the speech's own level and the
     scan starts eating syllables — the last one first, which is the consonant
     these decks exist to teach. Both ways of being wrong here should be "trim
     less", never "trim into the phrase". */
  const threshold = Math.min(Math.max(room * 3, voice * 0.1, 0.008), voice * 0.35);
  const RUN = 3;

  let start = null;
  let run = 0;
  for (let i = 0; i < frames.length; i++) {
    if (frames[i] > threshold) {
      if (++run >= RUN) {
        start = (i - RUN + 1) * FRAME;
        break;
      }
    } else run = 0;
  }
  if (start === null) return null;

  let end = samples.length;
  run = 0;
  for (let i = frames.length - 1; i >= 0; i--) {
    if (frames[i] > threshold) {
      if (++run >= RUN) {
        end = (i + RUN) * FRAME;
        break;
      }
    } else run = 0;
  }
  return { start, end: Math.min(samples.length, end) };
}

/* Kept past the last speech frame. The tail is where a Catalan final consonant
   lives, and it is quieter than the vowel before it — the release of a final
   -t sits under the line that found the word, so the detector stops at the
   vowel and this is what saves the consonant. A quarter-second of room on the
   end of the picture costs nothing; a swallowed -t is the sound the phrase was
   chosen to drill. */
const TAIL_PAD = 0.25; // seconds
const FIXED_THRESHOLD = 0.015; // what this file used to apply to every clip

/**
 * Drops leading and trailing near-silence so two clips line up on their
 * speech, not on however long you fumbled for the stop button — and so the
 * duration this reports is of the phrase, not of the room before it.
 *
 * The clip-derived bounds are the real answer; the fixed-threshold scan is the
 * fallback for a clip they can't judge (a pure tone, a clip under eight
 * frames), which is also what this function used to do to everything.
 */
export function trimSilence(samples, sampleRate = 48000) {
  if (!samples.length) return samples;
  const window = 256;
  const speech = speechBounds(samples);
  if (speech) {
    const end = Math.min(samples.length, speech.end + Math.round(TAIL_PAD * sampleRate));
    if (end > speech.start) return samples.subarray(speech.start, end);
  }

  let start = 0;
  while (start + window < samples.length && rms(samples, start, start + window) <= FIXED_THRESHOLD) {
    start += window;
  }
  let end = samples.length - window;
  while (end > start && rms(samples, end, end + window) <= FIXED_THRESHOLD) {
    end -= window;
  }
  if (end <= start) return samples;
  return samples.subarray(start, Math.min(end + window, samples.length));
}

/**
 * RMS envelope reduced to `bins` points, normalised to 0–1. Normalising per
 * clip is intentional: it makes a quiet recording and a loud TTS clip
 * visually comparable in shape, which is the point.
 */
export function waveform(samples, bins = 120) {
  if (!samples.length) return [];
  const binSize = Math.max(1, Math.floor(samples.length / bins));
  const envelope = [];
  for (let i = 0; i + 1 <= samples.length && envelope.length < bins; i += binSize) {
    envelope.push(rms(samples, i, Math.min(i + binSize, samples.length)));
  }
  while (envelope.length < bins) envelope.push(0);
  const peak = Math.max(...envelope);
  return peak > 0 ? envelope.map((v) => v / peak) : envelope;
}

/**
 * Fundamental frequency per frame, in Hz. `null` marks an unvoiced frame
 * (consonants, silence) — drawing those as gaps rather than as zero keeps the
 * contour honest.
 *
 * Normalised autocorrelation over a 40 ms window every 10 ms, searching
 * 60–400 Hz, which spans a male TTS voice and a raised question intonation.
 */
export function pitchContour(samples, sampleRate) {
  if (!sampleRate || !samples.length) return [];
  const frameLength = Math.floor(0.04 * sampleRate);
  const hopLength = Math.floor(0.01 * sampleRate);
  const minLag = Math.floor(sampleRate / 400);
  const maxLag = Math.floor(sampleRate / 60);
  if (frameLength <= maxLag || samples.length <= frameLength) return [];

  const starts = [];
  for (let start = 0; start + frameLength <= samples.length; start += hopLength) starts.push(start);
  const energies = starts.map((start) => {
    let energy = 0;
    for (let i = 0; i < frameLength; i++) energy += samples[start + i] * samples[start + i];
    return energy;
  });
  const gate = voicingGate(energies.map((e) => e / frameLength));
  return starts.map((start, i) =>
    energies[i] / frameLength <= gate ? null : fundamental(samples, start, frameLength, sampleRate, minLag, maxLag, energies[i])
  );
}

/* How loud a frame must be to be read for pitch at all.

   It was a fixed mean square of 0.0004 (an RMS of 0.02), from the Swift
   original. The model clip is loud and always cleared it; a recording is
   taken with autoGainControl off and often is not — a take that needs ten
   times the boost to reach TARGET_RMS has vowels under 0.02, so every frame
   was silence and the blue line never drew. Reported as *"it rarely shows any
   blue line"*. Measured on a synthetic statement at falling levels: 130 of 197
   frames voiced at speech RMS 0.16, 66 at 0.02, none at 0.013.

   So the gate is relative to the clip's own loud frames — a twentieth of the
   90th-percentile frame power, 13 dB under the vowels — and never stricter
   than the old number, so a clip that read before reads exactly as it did.
   The floor keeps digital silence and dither out. Autocorrelation is blind to
   scale, so nothing past this gate needed to change; it is still the 0.3
   periodicity test that tells a vowel from a room. */
const VOICING_GATE = 0.0004;
const VOICING_RELATIVE = 0.05;
const VOICING_FLOOR = 1e-7;

function voicingGate(powers) {
  if (!powers.length) return VOICING_GATE;
  const sorted = [...powers].sort((a, b) => a - b);
  const loud = sorted[Math.min(sorted.length - 1, Math.floor(0.9 * sorted.length))];
  return Math.min(VOICING_GATE, Math.max(VOICING_FLOOR, loud * VOICING_RELATIVE));
}

function fundamental(samples, offset, frameLength, sampleRate, minLag, maxLag, energy) {

  let bestLag = 0;
  let bestScore = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let correlation = 0;
    const count = frameLength - lag;
    if (count <= 0) break;
    for (let i = 0; i < count; i++) {
      correlation += samples[offset + i] * samples[offset + i + lag];
    }
    const normalised = correlation / Math.max(energy, Number.EPSILON);
    if (normalised > bestScore) {
      bestScore = normalised;
      bestLag = lag;
    }
  }
  // A weak peak means the frame isn't reliably periodic — call it unvoiced
  // rather than reporting a confident wrong number.
  if (!bestLag || bestScore <= 0.3) return null;
  return sampleRate / bestLag;
}

/**
 * Converts a Hz contour to semitones relative to that speaker's own median.
 *
 * This is what makes the overlay meaningful: your voice and the TTS voice sit
 * in different registers, so comparing raw Hz would just show that one of you
 * is lower. Relative semitones compare the melody, which is what you're
 * actually trying to copy.
 */
export function relativeSemitones(contour) {
  const voiced = contour.filter((v) => v != null).sort((a, b) => a - b);
  if (!voiced.length) return contour.map(() => null);
  const median = voiced[Math.floor(voiced.length / 2)];
  if (!(median > 0)) return contour.map(() => null);
  return contour.map((v) => (v > 0 ? 12 * Math.log2(v / median) : null));
}

/** Stretch a series onto a fixed number of points for a shared x-axis. */
export function resample(series, count) {
  if (count <= 0) return [];
  if (series.length < 2) return new Array(count).fill(series[0] ?? null);
  return Array.from({ length: count }, (_, i) => {
    const position = (i / (count - 1)) * (series.length - 1);
    return series[Math.round(position)];
  });
}

/** Full analysis of one clip. */
export async function analyse(blob) {
  const { samples, sampleRate } = await monoSamples(blob);
  const trimmed = trimSilence(samples, sampleRate);
  const speech = speechBounds(samples);
  return {
    envelope: waveform(trimmed),
    pitch: pitchContour(trimmed, sampleRate),
    /* Measured between the speech bounds, not across the drawn window: the
       tail pad protects the picture from losing a final consonant, and a TTS
       clip stops the moment it stops and has no room to pad into. Counting the
       pad would make every recording read a fifth slower than it is, which is
       the pacing note lying in the same direction the untrimmed lead-in used
       to make it lie. */
    duration: (speech ? speech.end - speech.start : trimmed.length) / sampleRate,
  };
}

// -------------------------------------------------- WAV conversion for Azure

/**
 * Azure's assessment wants 16 kHz mono 16-bit WAV. Recordings arrive as
 * mp4/webm, so decode, resample by hand (Safari has been unreliable about
 * arbitrary OfflineAudioContext rates) and rebuild a WAV.
 */
export async function toWav16k(blob) {
  const { samples, sampleRate } = await monoSamples(blob);
  const target = 16000;
  const resampled = resampleTo(samples, sampleRate, target);
  return encodeWav(padEnds(resampled, target), target);
}

/* The same WAV for a clip of any length, held to `maxSeconds`: what a voice
   note or a minute of somebody talking is turned into before Azure writes it
   down. It says how long the clip was and whether the end was left off, so
   the page can say so rather than quietly transcribing two thirds of it. */
export async function toWav16kClip(blob, maxSeconds) {
  const { samples, sampleRate } = await monoSamples(blob);
  const seconds = samples.length / sampleRate;
  const keep = Math.min(samples.length, Math.round(maxSeconds * sampleRate));
  const target = 16000;
  const resampled = resampleTo(keep < samples.length ? samples.subarray(0, keep) : samples, sampleRate, target);
  return { wav: encodeWav(padEnds(resampled, target), target), seconds, clipped: keep < samples.length };
}

/* A quarter of a second of silence at each end of what Azure is given.

   A recogniser decides where speech starts before it decides what it is, and
   a clip that opens on the first phoneme gives its endpointer nothing to
   settle against — so the first word is the one that pays, which is exactly
   the word this app kept being asked about. How much lead-in a take actually
   has is not something the app controls: it is the gap between the tap on the
   record button and the first sound, plus however long iOS takes to bring the
   capture session up, and it is different every time. That is variance in what
   Azure sees on takes that ought to be identical, and it lands on the first
   word. Padding takes the variable out: every clip now arrives with the same
   quiet run-up, however quick the tap was.

   Silence at the ends is not a pause in the middle, so fluency is untouched;
   the reference text and the word list are unchanged; and the samples between
   the pads are the same samples in the same order, so nothing about the speech
   itself is altered. It is the cheapest thing in the pipeline and the only
   part of it that is about how a recogniser works rather than how audio does.

   The tail is padded for the reason `TAIL_PAD` exists in playback: these decks
   teach final consonants, and the release of a final -t sits at the very edge
   of a clip that stopped when the speaker did. */
const AZURE_PAD = 0.25;

function padEnds(samples, rate) {
  const pad = Math.round(AZURE_PAD * rate);
  // A Float32Array is born zeroed, so the pads are silence already.
  const padded = new Float32Array(pad + samples.length + pad);
  padded.set(samples, pad);
  return padded;
}

/* This is the one place in the app that *down*samples, and it used to do it by
   linear interpolation alone — no low-pass first, which is the textbook way to
   alias a signal. The phone decodes a recording at 44.1 or 48 kHz and this
   takes it to 16 kHz, so everything the microphone picked up above 8 kHz came
   back folded into the speech band: an 11 kHz tone reappears at 5 kHz, right
   among the formants, and hiss spread over 8–24 kHz lands as a wash across
   1–7 kHz. Measured before the fix, an 11 kHz tone came through 1.8 dB under
   the 300 Hz "voice" beside it — not a subtlety, a second signal.

   What that costs is worst on the quietest sounds, because the folded noise
   does not get quieter with them: an unstressed clitic at the head of a phrase
   (`Em`, `Et`, `Es`) is the least energetic thing in the sentence and takes
   the same wash as the vowels. Reported from the phone as those phrases
   scoring badly, and — the part that made it a bug rather than an opinion — as
   Azure's *own* voice, played back into the microphone, scoring 58.

   So the kernel is a Blackman-windowed sinc, cut off below the new Nyquist and
   evaluated around each output position, which filters and resamples in one
   pass. Only what Azure hears changes: the waveforms, the pitch track and the
   trim all read `monoSamples` at the device's own rate and never come through
   here. Not an OfflineAudioContext, for the reason the comment above gives.

   Numbers, not eyes, for anything touched here — the checks are in the notes:
   a 300 Hz tone through unchanged, an 11 kHz tone gone rather than folded, the
   first and last 20 ms at full level, and the synthetic 150 Hz tone still
   reading 150 Hz. */
const SINC_ZEROS = 24; // zero crossings of the sinc kept each side
const SINC_ROLLOFF = 0.9; // cutoff, as a fraction of the lower Nyquist
const SINC_STEPS = 64; // kernel table entries per input sample

function resampleTo(samples, fromRate, toRate) {
  if (fromRate === toRate) return samples;
  const ratio = fromRate / toRate;
  const length = Math.floor(samples.length / ratio);
  const output = new Float32Array(length);
  if (!length) return output;

  // Cutoff in cycles per *input* sample: the lower of the two Nyquists, held
  // under it so the transition band is finished before the fold point.
  const cutoff = (SINC_ROLLOFF * 0.5) / Math.max(1, ratio);
  const half = Math.ceil(SINC_ZEROS / (2 * cutoff));

  /* The kernel, on a fine grid and read by interpolation — a Math.sin per tap
     per output sample would be a couple of million of them for a three-second
     take. Blackman rather than Hamming: the stopband is what this is for. */
  const table = new Float32Array(half * SINC_STEPS + 2);
  for (let i = 0; i < table.length; i++) {
    const x = i / SINC_STEPS;
    const t = 2 * cutoff * x;
    const sinc = t === 0 ? 1 : Math.sin(Math.PI * t) / (Math.PI * t);
    const window =
      x >= half ? 0 : 0.42 + 0.5 * Math.cos((Math.PI * x) / half) + 0.08 * Math.cos((2 * Math.PI * x) / half);
    table[i] = sinc * window;
  }

  for (let i = 0; i < length; i++) {
    const centre = i * ratio;
    const first = Math.max(0, Math.ceil(centre - half));
    const last = Math.min(samples.length - 1, Math.floor(centre + half));
    let sum = 0;
    let weight = 0;
    for (let j = first; j <= last; j++) {
      const step = Math.abs(centre - j) * SINC_STEPS;
      const k = step | 0;
      const fraction = step - k;
      const w = table[k] + (table[k + 1] - table[k]) * fraction;
      sum += samples[j] * w;
      weight += w;
    }
    /* Divided by the weight actually used rather than by a constant, which is
       what keeps the level right at the two ends: at the first and last output
       samples half the kernel hangs off the clip, and a fixed divisor would
       fade the take in and out. The first word is the one being scored. */
    output[i] = weight ? sum / weight : 0;
  }
  return output;
}

function encodeWav(samples, sampleRate) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeString = (offset, text) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };

  writeString(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }
  return new Blob([buffer], { type: "audio/wav" });
}
