// Real life: the ask box, the message box, and audio in / text out (Record, Upload a voice note).

import { library, settings, LANGUAGES, QUICK_DECK, MY_PHRASES, messages } from "./store.js";
import { Recorder } from "./audio.js";
import { speech, transcription, LISTEN_MAX_SECONDS } from "./speech.js";
import { cardAssistant, WORKER_LIMITS } from "./card-assistant.js";
import {
  TILE_BY_KEY, autosize, esc, foldCard, limitField, overLimit, pageHead, placeKey, state, stopEverything, toast, view,
} from "./core.js";
import { render } from "./app.js";
import { firstLine, isMessage, keepNoteAudio } from "./message.js";
import { showPhrase } from "./phrase.js";
import { startDeck } from "./practice.js";
import { sayAloud } from "./voices.js";

/* Audio into the message box: how many files one pick reads, and how much
   text one reading takes — the Worker's own MESSAGE_CHARS, said here so the
   page can warn rather than gloss two thirds of a transcript in silence. */
const AUDIO_FILES_MAX = 4;
const MESSAGE_MAX_CHARS = 2500;

/* Real life's cards still being finished, by phrase id: the Listen audio
   being made, and the notes being written. Module-level rather than inside
   renderQuick, so leaving the page and coming back finds them still going. */
const warming = new Set();
const writingNotes = new Set();

/* Send to Spanish (and back): the language a Real life phrase can also be
   asked in, and what has been sent — the phrase id here to the id of the
   card it made there — so the answer card shows it after a repaint. The line
   and place it was asked with are kept for the same card, because the other
   language is asked the same question rather than handed a translation. */
const SEND_TO = { "ca-ES": "es-ES", "es-ES": "ca-ES" };
const sentTo = new Map();
const sending = new Set();
const askedWith = new Map();

/* The place is for this visit to Real life. Leaving it (render() in app.js
   clears it) or putting the app away for a while ends the visit; a quick
   look at a message and back does not. On iOS a home-screen app is rarely
   closed, only suspended, so "away a while" is what closing looks like. */
const AWAY_ENDS_VISIT_MS = 15 * 60 * 1000;
let hiddenAt = null;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    hiddenAt = Date.now();
    return;
  }
  if (hiddenAt && Date.now() - hiddenAt > AWAY_ENDS_VISIT_MS) {
    state.quickWhere = "";
    const box = document.getElementById("quick-where");
    if (box) box.value = "";
  }
  hiddenAt = null;
});

/* "Spanish", not "Spanish (Spain)". */
function languageWord(code) {
  return (LANGUAGES[code]?.englishName ?? code).replace(/\s*\(.*\)$/, "");
}

function listenLabel(phrase) {
  return warming.has(phrase.id) ? `Listen <span class="spinner quick-warming"></span>` : "Listen";
}

/* Quick: the phrase you need in the next thirty seconds.

   Everything else in this app is practice arranged in advance — a deck you
   picked, a card somebody wrote. This is the other direction: you are outside
   a pharmacy, you do not know how to ask for your medicine, and you have about
   as long as it takes to open the door. So it is one box, one button, the
   phrase, and a Listen you can hit twice on the way in.

   Three decisions worth keeping:

   - **It writes an ordinary card into an ordinary deck.** `QUICK_DECK` is a
     deck name and nothing else, so what Quick collects drills, stars, scores,
     levels up, edits, exports and shows in Decks with everything else. That is
     the whole point of the feature rather than a detail of it: the phrases you
     needed in real life are the best deck in the app, and they only become one
     if asking for them files them. Resist giving these cards a flag — the same
     argument About me's cards make.
   - **It saves without asking, and can be undone in one tap.** The Add tab is
     deliberate about Save because you are composing there. Here you are
     standing in a doorway, and a card you have to remember to keep is a card
     you lose. *Don't keep it* is the way back, and it is one tap because the
     mistake is cheap.
   - **It goes through `/complete-card` with one extra field**, rather than
     earning an endpoint of its own. What it wants *is* a card, and card
     generation is already the small fast call — see what replies did to the Add
     tab. The field is `ask`: your line as you typed it, which the Worker is
     told to read as a request and never as text to translate. It is set only
     when it is there, so the prompt both sister apps get is byte-identical.
     `worker/tools/card-test.mjs` asserts exactly that. */
