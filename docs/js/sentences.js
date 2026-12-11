// Build, the sentence game: an English prompt, a tray of tiles, put the sentence together. A home square.

import { library, settings, sentenceTally, LANGUAGES, attemptScore, voiceFor } from "./store.js";
import { GOOD, MIC_SVG, PLAY_SVG, esc, homeLink, pageHead, player, scoreClass, state, stopEverything, toast, view } from "./core.js";
import { goHome, render } from "./app.js";
import { Recorder } from "./audio.js";
import { scoring } from "./speech.js";
import { shuffle } from "./practice.js";
import { scoreDial } from "./score.js";
import { sayAloud } from "./voices.js";

/* Ported from Deb-o-lingo's Build (her v69–v71), where it was asked for as a
   game that gets her "to combine words and build sentences": her single words
   were coming on and her sentences were not. Match trains knowing a word; this
   trains the step after it, going from a meaning to the language in the right
   order. It is not the Build over a book page (build.js, v138) — that one's
   sentences are the page's own, cut by the Worker; these are written here.

   A sentence is a frame with one gap — "On és {np}?" — filled with a noun the
   frame takes. A beginner reaches sentences through set phrases with a hole
   in them, so a handful of frames times a few nouns each is a lot of real
   language at almost no new vocabulary. The frame's chunks are one tile each
   ("em posa", "si us plau"); the article and the noun are two, because the
   article is the one real decision in the sentence. In Catalan that is three
   ways: el or la, then l' before a vowel or an h — and with a, al, a la or
   a l'. The tray carries three tiles too many: the article a learner would
   reach for wrongly, another noun the frame takes, and another frame's
   opening. Punctuation and capitals are off the tiles and on the finished
   line.

   What changed in porting: Deb's frames name her Palabras cards by id, so
   her edit to a word shows in the game. Here the nouns are written into the
   frames, with their gender, because Paraules has a dozen nouns between all
   its decks — too few for eight frames — and a seed card is matched by text
   that the user may have edited. The frames are per language: Catalan and
   Spanish (her frames, less the Pilates one, which is her life and not this
   one's); Italian has none yet and the page says so.

   Tap a tray tile to place it (it says itself), tap a placed one to send it
   back. Check commits: a wrong one counts a miss, marks every placed tile
   right / wrong place / doesn't belong until a tile moves, and gives one line
   saying why; two misses offer Show me. Nothing here writes an attempt — a
   built sentence is not a card — and a round open counts study time. The
   tally is `sentenceTally` in store.js. */

export const BUILD_ROUND = 6;
const DECOYS = 3;

/* The articles each rule takes, per language. `v` is the elided form, used
   by a noun whose definite article is written l' — the noun says so itself,
   by being written "l'estació" in its frame. */
const ARTICLES = {
  "ca-ES": {
    indef: { m: "un", f: "una" },
    def: { m: "el", f: "la", v: "l'" },
    a: { m: "al", f: "a la", v: "a l'" },
  },
  "es-ES": {
    indef: { m: "un", f: "una" },
    def: { m: "el", f: "la" },
    a: { m: "al", f: "a la" },
  },
};

/* Each frame: `es` and `en` are the finished line ({np} is the article and
   the noun; in `en` it is "a fork" / "the fork" as the rule has it, and
   {noun} is the bare English); `tiles` is the answer in order, "{np}" being
   the article tile then the noun tile; `gist` is what the opening means, for
   the hint when it turns up as the wrong opening in another sentence's tray.
   Each noun is [with its definite article, English, gender]; `english`
   overrides a noun's English in that frame. Two nouns in one frame never share
   an English — the noun decoy would then be a right answer.

   Nouns are chosen by hand per frame: "Em fa mal la maleta" is grammatical and
   silly, and only a person can tell. Avoided on purpose: the la-before-an-
   unstressed-i/u words (la universitat), and Spanish's el-but-feminine
   (el agua), where the article rule has an exception. */