export function renderQuick() {
  const language = LANGUAGES[settings.language];

  /* Two boxes and two folded lists. The chat starter and the reader's row
     were here too, for a while — see TILES for why they are squares of their
     own now. */
  view.innerHTML = `
    ${pageHead(
      "quick",
      TILE_BY_KEY.quick.title,
      "A phrase you need, a message you got",
      `<button class="link" id="quick-home" data-go-home="1">‹ Home</button>`
    )}
    ${
      settings.hasAssistant
        ? `<div class="card">
             ${/* v177: the place first, then what to say — you know where you
                  are before you know the words. */ ""}
             <label class="field"><span>Where are you?</span>
               <input id="quick-where" type="text" lang="en-GB" autocomplete="off" value="${esc(state.quickWhere || "")}"></label>
             <label class="field"><span>What do you want to say?</span>
               <textarea id="quick-ask" lang="en-GB" rows="2"></textarea></label>
             <button class="btn btn-primary" id="quick-go" style="width:100%">Get the phrase</button>
             <div class="notice bad" id="quick-error" hidden></div>
           </div>`
        : `<div class="notice">Real life needs the card assistant. Set it up in Settings and this becomes a box
             you can ask for a phrase from and a message reader.</div>`
    }
    <div id="quick-answer"></div>
    ${
      settings.hasAssistant
        ? `<div class="card quick-message-card">
             <label class="field"><span>Got a message? Paste it here${settings.hasAzure ? " — or let the app listen" : ""}.</span>
               <textarea id="msg-text" lang="${esc(settings.language)}" rows="3" autocapitalize="none"></textarea></label>
             ${
               settings.hasAzure
                 ? `<div class="btn-row msg-audio-row">
                      <button class="btn btn-hue hue-orange" id="msg-record" aria-pressed="false">● Record</button>
                      <button class="btn" id="msg-audio">Upload a voice note</button>
                      <input type="file" id="msg-audio-file" accept="audio/*,video/mp4,.opus,.ogg,.oga,.m4a,.mp3,.wav,.aac,.caf,.amr" multiple hidden>
                    </div>
                    <p class="small muted" id="msg-audio-note" style="margin:10px 0 0" hidden></p>`
                 : `<p class="small muted" style="margin:10px 0 0">With an Azure key in <button class="link" id="open-settings-notice">Settings</button> this box can also write down a voice note or somebody talking.</p>`
             }
             <p class="small muted" style="margin:10px 0">You read it first, with a tap on any word you are stuck on. The English comes after you have said what you think it says.</p>
             <button class="btn btn-primary" id="msg-go" style="width:100%">Read it</button>
             <div class="notice bad" id="msg-error" hidden></div>
           </div>`
        : ""
    }
    <div id="quick-recent"></div>
    <div id="quick-messages"></div>`;

  document.getElementById("quick-go")?.addEventListener("click", ask);
  limitField(document.getElementById("quick-ask"), WORKER_LIMITS.ask);
  limitField(document.getElementById("quick-where"), WORKER_LIMITS.ask);
  limitField(document.getElementById("msg-text"), WORKER_LIMITS.message);
  /* Where you are outlasts one question — the next thing you need at the
     post office is still at the post office — so it stays in its box after
     an answer, and on `state` across a visit to the drill and back — but no
     further: leaving Real life clears it (render() in app.js). */
  document.getElementById("quick-where")?.addEventListener("input", (event) => {
    state.quickWhere = event.target.value;
  });
  document.getElementById("msg-go")?.addEventListener("click", readMessage);
  document.getElementById("msg-record")?.addEventListener("click", toggleListen);
  const audioFile = document.getElementById("msg-audio-file");
  // The picker is the control and the button only opens it, as with the EPUB.
  document.getElementById("msg-audio")?.addEventListener("click", () => audioFile.click());
  audioFile?.addEventListener("change", () => {
    const files = [...audioFile.files];
    audioFile.value = ""; // so the same note can be picked twice
    if (files.length) writeDown(files.slice(0, AUDIO_FILES_MAX), files.length > AUDIO_FILES_MAX);
  });
  paintAnswer();
  paintRecent();
  paintMessages();

  /* The messages you have read, newest first, under the phrases you asked
     for. Same argument as the phrases: "what did that notice say?" is a
     question you ask on the page where you read it. Each opens back onto its
     own page with the translation, the phrases and the reply still there.
     Folded, with the count in the header — asked for as an accordion on the
     lists at the top level of Real life. */
  function paintMessages() {
    const box = document.getElementById("quick-messages");
    // Messages people sent you. What you read in the reader — an article, a
    // story, an episode's blurb — is listed over there instead.
    const all = messages.forLanguage(settings.language).filter(isMessage);
    const read = all.slice(-8).reverse();
    if (!read.length) {
      box.innerHTML = "";
      return;
    }
    box.innerHTML = foldCard(
      "quick:messages",
      "From your messages",
      `${all.length} message${all.length === 1 ? "" : "s"}${all.length > read.length ? ` · last ${read.length}` : ""}`,
      `<div class="rows rows-spaced">
        ${read
          .map(
            (item) => `
              <div class="row striped hue-orange">
                <button class="row-open" data-msg-open="${esc(item.id)}">
                  <span class="row-main">
                    <span class="row-title">${esc(firstLine(item.text, 64))}</span>
                    <span class="row-sub">${esc(
                      item.gist === null
                        ? "Not read yet"
                        : item.reply
                        ? `Replied: ${firstLine(item.reply.text, 60)}`
                        : firstLine(item.read?.translation ?? "", 64)
                    )}</span>
                  </span>
                  <span class="chev">›</span>
                </button>
              </div>`
          )
          .join("")}
      </div>`
    );
    box.querySelectorAll("[data-msg-open]").forEach((button) =>
      button.addEventListener("click", () => {
        state.message = button.dataset.msgOpen;
        render();
      })
    );
  }

  /* Audio in, text out. A voice note, or somebody talking across the table,
     written down into the paste box by Azure — and that is all it does, on
     the screenshot's argument: a misheard word is fixed before the gloss is
     spent on it, and the button that finishes the job is the Read it that was
     already there. Nothing is saved by the transcription. The box fills as
     each sentence lands, so a long note is visibly on its way; a second go
     replaces the box, since a second go is almost always a retry. Several
     notes picked at once are read in the order given, a paragraph apart. */
  let writing = false;
  /* The audio the box was last filled from, kept until Read it so it can ride
     with the message — see `noteKey`. Emptying the box lets go of it: what is
     typed there next is a different message. */
  let heardClips = null;
  document.getElementById("msg-text")?.addEventListener("input", (event) => {
    if (!event.target.value.trim()) heardClips = null;
  });

  async function writeDown(clips, tooMany = false) {
    const field = document.getElementById("msg-text");
    const note = document.getElementById("msg-audio-note");
    const errorBox = document.getElementById("msg-error");
    const buttons = [document.getElementById("msg-record"), document.getElementById("msg-audio")];
    if (writing) return;
    writing = true;
    heardClips = null;
    errorBox.hidden = true;
    buttons.forEach((button) => (button.disabled = true));
    note.hidden = false;
    note.innerHTML = `<span class="spinner"></span> Writing it down…`;
    const done = [];
    let clipped = false;
    try {
      for (const clip of clips) {
        const head = done.join("\n\n");
        const heard = await transcription.listen(clip, settings.language, settings, (soFar) => {
          if (field.isConnected) field.value = [head, soFar].filter(Boolean).join("\n\n");
        });
        if (!field.isConnected) return;
        if (!heard) throw new Error(transcription.lastError || "Nothing could be made out.");
        done.push(heard.text);
        clipped = clipped || heard.clipped;
      }
      field.value = done.join("\n\n");
      field.dispatchEvent(new Event("input")); // the count under the box
      heardClips = clips;
      const words = field.value.split(/\s+/).filter(Boolean).length;
      note.innerHTML = `${esc(`Wrote down ${words} word${words === 1 ? "" : "s"}.`)} Fix anything misheard, then <b>Read it</b>.${
        clipped ? `<br>Only the first ${LISTEN_MAX_SECONDS / 60} minutes of a clip are written down.` : ""
      }${tooMany ? `<br>Only the first ${AUDIO_FILES_MAX} files were read.` : ""}${
        field.value.length > MESSAGE_MAX_CHARS
          ? `<br>That is more than one reading takes — the words after the first ${MESSAGE_MAX_CHARS} characters won't be glossed. Trim it, or read it in two goes.`
          : ""
      }`;
    } catch (error) {
      if (!field.isConnected) return;
      // Whatever was heard before it failed stays in the box.
      note.hidden = true;
      errorBox.textContent = error.message;
      errorBox.hidden = false;
    } finally {
      writing = false;
      if (field.isConnected) buttons.forEach((button) => (button.disabled = false));
    }
  }

  /* Record: tap, let them talk, tap again. The drill's recorder, so leaving
     the page cancels it through `stopEverything` like any other recording. */
  async function toggleListen() {
    const button = document.getElementById("msg-record");
    const note = document.getElementById("msg-audio-note");
    if (state.recorder.isRecording) {
      clearInterval(state.levelTimer);
      state.levelTimer = null;
      button.classList.remove("recording");
      button.setAttribute("aria-pressed", "false");
      button.textContent = "● Record";
      const result = await state.recorder.stop();
      if (!note.isConnected) return;
      if (!result) {
        note.textContent = "Too short — try again.";
        return;
      }
      writeDown([result.blob]);
      return;
    }
    if (writing) return;
    stopEverything();
    state.recorder = new Recorder();
    try {
      await state.recorder.start();
    } catch (error) {
      // Cancelled while waiting for the mic (a second tap, or leaving): not an error.
      if (error?.name === "AbortError") return;
      toast(
        String(error?.name) === "NotAllowedError"
          ? "Microphone blocked. Allow it in Safari's site settings."
          : "Couldn't start recording."
      );
      return;
    }
    document.getElementById("msg-error").hidden = true;
    button.classList.add("recording");
    button.setAttribute("aria-pressed", "true");
    note.hidden = false;
    const listening = () => {
      if (!button.isConnected) return;
      const seconds = Math.floor(state.recorder.elapsed());
      button.textContent = `■ Stop · ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
      // Past the cap there is nothing more to gain by letting it run.
      if (seconds >= LISTEN_MAX_SECONDS) toggleListen();
    };
    note.textContent = "Listening… Hold the phone near whoever is talking, and tap Stop when they have finished.";
    listening();
    state.levelTimer = setInterval(listening, 250);
  }

  /* The message goes to the assistant and comes back read — glossed, translated,
     the phrases picked out — and is saved as it arrives, like a Quick phrase
     is. Then the page for it opens, which is where the translation is withheld
     until you have written what you think it says. Nothing is shown here. */
  async function readMessage() {
    const field = document.getElementById("msg-text");
    const text = field.value.trim();
    const button = document.getElementById("msg-go");
    const errorBox = document.getElementById("msg-error");
    if (!text) {
      field.focus();
      return;
    }
    if (overLimit(text, WORKER_LIMITS.message, "That message")) return;
    errorBox.hidden = true;
    button.disabled = true;
    button.innerHTML = `<span class="spinner"></span> Reading…`;
    /* Read off before the wait: the answer is saved wherever you have gone by
       the time it comes (it has been paid for), in the language it was asked
       in, and opened only if you are still at the box you asked from. */
    const code = settings.language;
    const clips = heardClips;
    const place = placeKey();
    const stillHere = () => button.isConnected && placeKey() === place;
    try {
      const read = await cardAssistant.readMessage(
        { message: text, languageCode: code, languageName: language.englishName },
        settings
      );
      if (!read.translation?.trim()) throw new Error("Nothing came back. Try again.");
      const item = messages.add({
        text,
        language: code,
        read: {
          translation: read.translation,
          register: read.register || "",
          glossary: Array.isArray(read.glossary) ? read.glossary : [],
          keep: Array.isArray(read.keep) ? read.keep : [],
        },
      });
      if (clips) messages.update(item.id, { clips: await keepNoteAudio(item.id, clips) });
      if (!stillHere()) {
        // Back on this page by now: the list in front of you gets it too.
        if (document.getElementById("quick-messages")) paintMessages();
        toast(`Your message is ready, under ${TILE_BY_KEY.quick.title}.`, 4000);
        return;
      }
      state.message = item.id;
      render();
    } catch (error) {
      if (!stillHere()) {
        toast(`Your message wasn't read. ${error.message}`, 5000);
        return;
      }
      errorBox.textContent = error.message;
      errorBox.hidden = false;
    } finally {
      if (button.isConnected) {
        button.disabled = false;
        button.textContent = "Read it";
      }
    }
  }

  /* The answer, and the three things you can do with it. Painted in place
     rather than through render(), for the reason the drill repaints its own
     star: a re-render here would throw away what you are looking at. */
  function paintAnswer() {
    const box = document.getElementById("quick-answer");
    /* Looked up again rather than trusted: the card can be deleted from its
       own phrase sheet, or edited from the drill, while `state.quick` goes on
       holding the object it was. */
    const phrase = state.quick && library.phrases.find((p) => p.id === state.quick.id);
    if (!phrase) {
      box.innerHTML = "";
      return;
    }
    box.innerHTML = `
      <div class="card quick-card striped hue-orange">
        <p class="quick-phrase" lang="${esc(phrase.language)}">${esc(phrase.text)}</p>
        <p class="quick-english">${esc(phrase.translation)}</p>
        <button class="btn btn-primary quick-listen" data-quick-say data-warm="${esc(phrase.id)}">${listenLabel(phrase)}</button>
        ${phrase.focusNote ? `<p class="focus-note">${esc(phrase.focusNote)}</p>` : ""}
        ${writingNotes.has(phrase.id) ? `<p class="small muted quick-notes-wait"><span class="spinner"></span> Writing the notes…</p>` : ""}
        ${
          phrase.usageNote
            ? `<p class="small muted" style="margin:10px 0 0">${esc(phrase.usageNote)}</p>`
            : ""
        }
        ${keptLine(phrase)}
        ${sendBlock(phrase)}
        <div class="btn-row">
          <button class="btn" data-quick-drill>Practise it</button>
          <button class="link btn-danger" data-quick-drop>Don't keep it</button>
        </div>
      </div>`;

    const say = box.querySelector("[data-quick-say]");
    say.addEventListener("click", () => sayAloud(say, phrase.text, phrase.language, "Couldn't play that.", { fast: true }));
    box.querySelector("[data-quick-send]")?.addEventListener("click", () => sendOver(phrase));
    box.querySelector("[data-quick-practice]")?.addEventListener("click", () => toPractice(phrase));
    const other = box.querySelector("[data-quick-say-other]");
    const otherPhrase = other && library.phrases.find((p) => p.id === sentTo.get(phrase.id));
    if (otherPhrase) {
      other.addEventListener("click", () => sayAloud(other, otherPhrase.text, otherPhrase.language, "Couldn't play that.", { fast: true }));
      box.querySelector("[data-quick-practice-other]")?.addEventListener("click", () => toPractice(otherPhrase));
    }
    box.querySelector("[data-quick-drill]").addEventListener("click", () => {
      state.quick = null;
      startDeck(phrase.deck, phrase.id);
    });
    box.querySelector("[data-quick-drop]").addEventListener("click", async () => {
      if (!(await library.remove(phrase.id))) return;
      state.quick = null;
      paintAnswer();
      paintRecent();
      toast("Thrown away.");
    });
  }

  /* What you have asked for before, newest first. It is the same deck you can
     open from Decks, printed here because the answer to "what did I need
     yesterday?" belongs on the page where you needed it. */
  function paintRecent() {
    const box = document.getElementById("quick-recent");
    const all = library.inDeck(QUICK_DECK, settings.language).filter((phrase) => phrase.id !== state.quick?.id && phrase.text.trim());
    const recent = all.slice(-8).reverse();
    if (!recent.length) {
      box.innerHTML = "";
      return;
    }
    box.innerHTML = foldCard(
      "quick:asked",
      "Asked for before",
      `${all.length} phrase${all.length === 1 ? "" : "s"}${all.length > recent.length ? ` · last ${recent.length}` : ""}`,
      `<div class="rows rows-spaced">
        ${recent
          .map(
            (phrase) => `
              <div class="row striped hue-orange">
                <button class="star" data-quick-play="${esc(phrase.id)}"
                        aria-label="Listen to ${esc(phrase.text)}">▶</button>
                <button class="row-open" data-quick-open="${esc(phrase.id)}">
                  <span class="row-main">
                    <span class="row-title">${esc(phrase.text)}</span>
                    <span class="row-sub">${esc(phrase.translation)}</span>
                  </span>
                  <span class="chev">›</span>
                </button>
              </div>`
          )
          .join("")}
      </div>`
    );
    box.querySelectorAll("[data-quick-play]").forEach((button) =>
      button.addEventListener("click", () => {
        const phrase = library.phrases.find((p) => p.id === button.dataset.quickPlay);
        if (phrase) sayAloud(button, phrase.text, settings.language, "Couldn't play that.", { fast: true });
      })
    );
    box.querySelectorAll("[data-quick-open]").forEach((button) =>
      button.addEventListener("click", () => {
        const phrase = library.phrases.find((p) => p.id === button.dataset.quickOpen);
        if (phrase) showPhrase(phrase);
      })
    );
  }

  /* Start the Listen audio the moment the phrase lands, so the first tap
     plays rather than waits. The phrase is on screen before this finishes;
     a tap meanwhile waits for this same request (speech.js `making`) instead
     of starting another. Real life's voice is always Azure's (`fast`). */
  async function warmListen(phrase) {
    warming.add(phrase.id);
    try {
      await speech.modelAudio({ text: phrase.text, language: phrase.language, fast: true }, settings);
    } catch {
      // Listen will try again, and say so if it can't.
    } finally {
      warming.delete(phrase.id);
      paintListen(phrase.id);
    }
  }

  /* Only the button, so a Listen in mid-play is not rebuilt under the tap. */
  function paintListen(id) {
    const button = document.querySelector(`#quick-answer [data-warm="${CSS.escape(id)}"]`);
    if (button) button.innerHTML = listenLabel({ id });
  }

  /* Where the card is kept, and while it is still in Quick the button that
     moves it to the Practice list. Quick stays out of Practice on purpose
     (practiceUnits), so this is the way a Real life phrase joins your decks:
     My phrases, the deck Add files into, on the card's own language side. */
  function keptLine(phrase, attr = "data-quick-practice") {
    const side = phrase.language === settings.language ? "" : ` on the ${esc(languageWord(phrase.language))} side`;
    if (phrase.deck !== QUICK_DECK)
      return `<p class="small muted quick-kept">In your Practice list, in <b>${esc(phrase.deck)}</b>${side}.</p>`;
    return `
      <p class="small muted quick-kept">Kept in your <b>${esc(QUICK_DECK)}</b> deck${side}.</p>
      <button class="btn quick-practice" ${attr}>Send to practice list</button>`;
  }

  function toPractice(phrase) {
    library.moveToDeck(phrase.id, MY_PHRASES);
    toast(`In Practice → ${MY_PHRASES}${phrase.language === settings.language ? "" : ` (${languageWord(phrase.language)})`}.`);
    paintAnswer();
    paintRecent();
  }

  /* Under the answer: the button that asks the other language, or what it
     answered. The other card is an ordinary Quick card in that language, so
     it is on that side of the app — Real life, Decks, drill, Review — and
     nowhere on this one. */
  function sendBlock(phrase) {
    const target = SEND_TO[phrase.language];
    if (!target || !LANGUAGES[target]) return "";
    const name = languageWord(target);
    const other = library.phrases.find((p) => p.id === sentTo.get(phrase.id));
    if (other)
      return `
        <div class="quick-other" lang="${esc(other.language)}">
          <p class="tiny muted quick-other-label">Also in ${esc(name)}</p>
          <p class="quick-other-phrase">${esc(other.text)}</p>
          <p class="small muted">${esc(other.translation)}</p>
          <button class="btn quick-listen" data-quick-say-other data-warm="${esc(other.id)}">${listenLabel(other)}</button>
          ${keptLine(other, "data-quick-practice-other")}
        </div>`;
    return sending.has(phrase.id)
      ? `<button class="btn quick-send" disabled><span class="spinner"></span> Asking in ${esc(name)}…</button>`
      : `<button class="btn quick-send" data-quick-send>Send to ${esc(name)}</button>`;
  }

  /* The same question, asked in the other language — a phrase people say
     there, not this one translated. Kept there; heard here. */
  async function sendOver(phrase) {
    const target = SEND_TO[phrase.language];
    if (!target || sending.has(phrase.id) || sentTo.has(phrase.id)) return;
    const asked = askedWith.get(phrase.id) ?? { line: phrase.translation, where: phrase.situation || "" };
    sending.add(phrase.id);
    paintAnswer();
    try {
      const other = await makeCard(asked.line, asked.where, target);
      sentTo.set(phrase.id, other.id);
    } catch (error) {
      toast(error.message);
    } finally {
      sending.delete(phrase.id);
      if (state.section === "quick" && document.getElementById("quick-answer")) paintAnswer();
    }
  }

  /* Ask for a phrase in `code`, keep it, start its audio and its notes.
     /quick-phrase first; a Worker from before it answers 404, and then the
     old way, all five fields in one call. Anything else is a real failure
     and is reported, not paid for twice. */
  async function makeCard(line, where, code) {
    const languageName = LANGUAGES[code].englishName;
    let result;
    let notesToo = true;
    try {
      result = await cardAssistant.quickPhrase({ ask: line, situation: where, languageCode: code, languageName }, settings);
    } catch (error) {
      if (error.status !== 404) throw error;
      result = await cardAssistant.complete(
        {
          target: "",
          english: "",
          /* The place, in its own box, so the assistant can read the line
             in the light of it — "the quickest way to get this to the UK"
             at a post office is about posting a parcel. */
          situation: where,
          ask: line,
          deck: QUICK_DECK,
          languageCode: code,
          languageName,
        },
        settings
      );
      notesToo = false;
    }
    if (!result.text?.trim()) throw new Error("Nothing came back. Try asking again.");
    /* Saved as it arrives — see the note above `ask`. `library.add` hands
       back what it filed, which is what Listen, Practise it and Don't keep
       it all need. */
    const phrase = library.add({
      text: result.text,
      translation: result.translation || line,
      deck: QUICK_DECK,
      language: code,
      situation: result.situation || where || null,
      usageNote: result.usageNote || null,
      focusNote: result.focusNote || null,
    });
    askedWith.set(phrase.id, { line, where });
    if (notesToo) {
      writingNotes.add(phrase.id);
      writeNotes(phrase, line, where);
    }
    warmListen(phrase);
    return phrase;
  }

  /* The notes, on the main model, for the phrase already showing. A failure
     costs only the notes: the card is kept and drills without them. */
  async function writeNotes(phrase, line, where) {
    try {
      const notes = await cardAssistant.quickNotes(
        {
          text: phrase.text,
          translation: phrase.translation,
          ask: line,
          where,
          languageCode: phrase.language,
          languageName: LANGUAGES[phrase.language]?.englishName ?? "",
        },
        settings
      );
      library.fillNotes(phrase.id, notes, { situation: where || null });
    } catch {
      // Nothing to say: the phrase is what was asked for.
    } finally {
      writingNotes.delete(phrase.id);
      if (state.section === "quick" && state.quick?.id === phrase.id && document.getElementById("quick-answer")) paintAnswer();
    }
  }

  async function ask() {
    const field = document.getElementById("quick-ask");
    const line = field.value.trim();
    const where = (document.getElementById("quick-where")?.value || "").trim();
    const button = document.getElementById("quick-go");
    const errorBox = document.getElementById("quick-error");
    if (!line) {
      field.focus();
      return;
    }
    if (overLimit(line, WORKER_LIMITS.ask, "What you want to say") || overLimit(where, WORKER_LIMITS.ask, "Where you are")) return;
    errorBox.hidden = true;
    button.disabled = true;
    button.innerHTML = `<span class="spinner"></span> Asking…`;
    try {
      /* The phrase alone, on the fast model — the notes follow once it is on
         screen. See the Worker's QUICK_PHRASE_SCHEMA comment. */
      const phrase = await makeCard(line, where, settings.language);
      if (state.section !== "quick") return;
      state.quick = phrase;
      field.value = "";
      field.dispatchEvent(new Event("input")); // the count under it goes too (Codex, #176)
      autosize(field);
      paintAnswer();
      paintRecent();
    } catch (error) {
      if (state.section !== "quick") return;
      errorBox.textContent = error.message;
      errorBox.hidden = false;
    } finally {
      if (state.section === "quick") {
        button.disabled = false;
        button.textContent = "Get the phrase";
      }
    }
  }
}