const FRAMES = {
  "ca-ES": [
    {
      id: "ca-posa",
      gist: "could I have",
      es: "Em posa {np}, si us plau?",
      en: "Could I have {np}, please?",
      tiles: ["em posa", "{np}", "si us plau"],
      article: "indef",
      nouns: [
        ["el cafè", "coffee", "m"], ["la cervesa", "beer", "f"], ["el got d'aigua", "glass of water", "m"],
        ["l'entrepà", "sandwich", "m"], ["la forquilla", "fork", "f"], ["la cullera", "spoon", "f"],
        ["el ganivet", "knife", "m"], ["l'ampolla d'aigua", "bottle of water", "f"],
      ],
    },
    {
      id: "ca-vull",
      gist: "I want",
      es: "Vull {np}.",
      en: "I want {np}.",
      tiles: ["vull", "{np}"],
      article: "indef",
      nouns: [
        ["el bitllet", "ticket", "m"], ["la bossa", "bag", "f"], ["el gelat", "ice cream", "m"],
        ["l'habitació", "room", "f"], ["la maleta", "suitcase", "f"], ["la cervesa", "beer", "f"],
      ],
    },
    {
      id: "ca-necessito",
      gist: "I need",
      es: "Necessito {np}.",
      en: "I need {np}.",
      tiles: ["necessito", "{np}"],
      article: "indef",
      nouns: [
        ["la clau", "key", "f"], ["el metge", "doctor", "m"], ["la tovallola", "towel", "f"],
        ["el taxi", "taxi", "m"], ["el paraigua", "umbrella", "m"], ["el bolígraf", "pen", "m"],
      ],
    },
    {
      id: "ca-on",
      gist: "where is",
      es: "On és {np}?",
      en: "Where is {np}?",
      tiles: ["on és", "{np}"],
      article: "def",
      nouns: [
        ["la parada", "bus stop", "f"], ["l'estació", "station", "f"], ["el lavabo", "toilet", "m"],
        ["la farmàcia", "chemist's", "f"], ["l'hotel", "hotel", "m"], ["la platja", "beach", "f"],
        ["la sortida", "exit", "f"], ["l'entrada", "entrance", "f"], ["el mercat", "market", "m"],
      ],
    },
    {
      id: "ca-vaig",
      gist: "I'm going",
      es: "Vaig {np}.",
      en: "I'm going to {np}.",
      tiles: ["vaig", "{np}"],
      article: "a",
      nouns: [
        ["la platja", "beach", "f"], ["el metge", "doctor's", "m"], ["l'hotel", "hotel", "m"],
        ["la farmàcia", "chemist's", "f"], ["el mercat", "market", "m"], ["l'estació", "station", "f"],
        ["la botiga", "shop", "f"], ["l'aeroport", "airport", "m"],
      ],
    },
    {
      id: "ca-mal",
      gist: "it hurts me",
      es: "Em fa mal {np}.",
      en: "My {noun} hurts.",
      tiles: ["em fa mal", "{np}"],
      article: "def",
      nouns: [
        ["el cap", "head", "m"], ["la cama", "leg", "f"], ["l'esquena", "back", "f"], ["el peu", "foot", "m"],
        ["la mà", "hand", "f"], ["el braç", "arm", "m"], ["la panxa", "tummy", "f"], ["el coll", "neck", "m"],
        ["el genoll", "knee", "m"], ["l'orella", "ear", "f"],
      ],
    },
    {
      id: "ca-quant",
      gist: "how much is",
      es: "Quant val {np}?",
      en: "How much is {np}?",
      tiles: ["quant val", "{np}"],
      article: "def",
      nouns: [
        ["el bitllet", "ticket", "m"], ["la maleta", "suitcase", "f"], ["el cafè", "coffee", "m"],
        ["la bossa", "bag", "f"], ["el gelat", "ice cream", "m"], ["l'entrepà", "sandwich", "m"],
        ["la cervesa", "beer", "f"],
      ],
    },
    {
      id: "ca-busco",
      gist: "I'm looking for",
      es: "Busco {np}.",
      en: "I'm looking for {np}.",
      tiles: ["busco", "{np}"],
      article: "indef",
      nouns: [
        ["la farmàcia", "chemist's", "f"], ["el caixer", "cash machine", "m"], ["el lavabo", "toilet", "m"],
        ["la botiga", "shop", "f"], ["l'hotel", "hotel", "m"], ["el taxi", "taxi", "m"],
      ],
    },
  ],
  "es-ES": [
    {
      id: "es-pone",
      gist: "could I have",
      es: "¿Me pone {np}, por favor?",
      en: "Could I have {np}, please?",
      tiles: ["me pone", "{np}", "por favor"],
      article: "indef",
      nouns: [
        ["el café", "coffee", "m"], ["la cerveza", "beer", "f"], ["el vaso de agua", "glass of water", "m"],
        ["el bocadillo", "sandwich", "m"], ["el tenedor", "fork", "m"], ["la cuchara", "spoon", "f"],
        ["el cuchillo", "knife", "m"], ["la botella de agua", "bottle of water", "f"],
      ],
    },
    {
      id: "es-quiero",
      gist: "I want",
      es: "Quiero {np}.",
      en: "I want {np}.",
      tiles: ["quiero", "{np}"],
      article: "indef",
      nouns: [
        ["el billete", "ticket", "m"], ["la bolsa", "bag", "f"], ["el helado", "ice cream", "m"],
        ["la habitación", "room", "f"], ["la maleta", "suitcase", "f"], ["la cerveza", "beer", "f"],
      ],
    },
    {
      id: "es-necesito",
      gist: "I need",
      es: "Necesito {np}.",
      en: "I need {np}.",
      tiles: ["necesito", "{np}"],
      article: "indef",
      nouns: [
        ["la llave", "key", "f"], ["el médico", "doctor", "m"], ["la toalla", "towel", "f"],
        ["el taxi", "taxi", "m"], ["el paraguas", "umbrella", "m"], ["el bolígrafo", "pen", "m"],
      ],
    },
    {
      id: "es-donde",
      gist: "where is",
      es: "¿Dónde está {np}?",
      en: "Where is {np}?",
      tiles: ["dónde está", "{np}"],
      article: "def",
      nouns: [
        ["la parada", "bus stop", "f"], ["la estación", "station", "f"], ["el baño", "toilet", "m"],
        ["la farmacia", "chemist's", "f"], ["el hotel", "hotel", "m"], ["la playa", "beach", "f"],
        ["la salida", "exit", "f"], ["la entrada", "entrance", "f"], ["el mercado", "market", "m"],
      ],
    },
    {
      id: "es-voy",
      gist: "I'm going",
      es: "Voy {np}.",
      en: "I'm going to {np}.",
      tiles: ["voy", "{np}"],
      article: "a",
      nouns: [
        ["la playa", "beach", "f"], ["el médico", "doctor's", "m"], ["el hotel", "hotel", "m"],
        ["la farmacia", "chemist's", "f"], ["el mercado", "market", "m"], ["la estación", "station", "f"],
        ["la tienda", "shop", "f"], ["el aeropuerto", "airport", "m"],
      ],
    },
    {
      id: "es-duele",
      gist: "it hurts me",
      es: "Me duele {np}.",
      en: "My {noun} hurts.",
      tiles: ["me duele", "{np}"],
      article: "def",
      nouns: [
        ["la cabeza", "head", "f"], ["la pierna", "leg", "f"], ["la espalda", "back", "f"], ["el pie", "foot", "m"],
        ["la mano", "hand", "f"], ["el brazo", "arm", "m"], ["la barriga", "tummy", "f"], ["el cuello", "neck", "m"],
        ["la rodilla", "knee", "f"], ["la oreja", "ear", "f"],
      ],
    },
    {
      id: "es-cuesta",
      gist: "how much is",
      es: "¿Cuánto cuesta {np}?",
      en: "How much is {np}?",
      tiles: ["cuánto cuesta", "{np}"],
      article: "def",
      nouns: [
        ["el billete", "ticket", "m"], ["la maleta", "suitcase", "f"], ["el café", "coffee", "m"],
        ["la bolsa", "bag", "f"], ["el helado", "ice cream", "m"], ["el bocadillo", "sandwich", "m"],
        ["la cerveza", "beer", "f"],
      ],
    },
    {
      id: "es-busco",
      gist: "I'm looking for",
      es: "Busco {np}.",
      en: "I'm looking for {np}.",
      tiles: ["busco", "{np}"],
      article: "indef",
      nouns: [
        ["la farmacia", "chemist's", "f"], ["el cajero", "cash machine", "m"], ["el baño", "toilet", "m"],
        ["la tienda", "shop", "f"], ["el hotel", "hotel", "m"], ["el taxi", "taxi", "m"],
      ],
    },
  ],
};

/** The frames a language has; none for a language with no frames yet. */
export function framesFor(language = settings.language) {
  return FRAMES[language] ?? [];
}

/** One of a frame's nouns, read apart: the bare noun, its gender, whether its article elides. */
export function nounOf(entry) {
  const [text, english, gender] = entry;
  const elided = /^l['’]/i.test(text);
  const noun = elided ? text.slice(2) : text.split(/\s+/).slice(1).join(" ");
  return { text, noun, english, gender, elided };
}

/** The article a rule takes before a noun, and the one a learner would reach for wrongly. */
export function articlesFor(language, rule, word) {
  const forms = ARTICLES[language][rule];
  if (word.elided && forms.v) return { article: forms.v, wrong: forms[word.gender] };
  return { article: forms[word.gender], wrong: forms[word.gender === "m" ? "f" : "m"] };
}

/** "l'" + "estació" is "l'estació"; "el" + "cap" is "el cap". */
const joinNp = (article, noun) => (article.endsWith("'") ? `${article}${noun}` : `${article} ${noun}`);

const capFirst = (line) => line.replace(/^([¿¡]?)(\p{L})/u, (m, mark, letter) => mark + letter.toUpperCase());

/** A frame and one of its nouns made into one question: answer tiles, decoys, the two lines. */
export function makeSentence(language, frame, entry) {
  const word = nounOf(entry);
  const english = frame.english?.[word.text] ?? word.english;
  const { article, wrong } = articlesFor(language, frame.article, word);
  const answer = frame.tiles.flatMap((t) => (t === "{np}" ? [article, word.noun] : [t]));
  const np =
    frame.article === "indef" ? `${/^[aeiou]/i.test(english) ? "an" : "a"} ${english}` : `the ${english}`;
  const taken = new Set(answer);
  const decoys = [];
  /* What each decoy is, so a hint can say why it doesn't belong. */
  const decoyOf = {};
  const offer = (text, why) => {
    if (text && !taken.has(text) && decoys.length < DECOYS) {
      taken.add(text);
      decoys.push(text);
      decoyOf[text] = why;
    }
  };
  offer(wrong, { kind: "article" });
  for (const other of shuffle(frame.nouns.map(nounOf))) {
    if (other.noun !== word.noun && other.english !== word.english) {
      offer(other.noun, { kind: "noun", english: frame.english?.[other.text] ?? other.english });
      break;
    }
  }
  for (const other of shuffle(framesFor(language).filter((f) => f.id !== frame.id))) {
    offer(other.tiles[0], { kind: "opener", english: other.gist ?? "" });
    if (decoys.length >= DECOYS) break;
  }
  return {
    frameId: frame.id,
    rule: frame.article,
    article,
    wrong,
    noun: word.noun,
    gender: word.gender,
    elided: word.elided,
    english,
    decoyOf,
    answer,
    tiles: shuffle([...answer, ...decoys]).map((text, i) => ({ i, text })),
    target: capFirst(frame.es.replace("{np}", joinNp(article, word.noun))),
    en: capFirst(frame.en.replace("{np}", np).replace("{noun}", english)),
  };
}

// ------------------------------------------------------------ deck sentences

/* v167: the round also deals sentences from the decks — *"extend the
   sentences to include more of the sentences in the app decks"*. Any
   drillable card in the language with an English and three to seven words
   is a sentence: its words are the tiles, its English the prompt, and three
   words from other such cards the decoys. Nothing about the card is
   changed, and no attempt is written by building it (saying it, below, is
   scored but not filed either). Cards with digits, quotes, brackets or a
   slash are left out: their tiles would not be words. */
const MIN_WORDS = 3;
const MAX_WORDS = 7;
const LEAD = /^[¿¡"«“‘(]+/;
const TRAIL = /[.,!?;:…»"”’)]+$/;

const wordsOf = (text) =>
  text
    .split(/\s+/)
    .map((w) => w.replace(LEAD, "").replace(TRAIL, ""))
    .filter((w) => /\p{L}/u.test(w));

/** What a card's English says, without the notes in brackets. */
const promptOf = (translation) => String(translation ?? "").replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();

/** The cards in a language that can be built as a sentence. */
export function deckPool(language = settings.language) {
  return library.drillable(language).filter((p) => {
    const text = (p.text ?? "").trim();
    if (!text || /[\d"«»“”()\/\n]/.test(text)) return false;
    const english = promptOf(p.translation);
    if (!english || english.length > 90) return false;
    const n = wordsOf(text).length;
    return n >= MIN_WORDS && n <= MAX_WORDS;
  });
}

/* The first word loses its capital on its tile — a capital would say where it
   goes — unless the pool shows it capitalised mid-sentence (a name). */
function namesIn(pool) {
  const names = new Set();
  for (const p of pool) for (const w of wordsOf(p.text).slice(1)) if (/^\p{Lu}/u.test(w)) names.add(w);
  return names;
}

/** A card made into one question, in the frames' shape. */
export function makeDeckSentence(phrase, pool, names = namesIn(pool)) {
  const answer = wordsOf(phrase.text);
  if (!names.has(answer[0]) && !/^\p{Lu}{2,}/u.test(answer[0])) {
    answer[0] = answer[0].charAt(0).toLowerCase() + answer[0].slice(1);
  }
  const taken = new Set(answer.map((w) => w.toLowerCase()));
  const decoys = [];
  const decoyOf = {};
  for (const other of shuffle(pool.filter((p) => p.id !== phrase.id))) {
    if (decoys.length >= DECOYS) break;
    const word = shuffle(wordsOf(other.text).slice(1))[0];
    if (!word || taken.has(word.toLowerCase())) continue;
    taken.add(word.toLowerCase());
    decoys.push(word);
    decoyOf[word] = { kind: "sentence" };
  }
  return {
    phraseId: phrase.id,
    deck: phrase.deck,
    voice: voiceFor(phrase, settings),
    decoyOf,
    answer,
    tiles: shuffle([...answer, ...decoys]).map((text, i) => ({ i, text })),
    target: phrase.text.trim(),
    en: capFirst(promptOf(phrase.translation)),
  };
}

/* How many of a round come from the decks when the language has frames too:
   half, so the article drill stays in every round. All of it when it has
   none (Italian). */
const FROM_DECKS = 3;

/* Six sentences: three from the decks, and three from the frames — a
   different frame each where it can be and never the same noun twice, so
   one word doesn't carry the round. */
export function dealRound(language = settings.language) {
  const pool = deckPool(language);
  const frames = framesFor(language).length;
  const fromDecks = Math.min(pool.length, frames ? FROM_DECKS : BUILD_ROUND);
  const names = namesIn(pool);
  const deckItems = shuffle([...pool]).slice(0, fromDecks).map((p) => makeDeckSentence(p, pool, names));
  return shuffle([...frameRound(language, BUILD_ROUND - deckItems.length), ...deckItems]);
}

function frameRound(language, size) {
  const options = shuffle([...framesFor(language)]).map((frame) => ({ frame, nouns: shuffle([...frame.nouns]) }));
  const used = new Set();
  const round = [];
  while (round.length < size) {
    let added = false;
    for (const { frame, nouns } of options) {
      if (round.length >= size) break;
      const entry = nouns.find((n) => !used.has(n[0]));
      if (!entry) continue;
      used.add(entry[0]);
      round.push(makeSentence(language, frame, entry));
      added = true;
    }
    if (!added) break;
  }
  return round;
}

export function startSentences() {
  goHome();
  const language = settings.language;
  state.sentences = {
    language,
    items: dealRound(language),
    index: 0,
    placed: [],
    tries: 0,
    solved: false,
    shown: false,
    marks: null, // what the last Check found, slot by slot — see marksFor
    hint: null, // the one line under the sentence saying why
    slipped: false, // the wrong article was on the line at a Check: say why when solved
    take: null, // your last go at saying the built sentence: { blob, scored }
    hearing: false, // a take is being stopped or scored
    sayNote: null, // the line under the mic, when it has something to say
    misses: 0,
    startedAt: Date.now(),
    finishedAt: null,
  };
  state.section = "sentences";
  render();
}

function languageName(language) {
  return (LANGUAGES[language]?.englishName ?? "this language").split(" (")[0];
}

export function renderSentences() {
  const game = state.sentences;
  if (!game) return goHome();
  view.innerHTML = `
    ${pageHead("sentences", "Build", "A sentence at a time", homeLink())}
    <p class="muted section-intro">Put the ${esc(languageName(game.language))} together. Tap a word to place it, tap it again to take it back. Then say it.</p>
    <div class="match-bar">
      <span><strong id="sb-count">${Math.min(game.index + 1, game.items.length)}</strong> of ${game.items.length}</span>
      <span>misses <strong id="sb-misses">${game.misses}</strong></span>
      <span>total <strong id="sb-total">${sentenceTally.total}</strong></span>
    </div>
    <div id="sb-card"></div>`;
  if (!game.items.length) {
    document.getElementById("sb-card").innerHTML = `<div class="card"><p>No sentences in ${esc(
      languageName(game.language)
    )} yet — Build needs cards of three to seven words with an English. Add a few, or switch language in Settings.</p></div>`;
    return;
  }
  paint();
}

/* What a Check found, slot by slot, kept on `game.marks` so a repaint keeps
   it, and cleared the moment a tile moves — a half-updated set would lie.
   ok: right word, right place; place: in the sentence but not here; out: not
   in this sentence at all. Each has a glyph as well as a colour (CSS). */
export function marksFor(item, placed) {
  return placed.map((text, slot) =>
    text === item.answer[slot] ? "ok" : item.answer.includes(text) ? "place" : "out"
  );
}

/* Why the article is what it is, in one line — the point of the game. */
export function articleReason(item, language) {
  const em = (text) => `<em lang="${esc(language)}">${esc(text)}</em>`;
  const strong = (text) => `<strong lang="${esc(language)}">${esc(text)}</strong>`;
  const kind = item.gender === "m" ? "an <strong>el</strong> word" : "a <strong>la</strong> word";
  const np = joinNp(item.article, item.noun);
  if (item.rule === "indef") return `${em(item.noun)} is ${kind} — so ${strong(item.article)}, not ${esc(item.wrong)}.`;
  if (item.elided && item.rule === "a") {
    return `${em(item.noun)} starts with a vowel sound, so the article shortens to l' — ${strong(np)}, never ${esc(item.wrong)}.`;
  }
  if (item.elided) {
    return `${em(item.noun)} is ${kind}, but it starts with a vowel sound, so ${esc(item.wrong)} shortens to l' — ${strong(np)}.`;
  }
  if (item.rule === "a" && item.gender === "m") return `${em(item.noun)} is ${kind}, and a + el squeezes into ${strong("al")}.`;
  if (item.rule === "a") return `${em(item.noun)} is ${kind} — ${strong("a la")}, not al.`;
  return `${em(item.noun)} is ${kind} — ${strong(np)}.`;
}

/* One hint after a wrong Check, the most useful that applies — several at
   once is a lecture. As in Deb's v71: the wrong noun first (the article
   hangs on the noun), then the wrong article, then another sentence's
   opening, then a gap, then the order, more specific on the second miss.
   Written here, never asked of the Worker: one line, instant. */
export function hintFor(item, placed, tries, language) {
  const em = (text) => `<em lang="${esc(language)}">${esc(text)}</em>`;
  const strong = (text) => `<strong lang="${esc(language)}">${esc(text)}</strong>`;
  const stray = (kind) => placed.find((text) => item.decoyOf[text]?.kind === kind);
  const noun = stray("noun");
  if (noun) return `${em(noun)} is the ${esc(item.decoyOf[noun].english)} — this one wants the ${esc(item.english)}.`;
  if (placed.includes(item.wrong)) return articleReason(item, language);
  const other = stray("sentence");
  if (other) return `${em(other)} is from another sentence — not this one.`;
  const opener = stray("opener");
  if (opener) return `${em(opener)} is “${esc(item.decoyOf[opener].english)}” — this sentence starts another way.`;
  const short = item.answer.length - placed.length;
  if (short > 0) {
    return short === 1
      ? "One word short — there's still one in the tray for this."
      : `${short} words short — they're still in the tray.`;
  }
  const at = (text) => placed.indexOf(text);
  if (at(item.noun) !== -1 && at(item.noun) < at(item.article)) {
    return `The little word goes first: ${strong(joinNp(item.article, item.noun))}.`;
  }
  if (tries < 2) return "All the right words — just the order.";
  return `Right words. Start with ${strong(item.answer[0])}.`;
}

/* Everything on the page that changes, repainted on its own — never through
   render(), which would jump the page and cut off the sentence being said. */
function paint() {
  const game = state.sentences;
  const host = document.getElementById("sb-card");
  if (!game || !host) return null;
  const language = game.language;
  document.getElementById("sb-count").textContent = Math.min(game.index + 1, game.items.length);
  document.getElementById("sb-misses").textContent = game.misses;
  document.getElementById("sb-total").textContent = sentenceTally.total;
  if (game.finishedAt) return paintDone(host);

  const item = game.items[game.index];
  const tile = (t, where, mark = "") =>
    `<button class="build-tile ${mark ? `mark-${mark}` : ""}" data-tile="${t.i}" data-where="${where}" lang="${esc(language)}">${esc(t.text)}</button>`;
  const placed = game.placed.map((i) => item.tiles[i]);
  const right = language === "es-ES" ? ["¡Perfecto!", "¡Eso es! Got there."] : ["Perfecte!", "Això és! Got there."];
  const verdict = game.shown ? "That's how it goes." : game.tries ? right[1] : right[0];
  host.innerHTML = `
    <div class="card build-card ${game.solved ? "solved" : ""}">
      <p class="build-prompt">${esc(item.en)}</p>
      <div class="build-line" aria-label="Your sentence">${
        game.solved
          ? `<span class="build-said" lang="${esc(language)}">${esc(item.target)}</span>`
          : placed.map((t, slot) => tile(t, "line", game.marks?.[slot])).join("") ||
            `<span class="build-empty">Tap the words below</span>`
      }</div>
      <p class="build-hint" aria-live="polite" ${game.hint && !game.solved ? "" : "hidden"}>${game.solved ? "" : game.hint ?? ""}</p>
      ${
        game.solved
          ? `<p class="build-verdict">${verdict}</p>
             ${game.slipped ? `<p class="build-why">${articleReason(item, language)}</p>` : ""}
             ${item.deck ? `<p class="tiny muted sb-from">From ${esc(item.deck)}</p>` : ""}
             ${sayBlock(game)}
             <div class="btn-row">
               <button class="btn btn-primary" id="sb-next" ${game.hearing || state.recorder.isRecording ? "disabled" : ""}>${
                 game.index + 1 < game.items.length ? "Next" : "Finish"
               }</button>
             </div>`
          : `<div class="build-tray">${item.tiles
              .map((t) =>
                game.placed.includes(t.i)
                  ? `<span class="build-tile build-gap" aria-hidden="true">${esc(t.text)}</span>`
                  : tile(t, "tray")
              )
              .join("")}</div>
             <div class="btn-row">
               ${game.tries >= 2 ? `<button class="btn btn-ghost" id="sb-show">Show me</button>` : ""}
               <button class="btn btn-primary" id="sb-check" ${game.placed.length && !game.marks ? "" : "disabled"}>Check</button>
             </div>`
      }
    </div>`;

  const card = host.firstElementChild;
  card.addEventListener("click", (event) => {
    const button = event.target.closest("button.build-tile");
    if (!button || game.solved) return;
    const i = Number(button.dataset.tile);
    const placing = button.dataset.where === "tray";
    if (placing) game.placed.push(i);
    else game.placed = game.placed.filter((x) => x !== i);
    game.marks = null;
    game.hint = null;
    paint();
    if (placing) sayTile(item.tiles[i].text);
  });
  document.getElementById("sb-check")?.addEventListener("click", check);
  document.getElementById("sb-show")?.addEventListener("click", show);
  document.getElementById("sb-next")?.addEventListener("click", next);
  const listen = document.getElementById("sb-listen");
  listen?.addEventListener("click", () =>
    sayAloud(listen, item.target, language, undefined, item.voice ? { voice: item.voice, deck: item.deck } : {})
  );
  document.getElementById("sb-record")?.addEventListener("click", toggleSay);
  card.querySelectorAll("[data-say-chip]").forEach((chip) => chip.addEventListener("click", () => sayChip(chip, item)));
  const yours = document.getElementById("sb-yours");
  yours?.addEventListener("click", () => {
    if (!game.take?.blob) return;
    stopEverything();
    player.play(game.take.blob).catch(() => toast("Couldn't play that clip."));
  });
  return card;
}

// ------------------------------------------------------------- say it

/* v167: once the sentence is built, say it — *"a record and listen action
   after it is entered correctly, so I can practise saying the phrase"*.
   Listen (the model), the mic, and Yours (your last take played back). With
   the Azure key a take is scored the drill's way — the weakest word is the
   number — and its words shown as chips; without it you can still hear
   yourself. As many goes as you like; each replaces the last.

   Nothing is filed. A built sentence is not a card (a frame's never is; a
   deck sentence's card is drilled in the drill), and only the drill's goes
   move level two and Review — the rule the chat's "Now you say it" keeps
   too. Leaving the sentence (Next, Home) stops a take in progress. */
function sayBlock(game) {
  const recording = state.recorder.isRecording;
  return `
    <div class="sb-say">
      <span class="sb-say-label">Now say it</span>
      <div class="sb-say-row">
        <button class="btn btn-ghost" id="sb-listen">Listen</button>
        <button class="record sb-record ${recording ? "recording" : ""}" id="sb-record"
                aria-label="${recording ? "Stop recording" : "Record yourself saying it"}" aria-pressed="${recording}"
                ${game.hearing ? "disabled" : ""}>${MIC_SVG}</button>
        <button class="btn btn-ghost" id="sb-yours" ${game.take?.blob && !recording ? "" : "disabled"}>Yours</button>
      </div>
      <p class="tiny muted sb-say-note" id="sb-say-note">${
        game.sayNote ??
        (settings.hasAzure
          ? "Tap the mic, say it, tap again. As many goes as you like."
          : "Tap the mic, say it, tap again, then play Yours. Scoring needs the Azure key in Settings.")
      }</p>
      <div id="sb-say-result">${takeResult(game)}</div>
    </div>`;
}

function takeResult(game) {
  const scored = game.take?.scored;
  if (!scored) return "";
  const score = attemptScore(scored);
  const words = (scored.words ?? [])
    .map((word) => ({ ...word, score: word.errorType === "Omission" ? 0 : word.score }))
    .filter((word) => typeof word.score === "number");
  const weakest = [...words].sort((a, b) => a.score - b.score)[0];
  return `
    <div class="xat-result ${scoreClass(score)}">
      ${score != null ? scoreDial(score) : ""}
      <div class="xat-result-text">
        ${
          score == null
            ? `<b>Heard, not scored.</b>`
            : score >= GOOD
            ? `<b>Every word cleared ${GOOD}.</b>`
            : weakest
            ? `<b>Weakest word: «${esc(weakest.word)}»</b> at ${Math.round(weakest.score)}.`
            : `<b>${Math.round(score)}</b>`
        }
        ${scored.transcript ? `<span class="muted">Heard: ${esc(scored.transcript)}</span>` : ""}
      </div>
    </div>
    ${
      words.length
        ? `<div class="chips sb-chips">${words
            .map(
              (w) =>
                `<button class="chip sb-chip ${scoreClass(w.score)}" data-say-chip="${esc(sayable(w.word))}" lang="${esc(game.language)}"
                         aria-label="Hear ${esc(sayable(w.word))}">${PLAY_SVG}${esc(sayable(w.word))} <b>${Math.round(w.score)}</b></button>`
            )
            .join("")}</div>
           <p class="tiny muted sb-chip-note">Tap a word to hear it; tap it again to hear it slowly.</p>`
        : ""
    }`;
}

/* v168: a word chip says its word — *"if when I tap on the individual words
   … they could say the word … I can then check the pronunciation of the
   ones I'm not quite hitting"*. The drill's word-say (score.js), in a chip:
   the word synthesised on its own in the sentence's voice (a deck card's
   own, named, so the mix doesn't hand a bare word another voice), cached
   like any line. A second tap on the same chip says it at Slow's rate, a
   third at full speed again — one control rather than a second row of Slow
   buttons under four or seven chips. */
const sayable = (word) => String(word ?? "").replace(/^[¿¡"«“(]+|[.,!?;:…»"”)]+$/g, "");

function sayChip(chip, item) {
  const game = state.sentences;
  if (!game || state.recorder.isRecording) return;
  const word = chip.dataset.sayChip;
  const slow = game.lastChip === chip.dataset.sayChip && !game.lastChipSlow;
  game.lastChip = word;
  game.lastChipSlow = slow;
  sayAloud(chip, word, game.language, "Couldn't play that word.", {
    ...(item.voice ? { voice: item.voice, deck: item.deck } : {}),
    rate: slow ? settings.slowRate : 1,
  });
}

async function toggleSay() {
  const game = state.sentences;
  if (!game?.solved || game.hearing) return;
  const item = game.items[game.index];
  const note = (text) => {
    game.sayNote = text;
    const el = document.getElementById("sb-say-note");
    if (el) el.textContent = text;
  };
  if (state.recorder.isRecording) {
    clearInterval(state.levelTimer);
    state.levelTimer = null;
    game.hearing = true;
    const result = await state.recorder.stop();
    if (state.sentences !== game || game.items[game.index] !== item) return;
    if (!result) {
      game.hearing = false;
      game.sayNote = "Too short — try again.";
      paint();
      return;
    }
    game.take = { blob: result.blob, scored: null };
    if (!settings.hasAzure) {
      game.hearing = false;
      game.sayNote = "Play Yours to hear it beside Listen.";
      paint();
      return;
    }
    game.sayNote = "Scoring…";
    paint();
    const scored = await scoring.score(result.blob, { text: item.target, language: game.language }, settings);
    if (state.sentences !== game || game.items[game.index] !== item) return;
    game.hearing = false;
    game.take.scored = scored;
    game.sayNote = scored ? "Again? Tap the mic." : scoring.lastError || "Couldn't score that. Try again.";
    paint();
    return;
  }
  stopEverything();
  state.recorder = new Recorder();
  try {
    await state.recorder.start();
  } catch (error) {
    toast(
      String(error?.name) === "NotAllowedError"
        ? "Microphone blocked. Allow it in Safari's site settings."
        : "Couldn't start recording."
    );
    return;
  }
  game.sayNote = null;
  paint();
  const listening = () => note(`Listening… ${state.recorder.elapsed().toFixed(1)}s. Tap again when you've said it.`);
  listening();
  state.levelTimer = setInterval(listening, 100);
}

/* Said as it is placed, every tile alike so the sound carries no verdict.
   Only with Azure, in Azure's voice (`fast`): the iOS browser voice can fail
   silently and its toast would fire on every tap. Not l' or a l': a voice
   given a bare elided article says the letter, which teaches the wrong
   thing — it is heard joined to its noun when the line is said. */
function sayTile(text) {
  if (!settings.hasAzure || /['’]$/.test(text)) return;
  const line = document.querySelectorAll(".build-line .build-tile");
  const el = line[line.length - 1];
  if (el) sayAloud(el, text, state.sentences.language, "", { fast: true });
}

function check() {
  const game = state.sentences;
  const item = game.items[game.index];
  const placed = game.placed.map((i) => item.tiles[i].text);
  if (placed.includes(item.wrong)) game.slipped = true;
  if (placed.length === item.answer.length && placed.every((t, k) => t === item.answer[k])) {
    solve();
    return;
  }
  game.misses += 1;
  game.tries += 1;
  game.marks = marksFor(item, placed);
  game.hint = hintFor(item, placed, game.tries, game.language);
  paint();
  // The shake is the moment it lands; the marks are what stays.
  document.querySelectorAll(".build-line .build-tile:not(.mark-ok)").forEach((el) => {
    el.classList.add("miss");
    setTimeout(() => el.classList.remove("miss"), 500);
  });
}

function show() {
  const game = state.sentences;
  const item = game.items[game.index];
  game.misses += 1;
  game.shown = true;
  game.marks = null;
  game.hint = null;
  const free = [...item.tiles];
  game.placed = item.answer.map((text) => {
    const at = free.findIndex((t) => t && t.text === text);
    const t = free[at];
    free[at] = null;
    return t.i;
  });
  solve();
}

function solve() {
  const game = state.sentences;
  game.solved = true;
  if (!game.shown) sentenceTally.recordBuilt();
  const card = paint();
  /* Said as it lands — Azure only, as the tiles are. Listen beside it goes
     through sayAloud whatever the voice. */
  const listen = document.getElementById("sb-listen");
  if (settings.hasAzure && listen) sayAloud(listen, game.items[game.index].target, game.language, "", { fast: true });
  card?.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
}

function next() {
  const game = state.sentences;
  if (game.index + 1 >= game.items.length) {
    game.finishedAt = Date.now();
    sentenceTally.recordRound({ misses: game.misses });
    paint();
    return;
  }
  stopEverything();
  Object.assign(game, {
    index: game.index + 1, placed: [], tries: 0, solved: false, shown: false, marks: null, hint: null, slipped: false,
    take: null, hearing: false, sayNote: null, lastChip: null, lastChipSlow: false,
  });
  paint();
}

function paintDone(host) {
  const game = state.sentences;
  const seconds = Math.round((game.finishedAt - game.startedAt) / 1000);
  const n = game.items.length;
  const total = sentenceTally.total;
  host.innerHTML = `
    <div class="card match-result">
      <h2>${game.misses ? `Done — ${game.misses} miss${game.misses === 1 ? "" : "es"}.` : `Perfect! ${n} of ${n}, no misses.`}</h2>
      <p class="muted" style="margin:6px 0 12px">${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}. ${total} sentence${total === 1 ? "" : "s"} built all told.</p>
      <div class="btn-row">
        <button class="btn" data-go-home="1">Home</button>
        <button class="btn btn-primary" id="sb-again">Another round</button>
      </div>
    </div>`;
  document.getElementById("sb-again").onclick = startSentences;
  return null;
}
