// Persistence.
//
// Metadata (phrases, attempts, settings) lives in localStorage as JSON —
// small, synchronous, easy to inspect and export. Audio blobs live in
// IndexedDB, which is the only place iOS Safari will hold binary data of
// any size.
//
// iOS can evict a web app's storage after long periods of disuse. Anything
// you'd be sad to lose should be exported from Settings.

import { SEED_PHRASES } from "./content.js";

const KEYS = {
  phrases: "xerra.phrases",
  attempts: "xerra.attempts",
  settings: "xerra.settings",
  seeded: "xerra.seeded",
  aboutMe: "xerra.aboutMe",
  aiLog: "xerra.aiLog",
  decks: "xerra.decks",
  progress: "xerra.progress",
  messages: "xerra.messages",
  chats: "xerra.chats",
  feeds: "xerra.feeds",
  books: "xerra.books",
  stories: "xerra.stories",
  streak: "xerra.streak",
  match: "xerra.match",
  sentences: "xerra.sentences",
  reviewAside: "xerra.reviewAside",
  reviewFirst: "xerra.reviewFirst",
  retired: "xerra.retired",
  past: "xerra.past",
  purgedAudio: "xerra.purgedAudio",
  leftoverAudio: "xerra.leftoverAudio",
};

/* Level two. A phrase is read aloud until it has been said well four times;
   after that the drill shows only the English and you have to produce the
   Catalan from memory. Trying to remember is the part that makes it stick —
   reading it off the screen a hundredth time doesn't.

   Was two, which turned out to be quick: two good goes on the same morning
   promoted a phrase that hadn't been away from the screen long enough to have
   been remembered rather than just repeated. Nothing stores the level — it is
   computed live from the attempts — so raising this demotes the phrases that
   only just cleared the old line, which is the intended effect and not a
   migration to write. Deb-o-lingo uses the same number; keep them in step. */
export const RECALL_AFTER = 4;
/* The review ladder, in days — see `library.reviewOf`. */
const REVIEW_DAYS = [1, 2, 4, 8, 16, 32, 64];
/* A day with a miss in it takes the card this many rungs down the ladder. */
const REVIEW_STEP_BACK = 2;
/* Missed on this many days running, a card is rested this many days. */
const REVIEW_REST_AFTER = 3;
const REVIEW_REST_DAYS = 7;
/* Goes kept in full for each phrase; older ones are folded into
   `library.past` (see `library.prune`). */
export const ATTEMPTS_KEEP = 5;
// How long a recording no go points at is kept, in case its go comes back.
export const LEFTOVER_DAYS = 30;
/* A card shown in Review and not said is put away this many days. */
export const REVIEW_ASIDE_DAYS = 3;
/* The fifth string in deck-key space, after `*`, `★`, `family:` and
   `section:`: the phrases whose review has come round. */
export const REVIEW_DECK = "review:due";
export const WEAK_DECK = "weak:spots";
export const WEAK_THRESHOLD = 85;
const RECALL_PASS = 75; // the same "close" line the drill verdict uses

const DB_NAME = "xerra";
/* Bumped to 2 for the pictures store, and to 3 for the two an imported book
   needs. The upgrade handler creates whatever is missing rather than assuming
   a fresh database, so an install that predates either keeps its recordings
   and its cached model audio and simply gains the new boxes. */
const DB_VERSION = 3;
const STORE_MODEL = "modelAudio";
const STORE_RECORDINGS = "recordings";
const STORE_PICTURES = "pictures";
/* A whole imported book's pages. Here rather than in localStorage because a
   novel is a couple of hundred kilobytes of text on its own, and localStorage
   is a five-megabyte drawer shared with the phrases and the attempts. Not in
   export/import, for the reason the recordings and the drawings aren't: it is
   re-derivable from the EPUB file, which the reader still has. */
const STORE_BOOKS = "books";
/* What the assistant said about one page, keyed by a hash of that page's
   text rather than by any id. That is what makes a re-import after an
   eviction free: the same file chunks to the same pages, so the same hashes
   come back and the glosses are already there. In export/import, because
   these are the one part of a book that cost real money to produce. */
const STORE_GLOSSES = "bookGlosses";
const SEED_REPLACEMENTS = new Map([
  ["Em falta pressió a l'esquena.", "Més pit!"],
  // 'Va estar plovent' is Spanish's estuvo lloviendo calqued into Catalan;
  // natural Catalan just says va ploure. Same card, same attempts.
  ["Ahir va estar plovent tot el dia.", "Ahir va ploure tot el dia."],
  // The letter W (v165): *ve doble*, the IEC's first name for it and the one
  // the Azure voice says. Same card, same attempts.
  ["doble ve", "ve doble"],
]);

/* Seed cards that have been withdrawn from the starter decks.

   Cutting a phrase out of SeedContent.swift stops it being *installed*; it
   does nothing about the phones that already have it, so the Spanish past
   decks would have gone on being the eighty-two-card version they were the
   day they arrived, with the new cards added on top. A deck trimmed to eight
   is the point of the trim, so it has to reach the device.

   The one rule is that practice is never thrown away: a retired card you have
   actually recorded against stays, with its attempts and its score history,
   and is yours to delete from the phrase sheet like anything else. Only the
   ones you never got to are cleared out — and a card with no attempts has no
   recordings either, so there is nothing in IndexedDB to chase.

   It is hand-maintained, like SEED_REPLACEMENTS: the generator only ever sees
   the content that is still there, so it cannot know what left. */
const SEED_RETIRED = new Set([
  "Todos los días desayunaba a las siete.",
  "Cuando era pequeña, vivía en Sevilla.",
  "Mi abuelo siempre llevaba sombrero.",
  "Hacía mucho calor aquella tarde.",
  "Los sábados íbamos a la playa.",
  "No me gustaba nada el pescado.",
  "Estábamos cansados y no queríamos salir.",
  "Ella tenía veinte años entonces.",
  "Antes fumaba, pero ya no.",
  "Eran las tres de la mañana.",
  "El piso era pequeño pero tenía mucha luz.",
  "De niño jugaba al fútbol en la calle.",
  "Siempre nos decía la verdad.",
  "Ayer comí en casa de mi madre.",
  "Fuimos a Madrid el fin de semana pasado.",
  "Se me cayó el móvil al suelo.",
  "Nací en mil novecientos ochenta.",
  "Hice la compra esta mañana.",
  "Tuvimos que esperar media hora.",
  "La semana pasada vi a Marta en el mercado.",
  "Empezó a llover de repente.",
  "Vino a la fiesta pero no se quedó.",
  "Mientras cenábamos, se fue la luz.",
  "Leía tranquilamente cuando entró mi hermano.",
  "Hacía sol cuando salimos de casa.",
  "Conducía despacio porque llovía.",
  "Anteayer me levanté a las seis.",
  "La conocí en Granada en dos mil quince.",
  "Siempre que venía, traía flores.",
  "Estudiábamos juntos en la universidad.",
  "Le pregunté cómo estaba.",
  "Se cayó porque el suelo estaba mojado.",
  "Me dijo que había estado en Japón.",
  "Ella había trabajado allí antes de conocerme.",
  "El tren ya había salido.",
  "De joven trabajaba en un banco.",
  "Habían cerrado la tienda antes de las ocho.",
  "¿Has estado alguna vez en Bilbao?",
  "Todavía no he terminado.",
  "El año pasado viajamos a Perú.",
  "Ya he hablado con ella.",
  "Esta mañana se me ha roto el móvil.",
  "Nunca he probado el pulpo.",
  "En dos mil diecinueve probé el pulpo por primera vez.",
  "Antes no me gustaba el pulpo.",
  "Los domingos comíamos en casa de mi abuela.",
  "Le vi cuando salía del trabajo.",
  "Esta tarde ha llamado tu madre.",
  "Se casaron en junio.",
  /* The second sweep, 2026-09: the leftover grammar-book cards, replaced by
     sentences from the owner's actual life — England instead of Germany, the
     band instead of the hotel summer job, the rehearsal instead of the
     phantom brother. Both languages of each, since the decks are twins. */
  "Vaig estar tres anys a Alemanya.",
  "Estuve tres años en Alemania.",
  "Aquell estiu vaig treballar en un hotel.",
  "Aquel verano trabajé en un hotel.",
  "Avui he vist el teu germà.",
  "Hoy he visto a tu hermano.",
]);

/* When each deck (or family of them) reached the phone, for restoring a backup
   from before v190, which doesn't say what it had been offered. A deck that
   came after the backup was made is missing from it because it is newer;
   anything else missing was deleted. Finished: later backups carry the list
   themselves (`seeded`), so a deck added after v190 does not go here, and one
   not here is newer than any backup that needs this. */
const DECK_ARRIVED = Object.fromEntries(
  Object.entries({
    "2026-08-13T19:43:53Z": ["Sounds", "Cafès i sortir", "Feina", "Castells"],
    "2026-08-22T08:23:50Z": ["Salutacions", "Tapes", "El mercat"],
    "2026-08-31T19:27:12Z": ["Pasado"],
    "2026-09-01T06:31:52Z": ["Passat"],
    "2026-09-04T21:45:43Z": [
      "Paraules · A taula", "Paraules · Al carrer", "Paraules · Cada dia", "Paraules · Preguntes", "Paraules · El rellotge",
      "Paraules · Fora de casa",
    ],
    "2026-09-07T06:12:14Z": ["Futur", "Condicional", "Subjuntiu", "Futuro", "Subjuntivo"],
    "2026-09-07T20:29:35Z": ["Pronoms", "Intercanvi"],
    "2026-11-21T10:41:44Z": ["Nadal"],
    "2026-11-26T07:22:06Z": [
      "Paraules · Els dies", "Paraules · Els mesos", "Paraules · Números 1–10", "Paraules · Números 11–20",
      "Paraules · Números 30–1000",
    ],
    "2026-11-27T08:12:46Z": ["Quant"],
    "2026-12-08T14:38:42Z": ["Paraules · L'alfabet"],
  }).flatMap(([date, decks]) => decks.map((deck) => [deck, new Date(date).getTime()]))
);

/** Whether a seed card came after a backup made at `when` (NaN: can't tell, so no). */
const arrivedAfter = (seed, when) =>
  !Number.isNaN(when) && (DECK_ARRIVED[seed.deck] ?? DECK_ARRIVED[seed.deck.split(" · ")[0]] ?? Infinity) > when;

/* A focusNote that was wrong, and the note it was.

   Reported from the phone as "some of the listen for bits are wrong", with a
   card claiming three syllables for a four-syllable phrase on screen. Seventeen
   of the 354 Catalan notes were, and a handful of them were wrong in the way
   that matters most here: they named a sound the word has not got — «català,
   the final n gone» on a word with no n in it, «parlar loses the t» on a word
   with no t — or they contradicted a rule the app itself teaches three cards
   away, like the final t after n that «quant» was said to keep while «amunt»,
   «moment» and «evident» all lose theirs.

   Fixing the Swift is not enough to fix the phone. `SEED_REPLACEMENTS` matches
   on a card's *text* and this is a card whose text has not changed, and the
   backfill below only ever fills a blank, so nothing here would have reached
   an installed card. So this matches on the **old note**: a card still
   carrying exactly the wrong wording takes the corrected one, and a note you
   have edited yourself in the editor is yours and is left alone — the same
   bargain the gender backfill makes, made against a value rather than against
   emptiness.

   Hand-maintained, like the two lists above and for the same reason: the
   generator only ever sees the content that is there now, so it cannot know
   what a note used to say. The way to build an entry is to take the old string
   out of git. */
/* Seed cards that open the next Review session when they first arrive on the
   phone. Asked for with the Nadal deck: *"add them in a deck, and start
   review with ten of them"* — new cards otherwise only reach Review as the
   random top-up, one or two at a time. Matched by text, and only at the
   moment `installNewSeedContent` installs the card, so it happens once: a
   card already on the phone, or one deleted, is never queued again. */
const SEED_REVIEW_FIRST = new Set([
  "Tens algun pla per Nadal?",
  "Els meus pares venen de Londres per Nadal i es queden fins a Reis.",
  "La meva dona treballa a Glasgow.",
  "Així que hi aniré per Nadal.",
  "Hi farà un fred que pela.",
  "Tant de bo em pogués quedar aquí.",
  "I tu, quins plans tens?",
  "Què fas per Nadal?",
  "Et quedes a Barcelona?",
  "El que més m'agrada d'aquestes dates és quan les famílies van a buscar el tió al parc.",
  /* Days, months and numbers (v141): *"my pronunciation isn't too good on
     some of them"*. The ten whose spelling misleads most. */
  "dimarts",
  "dijous",
  "dissabte",
  "diumenge",
  "gener",
  "juny",
  "octubre",
  "quatre",
  "vuit",
  "dotze",
  /* The alphabet (v155): the ten letter names a reader of the spelling
     gets most wrong. */
  "e",
  "o",
  "ge",
  "hac",
  "jota",
  "erra",
  "ve baixa",
  "i grega",
  "zeta",
  "ela geminada",
  /* Quant (v143), asked for with the scale; the seven rungs of m'agrada and
     three where the de rule bites. */
  "No m'agrada gens.",
  "No m'agrada gaire.",
  "M'agrada una mica.",
  "M'agrada bastant.",
  "M'agrada força.",
  "M'agrada molt.",
  "M'agrada moltíssim.",
  "No tinc gens de temps.",
  "Una mica de sucre, si us plau.",
  "Hi ha bastant gent avui.",
]);

const SEED_NOTE_FIXES = new Map([
  ["On em poso?", "Three quick syllables, rising at the end. Unstressed o in 'poso' rises toward u."],
  ["Aquesta setmana", "Four vowels, three of them schwa: 'əˈkɛstə səˈmanə'. Only the stressed ones keep their colour."],
  ["Quedem per fer un vermut diumenge?", "'diumenge' is di-u-MEN-jə, four syllables, soft final g."],
  ["Un dia parlaré bé el català.", "pər-lə-RÉ BÉ: two schwas and then the stressed é. kə-tə-LÀ, the final n gone."],
  ["Ahir a la nit vaig parlar amb ella.", "pər-LA loses the t and the r both. 'Amb ella' runs as am-BE-llə."],
  ["Què et va dir?", "'Què et' elides to KE-ət, and 'dir' loses its r — DI. Four words, three sounds."],
  ["Vaig tirant.", "'Vaig' is 'batch' — v as b, final ig as tch. Two words, four sounds, very common."],
  ["Plego a les sis.", "'plegar' for finishing work is very Catalan. Unstressed e is schwa: 'plə-GU'."],
  ["quant?", "The same as 'quan' with a t on the end, and that t is the only thing that tells them apart."],
  ["els diners", "di-NES. The final -rs is silent, so the word ends on the s — never the English 'diners'."],
  ["Què vol dir «pinya»?", "kè BOL DI PI-nyə: què has an open è, the v of vol is a b, and dir keeps its r."],
  ["Vam estar dues hores esperant.", "'Dues hores' is DU-əz-O-rəs with the h silent. əs-pə-RANT ends on a hard t."],
  ["Estava llegint quan va marxar la llum.", "llə-JINT opens on the palatal ll and has the soft j. 'Llum' ends on a hummed m."],
  ["El conec de la colla.", "əl ku-NÈK də lə KO-ʎə: conec ends on a hard k, and colla has the lli of 'million'."],
  ["la forquilla", "fur-KEE-lya. The unstressed o is a u and the final a is a schwa. The ll is the palatal one — the lli of 'million', never the plain y of 'yes'."],
  ["Bon dia! Que em pot posar un tallat, si us plau?", "'si us plau' runs together as roughly 'si-us-plau' — don't over-separate it."],
  ["Estic segur que anirà bé.", "əs-TIK sə-GUR: estic ends on a hard k, segur keeps its r. ə-ni-RÀ BÉ."],
]);

/* What `xerra.seeded` remembers a seed card by: its text, except that the
   second card with the same words (Estrenyeu! and Aguanteu! are each in two
   Castells decks) is remembered with its deck. Known by the text alone, the
   second never reached a phone that already had the first. */
const SEED_KEYS = new Map();
{
  const seen = new Set();
  for (const seed of SEED_PHRASES) {
    SEED_KEYS.set(seed, seen.has(seed.text) ? `${seed.deck}|${seed.text}` : seed.text);
    seen.add(seed.text);
  }
}
export const seedKey = (seed) => SEED_KEYS.get(seed) ?? seed.text;

// The deck anything you write yourself lands in. It sorts ahead of the seed
// decks everywhere rather than alphabetically, because it's the one you came
// to look at.
export const MY_PHRASES = "My phrases";

/* Cards about the learner's own life, written by the assistant from an
   interview rather than typed in. An ordinary deck name and nothing more —
   the cards inside it are ordinary phrases, so they drill, star, score, level
   up and export exactly like every other card, and no part of the app has to
   learn about them. Only the row that leads to it is special. */
export const ABOUT_DECK = "About me";


/* A rung's mark: seven bars rising left to right, the bars up to this rung
   filled and the rest faint, so the buttons read as one ladder. */
function scaleMark(rank) {
  const bars = Array.from({ length: 7 }, (_, i) => {
    const h = 4 + i * 3;
    return `<rect x="${i * 9}" y="${24 - h}" width="6" height="${h}" rx="1.5" fill="currentColor" opacity="${i <= rank ? 1 : 0.2}"/>`;
  }).join("");
  return `<svg class="scale-mark" viewBox="0 0 60 24" width="60" height="24" aria-hidden="true">${bars}</svg>`;
}

/* The shape a past sentence has: a dot is an event in a time-boxed past, a
   line is a stretch of past time with no box round it, plenty of sentences are
   a line with a dot cutting across it, and the two perfects sit off that line
   entirely. The past-tense decks are built on that picture, and the drill
   makes you name the shape before it will show you the sentence — you decide
   what you are drawing, then you say the words.

   `term` is the grammar-book name, and it is on the screen every time without
   ever being the thing you are asked for: the question is always the picture,
   the answer always arrives carrying the proper word for it. `endings` is the
   other half of that — the whole point of the imperfect deck is that -aba and
   -ía *are* the line, so the ending is printed with the verdict rather than
   left to be noticed.

   `endings` is keyed by language, and that is the one thing in this table that
   had to learn about more than one. The shapes themselves are the same picture
   in Spanish and in Catalan — a dot is a dot — but what you *say* to draw one
   is not: Spanish inflects the verb (comí) and spoken Catalan puts an
   auxiliary in front of the plain one (vaig menjar). Printing Spanish endings
   under a Catalan verdict would teach the wrong half of the thing this table
   exists to teach, so `aspectOf` reads the card's own language and picks. A
   language with no line here simply gets no endings printed — the mark, the
   label, the gloss and the term all still work, so a new language costs
   nothing until someone writes the line for it.

   Every shape belongs to a `group`, and the group is the question the gate
   asks. The past decks ask about the shape of time — dot or line — and the
   three `base` shapes there are always on offer. The future and conditional
   decks ask *when*: will it, would it, or is it as good as now. The
   subjunctive decks ask *how you hold the sentence*: a fact, a wish, a doubt,
   or a moment that hasn't come. A card is asked its own group's question and
   offered its own group's shapes, so a queue mixing the three (Shuffle all of
   Grammar) still asks one clean question per card rather than ten buttons.
   Every shape wears a `hue` — one of the deck-row colours — on its mark, its
   choice button's edge, its verdict and the phrase sheet, so a shape looks
   like itself wherever it turns up. The choices used to be deliberately
   uncoloured, on the argument that a coloured choice reads as a recommended
   one; that holds for *one* coloured choice and not for every choice wearing
   its own, and it was asked for — grammar in black and white is grammar
   looking as dull as people expect it to be. No shape wears green or red,
   which are the verdict's, and none wears the drill's own colours as fills.
   Adding a shape is an entry here, in a group, and cards that name it. */
export const ASPECTS = {
  dot: {
    hue: "orange",
    /* The box is in the picture on purpose: what makes a dot a dot is the box
       round the time, so the mark draws it. Square brackets because the box is
       shut — against the present perfect's round ones, which are a stretch of
       time still open into now. A drawn-border version (a `.mark-box` span —
       marks render unescaped, so markup works) was tried and put back: the
       bracket glyphs sit better in the mark column. */
    group: "past",
    mark: "[●]",
    label: "A dot in a box",
    gloss: "an event in a time-boxed past",
    term: "preterite (simple past)",
    /* Catalan's line is the periphrastic one on purpose. The one-word passat
       simple (aní, menjà) is real and is what a conjugation table shows you,
       but nobody says it out loud — so the ending printed here is the
       auxiliary, which is what actually marks a dot in speech. */
    endings: {
      "es-ES": "-é / -ó · -í / -ió",
      "ca-ES": "vaig · vas · va + the plain verb",
    },
    base: true,
  },
  line: {
    hue: "blue",
    group: "past",
    mark: "▬▬",
    label: "A line",
    gloss: "a habit, a state, a background",
    term: "imperfect",
    endings: {
      "es-ES": "-aba · -ía — always the line",
      "ca-ES": "-ava · -ia — always the line",
    },
    base: true,
  },
  /* Past continuous (`estaba + -ndo`) lives here rather than in a key of its
     own: it is a *flavour* of the imperfect, not a separate tense, and the
     imperfect also does habits and states that the continuous cannot. So
     "past continuous + preterite" is one instance of this shape, and the one
     the cards lean on hardest, but it isn't the whole of it. */
  both: {
    hue: "purple",
    group: "past",
    mark: "▬●▬",
    label: "Both",
    gloss: "a line with a dot cutting across it",
    term: "imperfect + preterite",
    endings: {
      "es-ES": "-aba/-ía running, -ó/-ió cutting in",
      "ca-ES": "-ava/-ia running, vaig/va cutting in",
    },
    base: true,
  },
  /* The one shape whose name steps outside the dot-and-line picture, and
     deliberately. What a pluperfect is measured against can be a dot (*cuando
     llegué*), a line (*no lo sabía*), or a past moment never named at all
     (*nunca había visto*) — so "a dot before the dot" claimed something about
     the anchor that isn't true, and reading it that way is the mistake. Hence
     an *event* before the event, and a mark that ends on a plain tick: `●` is
     always a specific moment in this table, and the anchor here is whatever
     past moment you happen to have landed on. */
  pastPerfect: {
    hue: "teal",
    group: "past",
    mark: "●···|",
    label: "An event before the event",
    gloss: "already over before that past moment",
    term: "past perfect (pluperfect)",
    endings: {
      "es-ES": "había · habías · había + -ado / -ido — the 'I had gone / eaten' one",
      "ca-ES": "havia · havies · havia + -at / -ut / -it — the 'I had gone / eaten' one",
    },
  },
  /* The picture is the whole reason this one is learnable: a line back in the
     past, dashed forward to the dot of now, and the brackets are the stretch
     of time — today, this week, this year, ever — that still has now inside
     it. That bracket is exactly what chooses it over the preterite in Spain,
     which is the decision the `Hoy o ayer` deck exists to drill. */
  presentPerfect: {
    hue: "gold",
    group: "past",
    mark: "(▬···●)",
    label: "A line reaching now",
    gloss: "in a stretch of time that includes today",
    term: "present perfect",
    endings: {
      "es-ES": "he · has · ha + -ado / -ido — the 'I have gone / eaten' one",
      "ca-ES": "he · has · ha + -at / -ut / -it — the 'I have gone / eaten' one",
    },
  },

  /* ---- Ahead of now: the future and conditional decks.

     Three shapes, and the third is the one that catches people. English says
     "I'm going to Girona tomorrow" and a learner reaches for a future; both
     these languages say a plan already in the diary in the plain present
     (*demà vaig a Girona*, *mañana voy a Girona*), and Catalan in particular
     has no *vaig a* future at all — *vaig a* means you are physically on your
     way somewhere. So the gate offers the present beside the future and the
     conditional, and the odd cards in the future decks are exactly these.

     The conditional's ending is worth saying out loud on every verdict: it is
     the line's ending (-ia / -ía) put on the whole infinitive, in both
     languages, which is why *would* looks like *used to* moved ahead. */
  will: {
    hue: "blue",
    group: "ahead",
    mark: "|→●",
    label: "It will",
    gloss: "ahead of now, and you're saying it'll come — a promise, a forecast",
    term: "future",
    endings: {
      "ca-ES": "-ré · -ràs · -rà · -rem · -reu · -ran, on the whole infinitive",
      "es-ES": "-é · -ás · -á · -emos · -éis · -án, on the whole infinitive",
    },
    base: true,
  },
  would: {
    hue: "purple",
    group: "ahead",
    mark: "|⇢○",
    label: "It would",
    gloss: "in a world that isn't this one — or a softer, politer ask",
    term: "conditional",
    endings: {
      "ca-ES": "-ria · -ries · -ria · -ríem · -ríeu · -rien — the line's ending, on the whole infinitive",
      "es-ES": "-ía · -ías · -ía · -íamos · -íais · -ían — the line's ending, on the whole infinitive",
    },
    base: true,
  },
  now: {
    hue: "orange",
    group: "ahead",
    mark: "|●",
    label: "Already fixed",
    gloss: "in the diary already, or how things stand — so it's said in the present",
    term: "present",
    endings: {
      "ca-ES": "the ordinary present — demà tinc, la setmana que ve anem",
      "es-ES": "the ordinary present — mañana tengo, la semana que viene vamos",
    },
    base: true,
  },

  /* ---- The mood: the subjunctive decks.

     The question here is not when but how you hold the sentence. A fact is
     stated straight, in the tenses above. Everything else is the subjunctive,
     and it comes in three kinds a learner can actually feel: you *want* it and
     it is someone else's to do (vull que vinguis), you *doubt* it or you are
     *reacting* to it (no crec que sigui, m'alegro que hagis vingut), or the
     moment simply *hasn't come* (quan arribi, abans que marxis, perquè ho
     sàpigues). The three subjunctive shapes carry `sub` so the verdict can say
     "subjunctive, yes — but a doubt, not a wish": getting the mood right and
     the reason wrong is worth more than a plain red.

     One trap the trigger lines are careful about: Catalan's *potser* takes
     the indicative — potser està — where Spanish's quizá goes subjunctive, so
     quizá is on the Spanish line and potser is on neither.

     All four are `base`: every subjunctive deck offers every one, because the
     odd cards in each deck are the indicative counterparts — *crec que té
     raó* beside *no crec que tingui raó* — and a deck whose name answered its
     own question would be no test at all.

     The endings line is the trigger words and the form together, since the
     trigger is what you hear first and the form is what it makes you say:
     Catalan swaps in -i (parli, vinguis, sigui), Spanish swaps the vowel
     (hable, vengas, sea). */
  fact: {
    hue: "blue",
    group: "mood",
    mark: "●",
    label: "A fact",
    gloss: "stated as so — how things are, or what you yourself will do or want to do",
    term: "indicative — no subjunctive",
    endings: {
      "ca-ES": "the plain tenses — és · té · vindrà · va venir",
      "es-ES": "the plain tenses — es · tiene · vendrá · vino",
    },
    base: true,
  },
  wish: {
    hue: "orange",
    group: "mood",
    mark: "→○",
    label: "A wish or a push",
    gloss: "you want it to happen, and it's someone else's to do",
    term: "subjunctive — wanting",
    endings: {
      "ca-ES": "vull que · cal que · espero que · tant de bo + the -i forms: vinguis · sigui · faci",
      "es-ES": "quiero que · hace falta que · espero que · ojalá + the swapped vowel: vengas · sea · haga",
    },
    base: true,
    sub: true,
  },
  doubt: {
    hue: "purple",
    group: "mood",
    mark: "?○",
    label: "A doubt or a feeling",
    gloss: "you're not sure it's so, or you're reacting to it",
    term: "subjunctive — doubting, feeling",
    endings: {
      "ca-ES": "no crec que · dubto que · m'alegro que · és normal que + the -i forms: sigui · tingui · hagi",
      "es-ES": "no creo que · quizá · me alegro de que · es normal que + the swapped vowel: sea · tenga · haya",
    },
    base: true,
    sub: true,
  },
  notYet: {
    hue: "teal",
    group: "mood",
    mark: "···○",
    label: "Not yet",
    gloss: "a moment that hasn't come — when, before, so that, unless",
    term: "subjunctive — waiting",
    endings: {
      "ca-ES": "quan · abans que · perquè · fins que + the -i forms: arribi · marxis · tingui",
      "es-ES": "cuando · antes de que · para que · hasta que + the swapped vowel: llegue · te vayas · tenga",
    },
    base: true,
    sub: true,
  },

  /* The little words. Catalan conversation is hard to parse for one reason
     above all others: the pronouns that stand in for a place, an amount, a
     whole idea, a thing or a person, and jump in front of the verb — hi, en,
     ho, el/la/els/les, li/els. English has "there" and "it" and puts them
     after; Catalan has five and puts them before, and two of them (hi, en)
     have no English at all. So the gate asks *which little word* before it
     shows the sentence: the English tells you what is being stood in for,
     and you decide which pronoun does it. None of these is `base`, so a deck
     offers exactly the shapes it holds — three in the paired decks, five in
     Tot junt — and Shuffle all of Grammar offers whatever the queue has.
     The mark is the word itself, since a bracket picture would say less
     than the two letters do. Catalan-only: Spanish has lo/la/le and no hi or
     en, so the sentences would not be twins and the point of the pairing
     would be lost. */
  hi: {
    hue: "blue",
    group: "pronoun",
    mark: "hi",
    label: "Hi",
    gloss: "there — a place, or a phrase with a or en in front",
    term: "hi · adverbial pronoun (place)",
    endings: { "ca-ES": "a Horta → hi visc · a l'assaig → hi vaig · en això → hi penso" },
  },
  en: {
    hue: "orange",
    group: "pronoun",
    mark: "en",
    label: "En",
    gloss: "of it, some, any — a phrase with de in front, or an amount",
    term: "en · adverbial pronoun (partitive)",
    endings: { "ca-ES": "de pa → en vull · dos → en tinc dos · d'això → en parlem · n' before a vowel" },
  },
  ho: {
    hue: "purple",
    group: "pronoun",
    mark: "ho",
    label: "Ho",
    gloss: "it — a whole idea, or a bare this / that",
    term: "ho · neuter direct object",
    endings: { "ca-ES": "que plou → ho sé · això → ho vull · said 'u' in Barcelona" },
  },
  el: {
    hue: "gold",
    group: "pronoun",
    mark: "el",
    label: "El, la, els, les",
    gloss: "him, her, it, them — a particular person or thing",
    term: "el · la · els · les · direct object",
    endings: { "ca-ES": "el cafè → el vull · la Marta → la veig · els castells → els porto · l' before a vowel" },
  },
  li: {
    hue: "teal",
    group: "pronoun",
    mark: "li",
    label: "Li, els",
    gloss: "to him, to her, to them — the person it is done to",
    term: "li · els · indirect object",
    endings: { "ca-ES": "a la Marta → li dic · als castellers → els dic · trucar, agradar, dir take li" },
  },
  /* How much: one scale, least to most — gens, gaire, una mica, bastant,
     força, molt, moltíssim. Asked for with the scale written out, from "No
     m'agrada gens" to "M'agrada moltíssim". The English says how much and
     you pick the rung before the sentence shows. Every rung is `base`, so
     the whole ladder is on offer on every card — in Review, with one Quant
     card in the queue, a deck-only offer would be one button answering
     itself. `rank` is the rung, and a pick one rung off is a near miss
     (bastant or força is the fuzzy line the ladder is for). The mark is the
     ladder itself with this rung's bar filled. Catalan-only. */
  gens: {
    hue: "red",
    group: "scale",
    rank: 0,
    mark: scaleMark(0),
    label: "Gens",
    gloss: "not at all — only ever with no",
    term: "rung 1 of 7",
    endings: { "ca-ES": "no m'agrada gens · no tinc gens de temps" },
    base: true,
  },
  gaire: {
    hue: "orange",
    group: "scale",
    rank: 1,
    mark: scaleMark(1),
    label: "Gaire",
    gloss: "not much, not very — only ever with no",
    term: "rung 2 of 7",
    endings: { "ca-ES": "no m'agrada gaire · no hi ha gaire gent" },
    base: true,
  },
  unaMica: {
    hue: "gold",
    group: "scale",
    rank: 2,
    mark: scaleMark(2),
    label: "Una mica",
    gloss: "a little, a bit",
    term: "rung 3 of 7",
    endings: { "ca-ES": "m'agrada una mica · una mica de sucre" },
    base: true,
  },
  bastant: {
    hue: "green",
    group: "scale",
    rank: 3,
    mark: scaleMark(3),
    label: "Bastant",
    gloss: "quite, fairly",
    term: "rung 4 of 7",
    endings: { "ca-ES": "m'agrada bastant · bastant gent, no de" },
    base: true,
  },
  forca: {
    hue: "teal",
    group: "scale",
    rank: 4,
    mark: scaleMark(4),
    label: "Força",
    gloss: "a fair bit, pretty — a notch above bastant",
    term: "rung 5 of 7",
    endings: { "ca-ES": "m'agrada força · força feina, no de" },
    base: true,
  },
  molt: {
    hue: "blue",
    group: "scale",
    rank: 5,
    mark: scaleMark(5),
    label: "Molt",
    gloss: "a lot, very",
    term: "rung 6 of 7",
    endings: { "ca-ES": "m'agrada molt · molt de soroll · molta gent" },
    base: true,
  },
  moltissim: {
    hue: "purple",
    group: "scale",
    rank: 6,
    mark: scaleMark(6),
    label: "Moltíssim",
    gloss: "really, hugely — the top",
    term: "rung 7 of 7",
    endings: { "ca-ES": "m'agrada moltíssim · moltíssima gent" },
    base: true,
  },
};

/* The question each group asks, in the words the gate prints. `question` is
   what stands over the card; `wide` replaces it once a deck has put a shape
   on the table that the question doesn't name — the past group's perfects, so
   far — and `prompt` is the one line under the English saying what to decide.
   The past group's `question` is the whole idea asked as a question, and it
   is the right one right up until a perfect is on offer, at which point it is
   literally the wrong question: neither answer is a button. */
export const ASPECT_GROUPS = {
  past: {
    question: "Dot in a box, or line?",
    wide: "Which shape?",
    prompt: "Decide the shape first. The sentence comes after.",
  },
  ahead: {
    question: "Will, would, or already fixed?",
    prompt: "Decide when first. The sentence comes after.",
  },
  mood: {
    question: "Fact, wish, doubt — or not yet?",
    prompt: "Decide how you hold it first. The sentence comes after.",
  },
  scale: {
    question: "How much?",
    prompt: "Decide where on the scale it sits. The sentence comes after.",
  },
  pronoun: {
    question: "Which little word?",
    prompt: "Decide which pronoun stands in for the missing bit. The sentence comes after.",
  },
};

/* Which shapes the gate offers for the card you are on, in the deck you are
   in.

   Every shape of every group on every card would be wrong: a sentence from
   the imperfect deck has no business offering a subjunctive, and a choice
   that is never the answer anywhere in the deck is noise you have to read
   past every time. So the offer is the card's own group, and within that
   group the shapes the queue actually contains — the deck you picked is
   context, the same way its name already is.

   The group's `base` shapes are always on offer under that. Dot-or-line is
   the question every past sentence poses, and it stays live even in a deck
   that happens to answer it the same way every time; the perfects are extra
   shapes that only turn up where a deck has put them. That floor is also what
   stops a single-shape deck from offering exactly one button and answering
   itself. The other two groups are all base, so their decks always ask the
   whole question. */
export function aspectChoices(queue, phrase) {
  const group = ASPECTS[phrase?.aspect]?.group ?? "past";
  const inPlay = new Set((queue ?? []).map((p) => p?.aspect).filter((key) => ASPECTS[key]));
  return Object.keys(ASPECTS).filter(
    (key) => ASPECTS[key].group === group && (ASPECTS[key].base || inPlay.has(key))
  );
}

/* The shape this card asks about — the entry from the table above, plus the
   card's own `note` saying why *this* sentence is that shape. One call answers
   both "which shape" and "why", so nothing downstream has to hold the phrase
   and the table at the same time. Null for every card without an aspect, which
   is every card outside the past-tense decks. */
export function aspectOf(phrase) {
  const key = phrase?.aspect;
  if (!key || !ASPECTS[key]) return null;
  const shape = ASPECTS[key];
  return {
    key,
    ...shape,
    // Flattened here rather than downstream, so nothing outside this file ever
    // has to hold a phrase, the table and a language at the same time.
    endings: shape.endings?.[phrase.language] ?? null,
    note: phrase.aspectNote || null,
    /* The subjunctive in this sentence beside the plain form it would be as a
       fact — "vinguis → vens" — so the difference is on the screen every time
       and not left to be worked out. Only the subjunctive cards carry it. */
    plain: phrase.indicative || null,
    /* On a pronoun card, what the little word is standing in for — "a
       l'assaig" under "Hi vaig" — so the substitution is on the screen and
       not left to be guessed. Only the Pronoms cards carry it. */
    stands: phrase.standsFor || null,
  };
}

/* Blue for masculine, pink for feminine — the gender cue inside a keyword
   picture.

   Every mnemonic system that teaches gendered nouns bakes a fixed cue into the
   scene: Linkword puts a boxer in every masculine one and perfume in every
   feminine one, Fluent Forever puts the two genders in two different rooms.
   Colour is the popular one and it is the weakest of the three — a colour is
   not an event, so it survives being *read* less well than a boxer does. What
   makes it work here is that the scene gets drawn: `picture` is a sentence and
   the drawing is made from that sentence, so "the knife is blue" is a thing the
   image model can put on the screen and a thing you can see in a thumbnail
   without reading a word.

   What is coloured is the object the word names, not the whole scene. One blue
   knife is a hook; a blue wash over everything competes with the scene it is
   supposed to be marking.

   The gender is read off the card's own article, so no seed content had to
   learn about this and a card typed into the Add tab gets the cue for free.
   `phrase.gender` overrides that, and exists for exactly the cards the article
   cannot answer: in Catalan both articles elide to `l'`, so `l'avió` and
   `l'escala` are the two words in the Paraules decks where a learner genuinely
   cannot recover the gender from what is printed — which is to say, the two
   where the cue is worth most. */
/* `article` is what the learner actually reaches for. "Masculine" is the
   grammar word for it, and useful in the picture cue, but when you are filing a
   word the question in your head is "el or la?" — so that is what the field
   asks, with the colour it paints beside it. Catalan and Spanish share both
   articles; Italian's masculine changes shape with the sound after it, which is
   why `ARTICLE_GENDER` below knows about il/lo/gli and this does not try to. */
export const GENDERS = {
  m: { label: "masculine", colour: "blue", article: "el" },
  f: { label: "feminine", colour: "pink", article: "la" },
};

/* Definite and indefinite articles across the three languages in LANGUAGES.
   Anything not in here — a verb, an adjective, a whole sentence, a bare noun —
   simply has no gender to draw, which is the right answer for most of the app:
   only the Paraules decks are single nouns. */
const ARTICLE_GENDER = new Map([
  ["el", "m"], ["els", "m"], ["los", "m"], ["un", "m"], ["uns", "m"], ["unos", "m"],
  ["la", "f"], ["les", "f"], ["las", "f"], ["una", "f"], ["unes", "f"], ["unas", "f"],
  // Italian, whose masculine article changes shape with the sound after it.
  ["il", "m"], ["lo", "m"], ["i", "m"], ["gli", "m"], ["uno", "m"], ["le", "f"],
]);

const ITALIAN_ONLY = new Set(["il", "lo", "i", "gli", "uno", "le"]);

/** "m", "f", or null for a card that isn't a gendered noun — or is `l'`. */
export function genderOf(phrase) {
  if (phrase?.gender && GENDERS[phrase.gender]) return phrase.gender;
  const text = (phrase?.text ?? "").trim();
  /* Only a noun phrase is read for its article. "El compte, si us plau" also
     starts with "el", and a sentence is not a thing with a gender to paint —
     so anything punctuated like a sentence, or longer than an article and a
     word or two, is left alone rather than guessed at. An explicit `gender`
     above overrides this, which is how a card can opt in regardless. */
  const words = text.split(/\s+/);
  if (words.length > 3 || /[.,;:!?]/.test(text)) return null;
  const first = words[0]?.toLowerCase();
  /* Italian's i, lo, gli, il, uno and le are other words elsewhere — "i
     grega" is the letter Y in Catalan, not a masculine plural. */
  if (ITALIAN_ONLY.has(first) && !phrase?.language?.startsWith("it")) return null;
  return ARTICLE_GENDER.get(first) || null;
}

/* Decks whose names share a prefix before " · " are one family: Castells,
   Castells · Pinya, Castells · Ordres and the rest read as a single thing in
   the lists, and a big family can be folded away. This is a naming convention
   rather than a field on every phrase, so a deck typed into the Add tab joins
   a family just by being called "Castells · Whatever". A deck with no " · " is
   a family of one and never grows a header. */
const SUBDECK = " · ";

export function deckFamily(deck) {
  const at = deck.indexOf(SUBDECK);
  return at === -1 ? deck : deck.slice(0, at);
}

/* The four ways in, and what each one owns.

   The Practice tab used to open on one long list of every deck: the everyday
   phrases, the six past-tense decks and the six Paraules decks all in one
   column, folded but competing. They are three different kinds of practice —
   sentences you say, a shape you name before you say it, and single words with
   a picture — and the list gave you no way to say which you were in the mood
   for. So the tab opens on four tiles instead, and this is the table that says
   which tile a deck belongs behind.

   A family name, not a field on the phrase — same argument as `deckFamily`
   itself: the naming *is* the grouping, so a new grammar unit joins Grammar by
   being called `Passat · Whatever` or by adding its family here, and nothing
   downstream has to learn a new kind of deck. Anything unclaimed is Decks,
   which is what keeps the default right: a deck typed into the Add tab lands
   where the everyday phrases are without being told to.

   Keyed by family across all three languages, because a library is one
   language at a time but this table is not. */
/* The vocabulary family, per language. It is a *deck name prefix* and nothing
   more — the same string that puts `Paraules · A taula` in the Words section —
   so adding a language here is what makes its words findable, and there is no
   second field on a phrase saying "this is a word". */
const VOCAB_FAMILY = {
  "ca-ES": "Paraules",
  "es-ES": "Palabras",
  "it-IT": "Parole",
};

export function vocabFamily(language) {
  return VOCAB_FAMILY[language] ?? VOCAB_FAMILY["ca-ES"];
}

/* Where a word you add yourself is filed, unless you say otherwise — the
   vocabulary twin of MY_PHRASES, and an ordinary deck in exactly the same way.
   The leaf is English beside Catalan deck names for the same reason
   MY_PHRASES is: it is yours, not part of the course. */
export const MY_WORDS_LEAF = "My words";

export function myWordsDeck(language) {
  return `${vocabFamily(language)}${SUBDECK}${MY_WORDS_LEAF}`;
}

/* Where a word you looked up while reading is filed — a tap on a gloss in a
   story, an article, a message or a page of a book, kept from the list the
   page prints afterwards. Under the Vocab family rather than in Llibres or
   Missatges, because a single word is what the keyword pictures are for: the
   card lands where *Invent a picture for me* is one tap away, beside the
   Paraules decks, and drills with them. The phrases kept from the same text
   still go to the text's own deck — a set expression is a phrase, not a word
   to hang a picture on. Asked for as "unknown words from reading go into
   vocab for adding pictures later". */
export const READING_WORDS_LEAF = "From reading";

export function readingWordsDeck(language) {
  return `${vocabFamily(language)}${SUBDECK}${READING_WORDS_LEAF}`;
}

/* About me is a section of one deck. It used to be the top row inside Decks —
   the one row there that opened the interview rather than drilling — and it is
   its own square on the home screen now, so its cards leave Decks with it: a
   deck shown behind two tiles is a card in two places. Claiming the family here
   is what takes it out of the Decks count and the Decks list at once. */
const SECTION_FAMILIES = {
  grammar: ["Passat", "Pasado", "Futur", "Futuro", "Condicional", "Subjuntiu", "Subjuntivo", "Pronoms", "Quant"],
  vocab: Object.values(VOCAB_FAMILY),
  about: [ABOUT_DECK],
};

/** "grammar", "vocab", "about", or "decks" for everything else. */
export function sectionOf(deck) {
  const family = deckFamily(deck ?? "");
  for (const [section, families] of Object.entries(SECTION_FAMILIES)) {
    if (families.includes(family)) return section;
  }
  return "decks";
}

/* Where a phrase asked for in the moment is filed. An ordinary deck name like
   MY_PHRASES — the cards in it drill, star, score and export like any others,
   and it shows in Decks with the rest. */
export const QUICK_DECK = "Quick";

/* Where a phrase kept from a received message is filed, and where the reply
   you sent lands. One deck per language, because these are the language's own
   stock written phrases — a Catalan notice's "us hi esperem a tots i totes" is
   nothing to a Spanish library. An ordinary deck name like QUICK_DECK, for the
   same reason: the phrases people actually send you are as good a deck as the
   ones you asked for, and they only become one if reading them files them. */
const MESSAGES_DECK = { "ca-ES": "Missatges", "es-ES": "Mensajes", "it-IT": "Messaggi" };

export function messagesDeck(language) {
  return MESSAGES_DECK[language] ?? "Messages";
}

/* Where a line kept from a rehearsal chat is filed — the partner's line you
   want to be able to say, or your own line as it should have been. One deck
   per language like Missatges, and an ordinary deck for the same reason. */
const CHATS_DECK = { "ca-ES": "Xerrades", "es-ES": "Charlas", "it-IT": "Chiacchierate" };

export function chatsDeck(language) {
  return CHATS_DECK[language] ?? "Chats";
}

/* Where a word or phrase kept from a page of a book is filed. One deck per
   language like the other two, and an ordinary deck for the same reason: the
   words you keep looking up in your own reading are the vocabulary you are
   actually short of, and they only become a deck if reading files them. */
const BOOKS_DECK = { "ca-ES": "Llibres", "es-ES": "Libros", "it-IT": "Libri" };

export function booksDeck(language) {
  return BOOKS_DECK[language] ?? "Books";
}

/* Where a phrase kept from something you *read here* is filed — an article,
   an episode's blurb, a story the app wrote. It used to land in Missatges,
   which was wrong in the one way a deck name can be: a stock phrase out of a
   Sàpiens piece is not a message anybody sent you, and filing it there makes
   the messages deck a bin for everything read. Reported from the phone as the
   kept things "also being saved in the messages deck". A message still goes
   to Missatges and a book page still goes to Llibres; this is the third.
   Single *words* are not here — they go to the Vocab family, where a picture
   can be hung on them. */
const READING_DECK = { "ca-ES": "Lectures", "es-ES": "Lecturas", "it-IT": "Letture" };

export function readingDeck(language) {
  return READING_DECK[language] ?? "Readings";
}

/** The part after the prefix — what a row says once its family is open. */
export function deckLeaf(deck) {
  const at = deck.indexOf(SUBDECK);
  return at === -1 ? deck : deck.slice(at + SUBDECK.length);
}

// A family of this many decks or more starts folded. The castells decks alone
// are five decks and eighty phrases; left open they bury everything else.
const FOLD_FROM = 3;

// ---------------------------------------------------------------- IndexedDB

let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_MODEL)) db.createObjectStore(STORE_MODEL);
      if (!db.objectStoreNames.contains(STORE_RECORDINGS)) db.createObjectStore(STORE_RECORDINGS);
      if (!db.objectStoreNames.contains(STORE_PICTURES)) db.createObjectStore(STORE_PICTURES);
      if (!db.objectStoreNames.contains(STORE_BOOKS)) db.createObjectStore(STORE_BOOKS);
      if (!db.objectStoreNames.contains(STORE_GLOSSES)) db.createObjectStore(STORE_GLOSSES);
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onclose = () => {
        dbPromise = null;
      };
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };
    request.onerror = () => {
      dbPromise = null;
      reject(request.error);
    };
    request.onblocked = () => {
      dbPromise = null;
      reject(new Error("Database upgrade blocked."));
    };
  });
  return dbPromise;
}

async function idbPut(store, key, value) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, "readwrite");
    tx.objectStore(store).put(value, key);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new DOMException("The write was stopped.", "AbortError"));
  });
}

async function idbGet(store, key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, "readonly");
    const request = tx.objectStore(store).get(key);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

async function idbDelete(store, key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, "readwrite");
    tx.objectStore(store).delete(key);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new DOMException("The write was stopped.", "AbortError"));
  });
}

/* Many keys in one transaction: all go or none do. */
async function idbDeleteMany(store, keys) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, "readwrite");
    for (const key of keys) tx.objectStore(store).delete(key);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new DOMException("The write was stopped.", "AbortError"));
  });
}

async function idbKeys(store) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, "readonly");
    const request = tx.objectStore(store).getAllKeys();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

async function idbClear(store) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, "readwrite");
    tx.objectStore(store).clear();
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new DOMException("The write was stopped.", "AbortError"));
  });
}

export const audioStore = {
  putModel: (key, blob) => idbPut(STORE_MODEL, key, blob),
  getModel: (key) => idbGet(STORE_MODEL, key),
  putRecording: (key, blob) => idbPut(STORE_RECORDINGS, key, blob),
  getRecording: (key) => idbGet(STORE_RECORDINGS, key),
  deleteRecording: (key) => idbDelete(STORE_RECORDINGS, key),
  deleteRecordings: (keys) => idbDeleteMany(STORE_RECORDINGS, keys),
  recordingKeys: () => idbKeys(STORE_RECORDINGS),
  clearModelCache: () => idbClear(STORE_MODEL),
  modelKeys: () => idbKeys(STORE_MODEL),

  /* The drawing of a keyword picture, keyed by phrase id. Kept out of
     export/import for the same reason the recordings are: blobs stay on the
     device, and a restored backup offers to draw them again. */
  putPicture: (key, blob) => idbPut(STORE_PICTURES, key, blob),
  getPicture: (key) => idbGet(STORE_PICTURES, key),
  deletePicture: (key) => idbDelete(STORE_PICTURES, key),
  clearPictures: () => idbClear(STORE_PICTURES),

  async usage() {
    if (!navigator.storage?.estimate) return null;
    const { usage, quota } = await navigator.storage.estimate();
    return { usage, quota };
  },
};

/* The two halves of an imported book that are too big for localStorage: its
   pages, and the gloss of each page that has been read.

   The split matters. The text is the book and belongs to the file it came
   from — lose it and you re-import. The glosses are the part that was paid
   for a page at a time, so they are keyed by content hash and ride in
   export/import, and a re-import of the same file finds them waiting. */
export const bookStore = {
  putPages: (id, pages) => idbPut(STORE_BOOKS, id, pages),
  getPages: (id) => idbGet(STORE_BOOKS, id),
  deletePages: (id) => idbDelete(STORE_BOOKS, id),

  putGloss: (hash, gloss) => idbPut(STORE_GLOSSES, hash, gloss),
  getGloss: (hash) => idbGet(STORE_GLOSSES, hash),
  deleteGloss: (hash) => idbDelete(STORE_GLOSSES, hash),

  /* Every gloss on the device, for the export. Keyed by hash, so a backup
     restored onto a phone that already has some simply overwrites like with
     like. */
  async allGlosses() {
    const out = {};
    for (const hash of await idbKeys(STORE_GLOSSES)) {
      const gloss = await idbGet(STORE_GLOSSES, hash);
      if (gloss) out[hash] = gloss;
    }
    return out;
  },

  async putGlosses(byHash) {
    if (!byHash || typeof byHash !== "object") return;
    for (const [hash, gloss] of Object.entries(byHash)) {
      if (gloss && typeof gloss === "object") await idbPut(STORE_GLOSSES, hash, gloss);
    }
  },
};

// ------------------------------------------------------------------ helpers

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

/* A write that fails (storage full, mostly) used to be a console warning and
   nothing else: the screen showed the change, the phone never kept it, and an
   import said "Imported." over a half-written library (reviews, December
   2026). Now every failure is counted and handed to `storageHealth.onFailure`,
   which the app points at a toast; `importJSON` reads the count to know
   whether to roll back. Still no throw — a save sits inside nearly every tap,
   and a throw there would trade a lost change for a broken screen. */
export const storageHealth = {
  failures: 0,
  lastError: null,
  onFailure: null,
  /* Set once a restore has been rolled back. Memory then holds the backup
     that did not fit while the disk holds the library as it was, and any save
     before the reload would put the one over the other. */
  frozen: false,
};

function writeJSON(key, value) {
  if (storageHealth.frozen) return false;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn("Storage write failed", error);
    storageHealth.failures += 1;
    storageHealth.lastError = error;
    try {
      storageHealth.onFailure?.(key, error);
    } catch {
      // The reporter must never be the thing that breaks the save path.
    }
    return false;
  }
}

/* A backup is checked whole before any of it replaces anything. The outer
   check alone let `{"phrases":[null]}` through, and the null stopped the app
   at its next start (Codex review, #1). Returns the problem, or null. */
/** A restore that was rolled back: what is on disk is the library as it was,
    and the page should reload to read it. */
export class RestoreFailed extends Error {}

/* Every backup says which app wrote it (`app`, the storage prefix) and in
   what shape (`format`). The four family apps keep much the same fields, so
   before this a Mum-o-lingo backup restored into Dad-o-lingo replaced his
   library with hers (Codex's review). A file that names another app is
   refused; one that names none was written before the tag, and Settings says
   it cannot tell where it came from. */
export const BACKUP_APP = "xerra";
/* 2 (v190): older goes arrive folded in `past`. An app that didn't know the
   field would drop them, and the levels with them, so it must refuse the file.
   Format 1 is still read. */
export const BACKUP_FORMAT = 2;
const BACKUP_NAMES = {
  xerra: "fin·o·lingo",
  debolingo: "Deb-o-lingo",
  mumolingo: "Mum-o-lingo",
  dadolingo: "Dad-o-lingo",
};

const isListOfRecords = (list) => Array.isArray(list) && list.every((item) => item && typeof item === "object");

/* A phrase with no deck stopped the app at every start: the deck lists sort
   and split the name. It is a good card with nowhere to live, so it goes to
   My phrases rather than being refused. The lists are read without checking
   all over the app, so a broken one is emptied here. */
function mendPhrase(phrase) {
  if (typeof phrase.deck !== "string" || !phrase.deck.trim()) phrase.deck = MY_PHRASES;
  for (const key of ["notes", "replies"]) {
    if (phrase[key] != null && !isListOfRecords(phrase[key])) phrase[key] = [];
  }
  return phrase;
}

const isRecord = (item) => Boolean(item) && typeof item === "object" && !Array.isArray(item);
/* The older goes, folded (`library.past`), as this app writes them. Anything
   else is refused: read past, it would quietly cost the levels they hold up. */
const isPast = (p) =>
  isRecord(p) &&
  [p.n, p.good, p.streak, p.missRun].every(Number.isFinite) &&
  [p.best, p.first, p.latest, p.last].every((value) => value == null || Number.isFinite(value)) &&
  (p.day == null || typeof p.day === "string");

export function backupProblem(parsed) {
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return "That isn't a backup file.";
  /* A file with neither tag was written before them (legacy). One with
     either must have both, well formed (Codex, #177): a tagged file with no
     format, or a string for one, is not a backup this code wrote. */
  const tagged = parsed.app != null || parsed.format != null;
  if (tagged && parsed.app !== BACKUP_APP) {
    if (typeof parsed.app !== "string" || !parsed.app) return "That backup doesn't say which app it is from.";
    return `That is a backup from ${BACKUP_NAMES[parsed.app] ?? String(parsed.app)}, not fin·o·lingo.`;
  }
  if (tagged && !(Number.isInteger(parsed.format) && parsed.format >= 1)) return "That backup's version is damaged.";
  if (tagged && parsed.format > BACKUP_FORMAT) {
    return "That backup was made by a newer version of the app. Update first (Settings → Version).";
  }
  if (!tagged && Array.isArray(parsed.customPhrases)) return "That looks like a backup from one of the sister apps, not fin·o·lingo.";
  if (!Array.isArray(parsed.phrases)) return "No phrases in that file.";
  const ids = new Set();
  for (const [i, phrase] of parsed.phrases.entries()) {
    const ok =
      phrase &&
      typeof phrase === "object" &&
      typeof phrase.id === "string" &&
      phrase.id &&
      typeof phrase.text === "string" &&
      (phrase.language === undefined || typeof phrase.language === "string");
    /* The fields the app calls string methods on, when present. A numeric
       deck passed and then broke deck sorting (Codex's follow-up). */
    const strings = ["deck", "translation", "focusNote", "picture", "sounds", "situation", "voice", "gender"];
    const wrong = strings.find((key) => phrase?.[key] != null && typeof phrase[key] !== "string");
    if (!ok || wrong) return `Phrase ${i + 1} in that file is damaged${wrong ? ` (its ${wrong})` : ""}.`;
    const list = ["notes", "replies"].find((key) => phrase[key] != null && !isListOfRecords(phrase[key]));
    if (list) return `Phrase ${i + 1} in that file is damaged (its ${list}).`;
    if (ids.has(phrase.id)) return `Two phrases in that file share an id (${phrase.id}).`;
    ids.add(phrase.id);
  }
  if (parsed.attempts !== undefined && !Array.isArray(parsed.attempts)) return "The attempts in that file are damaged.";
  for (const [i, attempt] of (parsed.attempts ?? []).entries()) {
    if (!attempt || typeof attempt !== "object" || typeof attempt.id !== "string" || typeof attempt.phraseID !== "string") {
      return `Attempt ${i + 1} in that file is damaged.`;
    }
    if (attempt.words != null && !isListOfRecords(attempt.words)) return `Attempt ${i + 1} in that file is damaged (its words).`;
  }
  // Every backup in format 2 carries them; an earlier one never does.
  if (parsed.past !== undefined || parsed.format >= 2) {
    if (!isRecord(parsed.past) || !Object.values(parsed.past).every(isPast)) return "The older goes in that file are damaged.";
  }
  return null;
}

/* The one number the app shows and judges by: your weakest word.

   Every aggregate Azure hands back is generous. PronScore is the worst of them
   — for a read phrase in a locale without prosody assessment (which is every
   locale but en-US) it is `0.6·s0 + 0.2·s1 + 0.2·s2` over accuracy, fluency
   and completeness sorted lowest first, and completeness is 100 whenever you
   say all the words while fluency on a five-word phrase is nearly always 95+,
   so two of the three slots are pinned near the top. But AccuracyScore is
   generous too, because it is a mean over the phrase: say four words well and
   mangle the fifth and it barely moves.

   A listener doesn't average you. They hear the word you got wrong. So the
   score is the lowest word in the phrase, and a word Azure marks as omitted
   scores zero — not saying it is the worst way of saying it.

   Word detail has been stored on every scored attempt since the first version,
   so this reads back over the whole history without a migration. The
   aggregates are the fallback for an attempt that somehow has no words. */
export function attemptScore(attempt) {
  // Insertions are not words of the phrase (v179; older attempts kept them).
  const words = (attempt?.words ?? []).filter((word) => word.errorType !== "Insertion");
  const scores = words
    .map((word) => (word.errorType === "Omission" ? 0 : word.score))
    .filter((score) => typeof score === "number");
  if (scores.length) return Math.min(...scores);
  return attempt?.accuracy ?? attempt?.overall ?? null;
}

/** True when Azure ran and heard no speech (NoMatch). Network, socket and
    SDK-load failures are not marked: they are filed as "Not scored", like an
    offline attempt, and count as spoken — otherwise a Review said offline
    with a key would leave all ten due and deal them again. */
export function attemptScoringFailed(attempt) {
  return Boolean(attempt?.scoringFailed) || /^Azure (failed|error)/i.test(attempt?.engine ?? "");
}

export function uid() {
  return (crypto.randomUUID?.() ?? String(Date.now() + Math.random())).toString();
}

/* Decks made by hand, before anything is in them.

   Every other deck in this app is implied by its cards: `decks()` is a pass
   over the phrases, so a deck exists exactly as long as something is filed
   under it and vanishes when the last card leaves. That works right up until
   you want to file the *next* card somewhere new — the deck has to be
   nameable before it has a card in it — so a deck created in Settings or from
   the Add tab is remembered here instead, by language, and joins the list the
   phrases imply.

   Deliberately just names. A deck is not a record with settings and a colour;
   it is the string on the `deck` field of a phrase, and everything downstream
   already knows how to read that. Put a card in a deck created here and it
   would have been in the list anyway; take the last one out again and the
   name survives, which is the whole reason this exists. */
export const customDecks = {
  byLanguage: {},

  load() {
    const stored = readJSON(KEYS.decks, {});
    this.byLanguage = stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
  },

  save() {
    writeJSON(KEYS.decks, this.byLanguage);
  },

  names(language) {
    const names = this.byLanguage[language];
    return Array.isArray(names) ? names : [];
  },

  /** True if the name was new. Matching is case-insensitive: two decks a
      glance apart are a filing mistake waiting to happen. */
  add(name, language) {
    const clean = name.trim();
    if (!clean) return false;
    if (this.names(language).some((deck) => deck.toLowerCase() === clean.toLowerCase())) return false;
    this.byLanguage = { ...this.byLanguage, [language]: [...this.names(language), clean] };
    this.save();
    return true;
  },

  remove(name, language) {
    this.byLanguage = {
      ...this.byLanguage,
      [language]: this.names(language).filter((deck) => deck !== name),
    };
    this.save();
  },

  replace(map) {
    this.byLanguage = map && typeof map === "object" && !Array.isArray(map) ? map : {};
    this.save();
  },
};

// ------------------------------------------------------------------ library

/* A scored attempt counts if it passed; an unscored one on its own. */
const isMiss = (attempt) => attemptScore(attempt) != null && attemptScore(attempt) < RECALL_PASS;
const isGoodAttempt = (attempt) => !attemptScoringFailed(attempt) && !isMiss(attempt);

/** One finished day on the review ladder. */
const climb = ({ streak, missRun }, missed) =>
  missed
    ? { streak: Math.max(0, streak - REVIEW_STEP_BACK), missRun: missRun + 1 }
    : { streak: Math.min(streak + 1, REVIEW_DAYS.length), missRun: 0 };

/** Add one go to a phrase's summary of old ones. Oldest first. */
function foldAttempt(past, attempt) {
  const next = {
    ...(past ?? { n: 0, good: 0, best: null, first: null, latest: null, last: null, streak: 0, missRun: 0, day: null, missed: false }),
  };
  next.n += 1;
  if (isGoodAttempt(attempt)) next.good += 1;
  const score = attemptScore(attempt);
  if (typeof score === "number") {
    next.best = Math.max(next.best ?? 0, score);
    next.first ??= score;
    if (!attemptScoringFailed(attempt)) next.latest = score;
  }
  const at = new Date(attempt.recordedAt);
  if (attemptScoringFailed(attempt) || Number.isNaN(at.getTime())) return next;
  const day = at.toDateString();
  if (next.day !== day) {
    if (next.day) Object.assign(next, climb(next, next.missed));
    next.day = day;
    next.missed = false;
  }
  next.missed ||= isMiss(attempt);
  next.last = at.getTime();
  return next;
}

/** A stored or imported `past`, with anything not shaped like one dropped. */
function cleanPast(data) {
  const past = {};
  for (const [id, p] of Object.entries(data && typeof data === "object" && !Array.isArray(data) ? data : {})) {
    if (!p || typeof p !== "object") continue;
    const number = (value) => (typeof value === "number" && Number.isFinite(value) ? value : null);
    past[id] = {
      n: number(p.n) ?? 0,
      good: number(p.good) ?? 0,
      best: number(p.best),
      first: number(p.first),
      latest: number(p.latest),
      last: number(p.last),
      streak: number(p.streak) ?? 0,
      missRun: number(p.missRun) ?? 0,
      day: typeof p.day === "string" ? p.day : null,
      missed: p.missed === true,
    };
  }
  return past;
}

/* What is on disk under some keys, and putting it back. Every key is cleared
   before any is written: the strings fitted together before, and one at a time
   the first could be refused while a longer second was still there. Returns
   the keys that did not go back. */
const storedStrings = (keys) => Object.fromEntries(keys.map((key) => [key, localStorage.getItem(key)]));

function putBack(stored) {
  for (const key of Object.keys(stored)) localStorage.removeItem(key);
  const lost = [];
  for (const [key, value] of Object.entries(stored)) {
    if (value === null) continue;
    try {
      localStorage.setItem(key, value);
    } catch {
      // Checked below.
    }
    if (localStorage.getItem(key) !== value) lost.push(key);
  }
  if (lost.length) console.warn("Couldn't put back", lost);
  return lost;
}

export const library = {
  phrases: [],
  attempts: [],

  load() {
    /* Anything not shaped like a record is dropped at the door: one null in
       the stored list used to stop the app at start (Codex review, #1). */
    const phrases = readJSON(KEYS.phrases, []);
    const attempts = readJSON(KEYS.attempts, []);
    this.phrases = (Array.isArray(phrases) ? phrases : [])
      .filter((p) => p && typeof p === "object" && typeof p.id === "string" && typeof p.text === "string")
      .map(mendPhrase);
    this.attempts = (Array.isArray(attempts) ? attempts : []).filter(
      (a) => a && typeof a === "object" && typeof a.phraseID === "string"
    );
    for (const a of this.attempts) if (a.words != null && !isListOfRecords(a.words)) a.words = [];
    this.past = cleanPast(readJSON(KEYS.past, {}));
    // First, so a full phone has room again before anything below saves.
    this.prune();
    this.clearPurgedAudio();
    this.loadAside(readJSON(KEYS.reviewAside, {}));
    customDecks.load();
    this.loadFirst(readJSON(KEYS.reviewFirst, []));
    this.loadRetired(readJSON(KEYS.retired, []));
    this.installNewSeedContent();
  },

  // Seed phrases already offered at least once, tracked separately so new
  // starter content can arrive in a later version without resurrecting
  // anything deliberately deleted.
  installNewSeedContent() {
    const seeded = new Set(readJSON(KEYS.seeded, []));
    let replacedPhrase = false;
    for (const phrase of this.phrases) {
      const replacementText = SEED_REPLACEMENTS.get(phrase.text);
      const replacement = replacementText && SEED_PHRASES.find((seed) => seed.text === replacementText);
      if (!replacement || phrase.language !== "ca-ES") continue;
      Object.assign(phrase, {
        ...replacement,
        focusNote: replacement.focusNote || null,
        situation: replacement.situation || null,
        usageNote: replacement.usageNote || null,
        sounds: replacement.sounds || null,
        picture: replacement.picture || null,
        gender: replacement.gender || null,
      });
      replacedPhrase = true;
    }
    /* Withdrawn seed cards go, unless you have practised them. Done before
       `existing` is built so a retired text can be re-offered later if it ever
       comes back into the decks under the same words. */
    const practised = new Set([...this.attempts.map((a) => a.phraseID), ...Object.keys(this.past)]);
    const kept = this.phrases.filter(
      (p) => !SEED_RETIRED.has(p.text) || practised.has(p.id)
    );
    const retired = kept.length !== this.phrases.length;
    this.phrases = kept;

    /* A field that arrived after the card did. `gender` is set on exactly the
       two seed words whose article elides to `l'`, and those cards are already
       on the phone carrying no gender at all — they are not newcomers, so
       nothing else in here would ever reach them, and the cue would be missing
       from the two words it was written for. Matched by text like
       SEED_REPLACEMENTS above, and it only ever fills a blank: a gender you
       chose yourself in the editor is yours. */
    const seedByText = new Map(SEED_PHRASES.map((p) => [p.text, p]));
    let backfilled = false;
    for (const phrase of this.phrases) {
      const seed = seedByText.get(phrase.text);
      if (seed?.gender && !phrase.gender) {
        phrase.gender = seed.gender;
        backfilled = true;
      }
      /* Same again for `indicative`, which arrived after the subjunctive decks
         had already reached the phone. Only ever fills a blank. */
      if (seed?.indicative && !phrase.indicative) {
        phrase.indicative = seed.indicative;
        backfilled = true;
      }
      if (seed?.standsFor && !phrase.standsFor) {
        phrase.standsFor = seed.standsFor;
        backfilled = true;
      }
      /* A corrected focusNote, matched on the wrong one rather than on a
         blank — see SEED_NOTE_FIXES. A note you rewrote yourself is yours. */
      const wasWrong = SEED_NOTE_FIXES.get(phrase.text);
      if (wasWrong && seed?.focusNote && phrase.focusNote === wasWrong) {
        phrase.focusNote = seed.focusNote;
        backfilled = true;
      }
    }

    const existing = new Map(); // text -> the decks holding a card with it
    for (const p of this.phrases) existing.set(p.text, [...(existing.get(p.text) ?? []), p.deck]);
    const isNew = (seed) => {
      if (seeded.has(seedKey(seed))) return false;
      const decks = existing.get(seed.text) ?? [];
      if (seedKey(seed) === seed.text) return !decks.length;
      /* A second copy, on a phone from before copies were told apart: offered
         only beside the one card it has. Two means both are there, wherever
         they were moved to; none means you deleted it. */
      return seeded.has(seed.text) ? decks.length === 1 && decks[0] !== seed.deck : !decks.includes(seed.deck);
    };
    const unmarked = SEED_PHRASES.some((p) => !seeded.has(seedKey(p)));
    const newcomers = SEED_PHRASES.filter(isNew).map((p) => ({
      id: uid(),
      text: p.text,
      translation: p.translation,
      deck: p.deck,
      focusNote: p.focusNote || null,
      situation: p.situation || null,
      usageNote: p.usageNote || null,
      /* Seed content used to be Catalan and only Catalan, so this was the
         string "ca-ES". The Spanish past-tense decks are the first that
         aren't, and the generator writes `language` on a card only when it
         differs — so the default here is still what every Catalan card gets,
         and the library each one lands in is decided by the Swift source. */
      language: p.language || "ca-ES",
      aspect: p.aspect || null,
      aspectNote: p.aspectNote || null,
      indicative: p.indicative || null,
      // What a pronoun stands in for, on the Pronoms cards and null elsewhere.
      standsFor: p.standsFor || null,
      /* The keyword mnemonic, on the Paraules decks and null everywhere else.
         Copied here field by field like the rest — a card built by spreading
         the seed would quietly carry whatever the generator learns next. */
      sounds: p.sounds || null,
      picture: p.picture || null,
      /* Almost always null: the gender is read off the card's own article and
         only the words whose article elides to `l'` need to say it out loud. */
      gender: p.gender || null,
      createdAt: new Date().toISOString(),
    }));

    if (!newcomers.length && !replacedPhrase && !retired && !backfilled && !unmarked) return;
    if (newcomers.length) this.phrases.push(...newcomers);
    /* The cards first, and "already offered" only once they are on disk: the
       other way round, a full phone marked them offered, lost them at the next
       start and never offered them again. */
    if (!this.savePhrases()) return;
    if (newcomers.length) {
      /* Only on a phone that already had seed content: on a first install
         everything is new and Review starts the ordinary way. */
      const queued = seeded.size
        ? newcomers.filter((p) => SEED_REVIEW_FIRST.has(p.text)).map((p) => p.id)
        : [];
      if (queued.length) {
        this.first.push(...queued);
        this.saveFirst();
      }
    }
    if (unmarked) writeJSON(KEYS.seeded, [...new Set([...seeded, ...SEED_PHRASES.map(seedKey)])]);
  },

  savePhrases() {
    return writeJSON(KEYS.phrases, this.phrases);
  },
  saveAttempts() {
    return writeJSON(KEYS.attempts, this.attempts);
  },

  forLanguage(language) {
    return this.phrases.filter((p) => p.language === language);
  },

  drillable(language) {
    return this.forLanguage(language).filter((p) => p.text.trim());
  },

  decks(language) {
    const seen = new Set();
    const order = [];
    for (const phrase of this.drillable(language)) {
      if (!seen.has(phrase.deck)) {
        seen.add(phrase.deck);
        order.push(phrase.deck);
      }
    }
    return order.sort((a, b) => {
      if (a === MY_PHRASES) return -1;
      if (b === MY_PHRASES) return 1;
      return a.localeCompare(b, "ca");
    });
  },

  inDeck(deck, language) {
    return this.drillable(language).filter((p) => p.deck === deck);
  },

  /* Every deck you could file a card in: the ones the phrases imply, plus the
     ones made by hand that have nothing in them yet. This is what the Add tab
     and the editor offer and what Manage decks lists — not `decks()`, which is
     the Practice page's list and is deliberately only decks with something to
     drill. An empty deck row that starts an empty queue is a dead end, so an
     invented deck earns its place on Practice by having a card put in it. */
  deckNames(language) {
    const known = this.decks(language);
    const extra = customDecks.names(language).filter((deck) => !known.includes(deck));
    return [...known, ...extra].sort((a, b) => {
      if (a === MY_PHRASES) return -1;
      if (b === MY_PHRASES) return 1;
      return a.localeCompare(b, "ca");
    });
  },

  /* Delete the deck and everything filed in it — the cards, their attempts and
     the recordings behind those. There is no undo and nothing is moved
     somewhere safe first: this is the destructive half of Manage decks, and
     the two-tap confirm that calls it says so in as many words.

     Seed phrases deleted this way stay deleted. `installNewSeedContent` skips
     anything already in `xerra.seeded`, so the next load doesn't quietly put
     the deck back. Returns what it destroyed, for the message afterwards. */
  async deleteDeck(deck, language) {
    const doomed = this.forLanguage(language).filter((p) => p.deck === deck);
    const ids = new Set(doomed.map((p) => p.id));
    const recordings = this.attempts.filter((a) => ids.has(a.phraseID)).length;
    /* One pass and one write for the whole deck (v183, the reviews): it was
       a full rescan and two full rewrites of the library per card, and a
       failure part way left half a deck. */
    if (!(await this.removeMany(ids))) return { cards: 0, recordings: 0, failed: true };
    customDecks.remove(deck, language);
    return { cards: doomed.length, recordings };
  },

  /* The deck list, gathered into families in the same order. `decks()` sorts
     alphabetically, so a family's members already sit next to each other. */
  deckFamilies(language) {
    const families = [];
    for (const deck of this.decks(language)) {
      const name = deckFamily(deck);
      let family = families.find((f) => f.name === name);
      if (!family) families.push((family = { name, decks: [] }));
      family.decks.push(deck);
    }
    return families;
  },

  inFamily(family, language) {
    return this.drillable(language).filter((p) => deckFamily(p.deck) === family);
  },

  // Favourites are a flag on the phrase, not a deck — a phrase keeps the deck
  // it belongs to and can be starred as well. The flag lives in the phrase
  // record, so it exports, imports and survives a reinstall with everything
  // else.
  favourites(language) {
    return this.forLanguage(language).filter((p) => p.favourite);
  },

  /* Answers kept from a chat, held on the phrase itself for the same reason the
     favourite flag is: they export, import and survive the weekly reinstall
     with everything else, and a note about a phrase is worth nothing anywhere
     but on that phrase. */
  keepNote(phraseID, { question, answer }) {
    const phrase = this.phrases.find((p) => p.id === phraseID);
    if (!phrase || !answer?.trim()) return null;
    const note = { id: uid(), question: question ?? "", answer, keptAt: new Date().toISOString() };
    phrase.notes = [...(phrase.notes ?? []), note];
    this.savePhrases();
    return note;
  },

  forgetNote(phraseID, noteID) {
    const phrase = this.phrases.find((p) => p.id === phraseID);
    if (!phrase?.notes) return;
    phrase.notes = phrase.notes.filter((note) => note.id !== noteID);
    this.savePhrases();
  },

  /* Replies fetched for a card that predates the field. Mutated in place, like
     the note and the star: `update` would replace the object, and the drill is
     holding a reference to it in `state.queue` — the phrase you're practising
     would keep the empty replies it was rendered with. */
  /* Real life's notes, arriving after the phrase. In place, for the reason
     the replies are: the drill may already be holding this card (Practise it
     is tappable before the notes come). A field is filled only if it is
     blank or still holds what the app put there as a stand-in (`stand-ins`,
     e.g. the place as the situation) — a note you typed in the editor while
     they were being written is yours. */
  fillNotes(phraseID, notes, standIns = {}) {
    const phrase = this.phrases.find((p) => p.id === phraseID);
    if (!phrase) return null;
    for (const field of ["situation", "usageNote", "focusNote"]) {
      const mine = !phrase[field] || phrase[field] === standIns[field];
      if (notes?.[field]?.trim() && mine) phrase[field] = notes[field].trim();
    }
    this.savePhrases();
    return phrase;
  },

  setReplies(phraseID, replies) {
    const phrase = this.phrases.find((p) => p.id === phraseID);
    if (!phrase) return [];
    phrase.replies = replies;
    this.savePhrases();
    return replies;
  },

  /* A re-imagined keyword scene. Mutated in place for the same reason the note,
     the star and the replies are: `update` replaces the object and the drill is
     holding a reference to it in `state.queue`, so the card you re-imagined
     would carry on showing the scene it was rendered with.

     It writes both halves together because they are one mnemonic — a new scene
     hung off the old sound bridge is a riddle whose answer has moved. A blank
     `sounds` is allowed and clears it; a blank `picture` is refused, since that
     would leave the card with a bridge and nothing on the end of it. */
  setPicture(phraseID, { sounds, picture }) {
    const phrase = this.phrases.find((p) => p.id === phraseID);
    if (!phrase || !picture?.trim()) return null;
    phrase.sounds = sounds?.trim() || null;
    phrase.picture = picture.trim();
    this.savePhrases();
    return phrase;
  },

  /* Refile a card. Mutated in place for the same reason the note, the star and
     the replies are: `update` replaces the object and the drill is holding a
     reference to it in `state.queue`, so the card you moved would carry on
     saying it lived in the old deck until the queue was rebuilt. */
  moveToDeck(phraseID, deck) {
    const phrase = this.phrases.find((p) => p.id === phraseID);
    if (!phrase || !deck || phrase.deck === deck) return false;
    phrase.deck = deck;
    this.savePhrases();
    return true;
  },

  toggleFavourite(phraseID) {
    const phrase = this.phrases.find((p) => p.id === phraseID);
    if (!phrase) return false;
    phrase.favourite = !phrase.favourite;
    this.savePhrases();
    return phrase.favourite;
  },

  // New phrases belong to whichever language is currently selected. Hardcoding
  // Catalan here once meant a phrase added in Spanish mode was saved but never
  // shown again, because the list filters by language.
  add(phrase) {
    const saved = {
      id: uid(),
      language: settings.language,
      createdAt: new Date().toISOString(),
      ...phrase,
    };
    this.phrases.push(saved);
    this.savePhrases();
    // Returned so a caller can go straight to the card it just made — the Add
    // tab's "Save and practise now" needs the id to enter the deck at it.
    return saved;
  },

  update(phrase) {
    const index = this.phrases.findIndex((p) => p.id === phrase.id);
    if (index === -1) return;
    this.phrases[index] = phrase;
    this.savePhrases();
  },

  /* The list is saved first and the blobs cleared after, best effort (v181):
     the other way round, a database error stopped the delete with the card
     still listed, and a full phone left history pointing at audio already
     gone. An orphan blob costs a little space; a dangling entry a broken row. */
  async remove(phraseID) {
    return this.removeMany(new Set([phraseID]));
  },

  /* Cards, their attempts, and the audio and drawings behind them. The list
     is written first and the blobs cleared only once it is known to be on
     disk; if the phone refused it, nothing changes, in memory either, and the
     failure is toasted by writeJSON (Codex's follow-up). Returns whether it
     happened. */
  async removeMany(ids) {
    const before = { phrases: this.phrases, attempts: this.attempts, past: this.past };
    /* What is on disk, exactly — not what is in memory. They can differ: a
       card whose own save was refused is in memory only, and rewriting the
       larger in-memory list could be refused again, leaving the shortened
       list on disk (Codex, #176). The stored strings fitted before, so they
       fit again once the shortened one is gone. */
    const stored = storedStrings([KEYS.phrases, KEYS.attempts, KEYS.past]);
    const doomed = this.attempts.filter((a) => ids.has(a.phraseID));
    this.attempts = this.attempts.filter((a) => !ids.has(a.phraseID));
    this.phrases = this.phrases.filter((p) => !ids.has(p.id));
    this.past = Object.fromEntries(Object.entries(this.past).filter(([id]) => !ids.has(id)));
    if (!(this.savePhrases() && this.saveAttempts() && this.savePast())) {
      Object.assign(this, before);
      putBack(stored);
      return false;
    }
    let retired = false;
    for (const id of ids) retired = this.retired.delete(id) || retired;
    if (retired) this.saveRetired();
    if (this.first.some((id) => ids.has(id))) {
      this.first = this.first.filter((id) => !ids.has(id));
      this.saveFirst();
    }
    for (const attempt of doomed) await audioStore.deleteRecording(attempt.id).catch(() => null);
    // The drawing of its keyword picture goes with it, like the recordings do.
    for (const id of ids) await audioStore.deletePicture(id).catch(() => null);
    return true;
  },

  /* The goes that have been let go, one short record per phrase:
       n        how many
       good     how many counted towards level two
       best     the best score among them; first and latest, the end ones
       last     when the latest was made
       streak, missRun   the review ladder as far as the last finished day
       day, missed       the day it stops in, which a kept go may share
     Nothing else in the app reads an old go, so with this a phrase's level,
     its place in Review and its best score are what they were. */
  past: {},

  savePast() {
    return writeJSON(KEYS.past, this.past);
  },

  /* Every go used to be kept for good, words, sounds and recording, at about
     1 KB each in a store of about 5 MB: a few thousand goes in, the phone was
     full and nothing saved (v190). Now the newest ATTEMPTS_KEEP of each phrase
     are kept. Everything said today stays until tomorrow as well: a score may
     still be on its way, and the day's count and a lesson's result are read
     off today's goes. The sound-by-sound detail is only ever shown on the go
     just made, so it goes after its day.

     The shorter list is written before the summary, because on a full phone
     nothing fits until it has been. If either is refused, both go back.
     Returns whether it saved the attempts. The recordings are only listed here:
     whoever calls this starts `clearPurgedAudio` once the change is certain,
     which a restore is not until all of it has fitted. */
  prune(phraseIDs = null) {
    const today = localDay();
    const time = (a) => new Date(a.recordedAt).getTime() || 0;
    const fromToday = (a) => time(a) > 0 && localDay(new Date(time(a))) >= today;
    const byPhrase = new Map();
    for (const a of this.attempts) {
      if (phraseIDs && !phraseIDs.includes(a.phraseID)) continue;
      if (!byPhrase.has(a.phraseID)) byPhrase.set(a.phraseID, []);
      byPhrase.get(a.phraseID).push(a);
    }
    const past = { ...this.past };
    const gone = new Set();
    for (const [id, list] of byPhrase) {
      const old = list
        .sort((a, b) => time(b) - time(a))
        .filter((a, i) => i >= ATTEMPTS_KEEP && !fromToday(a))
        .reverse();
      if (!old.length) continue;
      past[id] = old.reduce(foldAttempt, past[id] ?? null);
      for (const a of old) gone.add(a);
    }
    let slimmed = false;
    const attempts = this.attempts
      .filter((a) => !gone.has(a))
      .map((a) => {
        if (fromToday(a) || !a.words?.some((word) => word.phonemes)) return a;
        slimmed = true;
        // A copy: the drill may still be showing this one.
        return { ...a, words: a.words.map(({ phonemes, ...word }) => word) };
      });
    if (!gone.size && !slimmed) return false;

    const before = { attempts: this.attempts, past: this.past };
    const stored = storedStrings([KEYS.attempts, KEYS.past]);
    this.attempts = attempts;
    this.past = past;
    if (!(this.saveAttempts() && (!gone.size || this.savePast()))) {
      Object.assign(this, before);
      putBack(stored);
      return false;
    }
    const audio = [...gone].map((a) => a.id).filter(Boolean);
    if (audio.length) writeJSON(KEYS.purgedAudio, [...readJSON(KEYS.purgedAudio, []), ...audio]);
    return true;
  },

  /* The recordings behind them. Listed on disk until they are gone, so one
     the app was closed on is finished at the next start. A go that is in the
     list again, from a backup, keeps its audio. */
  async clearPurgedAudio() {
    if (this.clearingAudio) return; // It reads the list again when it is done.
    this.clearingAudio = true;
    try {
      for (;;) {
        const listed = readJSON(KEYS.purgedAudio, []);
        if (!Array.isArray(listed) || !listed.length) return;
        const here = new Set(this.attempts.map((a) => a.id));
        await audioStore.deleteRecordings(listed.filter((id) => !here.has(id)));
        const done = new Set(listed);
        if (!writeJSON(KEYS.purgedAudio, readJSON(KEYS.purgedAudio, []).filter((id) => !done.has(id)))) return;
      }
    } catch {
      // Still listed; next time.
    } finally {
      this.clearingAudio = false;
    }
  },

  /* Recordings no go points at: one made when the phone was too full to save
     its go, or one whose go was missing from a restored backup. Nothing can
     show or play them, and `clearPurgedAudio` only knows the goes it let go.
     Looked for once, at start (v191).

     Its go may still come back, from a backup or from another tab, and
     deleting is for good. So a leftover is only noted, with the date, and
     deleted at a start LEFTOVER_DAYS later if it has had no go since. A
     history that is missing or can't be read says nothing about what is a
     leftover, so then nothing is noted or deleted.

     A voice note's audio lives here too, under `msg:`. It isn't a go, and
     `keepNoteAudio` looks after it. */
  async sweepRecordings() {
    try {
      const keys = await audioStore.recordingKeys();
      const stored = readJSON(KEYS.attempts, null);
      if (storageHealth.frozen || !Array.isArray(stored)) return;
      const known = new Set([...stored, ...this.attempts].map((a) => a?.id));
      const before = readJSON(KEYS.leftoverAudio, null) ?? {};
      const now = Date.now();
      const noted = {};
      const gone = [];
      for (const key of keys) {
        if (known.has(key) || String(key).startsWith("msg:")) continue;
        // Not a date, or one still to come (the clock was changed): start again.
        const since = Number.isFinite(before[key]) && before[key] <= now ? before[key] : now;
        if (now - since >= LEFTOVER_DAYS * 86400e3) gone.push(key);
        else noted[key] = since;
      }
      if (gone.length) await audioStore.deleteRecordings(gone);
      // Not `writeJSON`: a refusal here is nothing to tell anyone about.
      if (Object.keys(noted).length) localStorage.setItem(KEYS.leftoverAudio, JSON.stringify(noted));
      else localStorage.removeItem(KEYS.leftoverAudio);
    } catch {
      // Next time.
    }
  },

  attemptsFor(phraseID) {
    return this.attempts
      .filter((a) => a.phraseID === phraseID)
      .sort((a, b) => new Date(b.recordedAt) - new Date(a.recordedAt));
  },

  bestScore(phraseID) {
    const scores = this.attemptsFor(phraseID)
      .map(attemptScore)
      .concat(this.past[phraseID]?.best)
      .filter((s) => typeof s === "number");
    return scores.length ? Math.max(...scores) : null;
  },

  /* Attempts that counted. A scored attempt counts if it passed; an unscored
     one counts on its own, because with no Azure key there is no score to
     judge it by and a phrase would otherwise never leave level one. */
  goodAttempts(phraseID) {
    return (this.past[phraseID]?.good ?? 0) + this.attemptsFor(phraseID).filter(isGoodAttempt).length;
  },

  /** True once the phrase should be drilled from memory instead of read. */
  recallReady(phraseID) {
    return this.goodAttempts(phraseID) >= RECALL_AFTER;
  },

  /** Good goes still owed before the phrase turns into a memory question. */
  toRecall(phraseID) {
    return Math.max(0, RECALL_AFTER - this.goodAttempts(phraseID));
  },

  /* Spaced repetition, read off the attempts rather than stored.

     The history is read a day at a time, oldest first, and climbs a ladder:
     every day the phrase was said well is a rung up (one day, two, four,
     eight, up to about two months), and a day with a miss in it is two rungs
     down — sixteen days back to four, not back to one. Days rather than goes,
     because four good goes in one sitting are one act of remembering, and
     three bad goes in one sitting are one bad day.

     A miss used to reset the card to tomorrow, and with the score being the
     weakest word, one stubborn sound failed the whole card every time: a
     handful of those came back every day and filled the session, which is
     most of why Review felt like the same cards over and over. So a card
     that has missed on three days running is rested — a week out rather
     than tomorrow — because by then daily repetition is not what fixes it.
     A good day ends the run.

     A phrase never attempted has no review — it is new, and the path is
     where new cards are met. Nothing here ever demotes: level two is
     `recallReady` and stays whatever this says. A typed go in quiet mode is
     not an attempt and so does not count, on the argument that credit in
     this app means having said it. */
  reviewOf(phraseID) {
    const attempts = [...this.attemptsFor(phraseID)]
      .filter((a) => !attemptScoringFailed(a))
      .sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime());
    const past = this.past[phraseID];
    if (!attempts.length && !past?.last) return null;
    /* One verdict per day: a day with any miss in it is a miss day. The goes
       already let go come first, their last day still open. */
    const daysMissed = new Map(past?.day ? [[past.day, past.missed]] : []);
    for (const attempt of attempts) {
      const day = new Date(attempt.recordedAt).toDateString();
      daysMissed.set(day, (daysMissed.get(day) ?? false) || isMiss(attempt));
    }
    // The rung reached, 0 to REVIEW_DAYS.length, and miss days running.
    let ladder = { streak: past?.streak ?? 0, missRun: past?.missRun ?? 0 };
    for (const missed of daysMissed.values()) ladder = climb(ladder, missed);
    const { streak, missRun } = ladder;
    const resting = missRun >= REVIEW_REST_AFTER;
    const last = attempts.length ? new Date(attempts[attempts.length - 1].recordedAt).getTime() : past.last;
    const interval = resting ? REVIEW_REST_DAYS : REVIEW_DAYS[Math.max(streak, 1) - 1];
    /* Due at the start of a day, not to the minute: a card said at 06:40 is
       due from midnight, so a session at 06:30 the next morning finds it.
       setDate rather than adding milliseconds, so a clock change cannot
       shift it by an hour. */
    const due = new Date(last);
    due.setHours(0, 0, 0, 0);
    due.setDate(due.getDate() + interval);
    return { last, streak, interval, resting, dueAt: due.getTime() };
  },

  /** Every drillable phrase whose review has come round, most overdue first. */
  due(language, now = Date.now()) {
    const today = localDay(new Date(now));
    return this.drillable(language)
      .filter((phrase) => !this.isRetired(phrase.id) && !this.isAside(phrase.id, today))
      .map((phrase) => ({ phrase, review: this.reviewOf(phrase.id) }))
      .filter(({ review }) => review && review.dueAt <= now)
      .sort((a, b) => a.review.dueAt - b.review.dueAt || a.review.last - b.review.last)
      .map(({ phrase }) => phrase);
  },

  /* Phrases whose latest scored attempt is below GOOD (85), or currently
     resting after repeated misses. Drops out as soon as nailed >= GOOD.
     Resting cards come last, not first: the rest-a-week rule is there to
     give them a break, so the deck leads with the weak ones still in play. */
  weakSpots(language) {
    const byPhrase = new Map();
    for (const attempt of this.attempts) {
      if (attemptScoringFailed(attempt)) continue;
      let list = byPhrase.get(attempt.phraseID);
      if (!list) {
        list = [];
        byPhrase.set(attempt.phraseID, list);
      }
      list.push(attempt);
    }
    const items = [];
    for (const phrase of this.drillable(language)) {
      const attempts = (byPhrase.get(phrase.id) ?? []).sort(
        (a, b) => new Date(b.recordedAt) - new Date(a.recordedAt)
      );
      const latestScored = attempts.find((a) => typeof attemptScore(a) === "number");
      const score = latestScored ? attemptScore(latestScored) : this.past[phrase.id]?.latest ?? null;
      const resting = Boolean(this.reviewOf(phrase.id)?.resting);
      if (resting || (score != null && score < WEAK_THRESHOLD)) {
        items.push({ phrase, score, resting });
      }
    }
    return items
      .sort((a, b) => Number(a.resting) - Number(b.resting) || (a.score ?? 0) - (b.score ?? 0))
      .map(({ phrase }) => phrase);
  },

  /* What a Review session drills: the most overdue cards, topped up to
     `cap` when fewer than that are due — first with cards already met that
     are not due yet (soonest first, none said today), then with cards never
     tried, at random. Reported as *"I'm sooooo bored of these 10 phrases!!
     Can we start afresh with ten different phrases"*: a session of only
     what is due was, for weeks, the same handful. Cards put aside are left
     out of all three. The caller shuffles. */
  reviewSession(language, cap, now = Date.now()) {
    const today = localDay(new Date(now));
    const queued = this.firstCards(language, today).slice(0, cap);
    const queuedIds = new Set(queued.map((p) => p.id));
    const due = this.due(language, now).filter((p) => !queuedIds.has(p.id));
    const session = [...queued, ...due].slice(0, cap);
    if (session.length >= cap) return session;
    const midnight = new Date(now);
    midnight.setHours(0, 0, 0, 0);
    const taken = new Set(session.map((p) => p.id));
    const open = this.drillable(language).filter(
      (p) => !taken.has(p.id) && !this.isRetired(p.id) && !this.isAside(p.id, today)
    );
    const met = open
      .map((phrase) => ({ phrase, review: this.reviewOf(phrase.id) }))
      .filter(({ review }) => review && review.last < midnight.getTime())
      .sort((a, b) => a.review.dueAt - b.review.dueAt)
      .map(({ phrase }) => phrase);
    // Only silent goes is still never said: they never make it due, so it stays new.
    const fresh = open.filter((p) => this.attemptsFor(p.id).every(attemptScoringFailed) && !this.past[p.id]);
    for (let i = fresh.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [fresh[i], fresh[j]] = [fresh[j], fresh[i]];
    }
    return [...session, ...met, ...fresh].slice(0, cap);
  },

  /* Put aside: phrase id -> the local day it may come back to Review
     (YYYY-MM-DD). A card shown in a Review session is put aside when it is
     shown and taken back out when it is said, so the only cards left aside
     are the ones looked at and not spoken — typed in quiet mode, or passed
     with Next. Before this, those were never filed, stayed due, and the
     next session was the same ten again. Stored, because it is a thing
     you did rather than something read off the attempts; in export/import. */
  /* Retired from Review: phrase ids marked mastered so they no longer fill
     daily Review sessions while staying drillable in their own decks. Stored
     apart from phrase objects (matching `aside` and `first`). */
  retired: new Set(),

  loadRetired(data) {
    this.retired = new Set(Array.isArray(data) ? data.filter((id) => typeof id === "string") : []);
    this.saveRetired();
  },

  saveRetired() {
    writeJSON(KEYS.retired, [...this.retired]);
  },

  isRetired(phraseID) {
    return this.retired.has(phraseID);
  },

  toggleRetired(phraseID) {
    if (this.retired.has(phraseID)) this.retired.delete(phraseID);
    else this.retired.add(phraseID);
    this.saveRetired();
    return this.retired.has(phraseID);
  },

  aside: {},

  loadAside(data) {
    const today = localDay();
    this.aside = {};
    for (const [id, day] of Object.entries(data && typeof data === "object" ? data : {})) {
      if (typeof day === "string" && day > today) this.aside[id] = day;
    }
    this.saveAside();
  },

  saveAside() {
    writeJSON(KEYS.reviewAside, this.aside);
  },

  isAside(phraseID, today = localDay()) {
    const day = this.aside[phraseID];
    return Boolean(day && day > today);
  },

  setAside(phraseIDs, days = REVIEW_ASIDE_DAYS) {
    const until = dayPlus(localDay(), days);
    for (const id of phraseIDs) this.aside[id] = until;
    this.saveAside();
  },

  /** Has this card been said in Review today? One that has is not put aside
      when Back shows it again: its own result already says when it is due. A
      go Azure heard nothing in decides nothing, so passing it still counts. */
  triedInReviewToday(phraseID, now = Date.now()) {
    const today = localDay(new Date(now));
    return this.attempts.some(
      (a) => a.phraseID === phraseID && a.review && !attemptScoringFailed(a) && localDay(new Date(a.recordedAt)) === today
    );
  },

  /* The cards done in Review today: said in a Review session (the attempt
     carries `review: true`), or shown there and passed — which is what a
     card put aside today is. "Done" is these reaching REVIEW_CAP, so the
     strip can say the day's review is finished rather than offering another
     ten from a backlog of eighty, which was the report: *"I do my 10 for the
     day and it simply tells me I have 10 more and 80 waiting."* Read off what
     is already stored; nothing new to keep or export. */
  reviewedToday(language, now = Date.now()) {
    const today = localDay(new Date(now));
    const asideToday = dayPlus(today, REVIEW_ASIDE_DAYS);
    const ids = new Set(this.drillable(language).map((p) => p.id));
    const done = new Set();
    for (const a of this.attempts) {
      // A go Azure heard nothing in was not said, so it is not one of the ten.
      if (a.review && !attemptScoringFailed(a) && ids.has(a.phraseID) && localDay(new Date(a.recordedAt)) === today) done.add(a.phraseID);
    }
    for (const [id, day] of Object.entries(this.aside)) {
      if (day === asideToday && ids.has(id)) done.add(id);
    }
    return done.size;
  },

  /* Queued first: phrase ids that open the next Review session ahead of
     anything due (see SEED_REVIEW_FIRST). A card leaves the queue when it is
     said; one shown and not said is put aside like any Review card, and
     comes back at the front when the three days are up. Stored, and in
     export/import, like `aside`. */
  first: [],

  loadFirst(data) {
    this.first = Array.isArray(data) ? data.filter((id) => typeof id === "string") : [];
    this.saveFirst();
  },

  saveFirst() {
    writeJSON(KEYS.reviewFirst, this.first);
  },

  /** The queued-first cards Review can take today, in the order queued. */
  firstCards(language, today = localDay()) {
    const byId = new Map(this.drillable(language).map((p) => [p.id, p]));
    return this.first
      .map((id) => byId.get(id))
      .filter((p) => p && !this.isRetired(p.id) && !this.isAside(p.id, today));
  },

  recordAttempt(attempt) {
    if (this.aside[attempt.phraseID]) {
      delete this.aside[attempt.phraseID];
      this.saveAside();
    }
    if (this.first.includes(attempt.phraseID)) {
      this.leftFirst.set(attempt.phraseID, { at: this.first.indexOf(attempt.phraseID), since: attempt.recordedAt });
      this.first = this.first.filter((id) => id !== attempt.phraseID);
      this.saveFirst();
    }
    this.attempts.push(attempt);
    if (this.prune([attempt.phraseID])) this.clearPurgedAudio();
    else this.saveAttempts();
  },

  updateAttempt(attempt) {
    const index = this.attempts.findIndex((a) => a.id === attempt.id);
    if (index === -1) return;
    this.attempts[index] = attempt;
    this.saveAttempts();
    if (attemptScoringFailed(attempt)) this.backToFirst(attempt);
  },

  /* A queued-first card leaves the queue when it is said, which is before
     Azure has answered. If Azure then heard nothing, it goes back where it
     was — unless another go since was heard, or may yet be: that one, if it
     turns out silent too, puts it back itself. */
  leftFirst: new Map(),

  backToFirst(attempt) {
    const left = this.leftFirst.get(attempt.phraseID);
    if (!left || this.first.includes(attempt.phraseID)) return;
    const saidSince = this.attempts.some(
      (a) =>
        a.phraseID === attempt.phraseID &&
        !attemptScoringFailed(a) &&
        new Date(a.recordedAt) >= new Date(left.since)
    );
    if (saidSince) return;
    this.first.splice(left.at, 0, attempt.phraseID);
    this.saveFirst();
  },

  async removeAttempt(attemptID) {
    // The list first, the audio after — see `remove`.
    this.attempts = this.attempts.filter((a) => a.id !== attemptID);
    if (!this.saveAttempts()) return;
    await audioStore.deleteRecording(attemptID).catch(() => null);
  },

  /* The About me interview rides along with the phrases. It is not a phrase and
     not an attempt, but it is the thing those cards were made out of — restore
     a backup without it and the assistant starts the conversation over, asking
     for a life story it has already been told. The hand-made deck names ride
     along for the same reason: an empty deck is only a name, so a backup that
     dropped it would restore the cards and lose the filing. */
  /* Async since the books arrived: their glosses are in IndexedDB, being far
     too big for localStorage, and they are the one thing in a book that cost
     money to make — so a backup that dropped them would restore your place in
     a novel and then charge you again for every page you had already read.
     The book's *text* stays out, like the recordings and the drawings: it is
     re-derivable from the EPUB, which you still have. */
  async exportJSON() {
    return JSON.stringify(
      {
        // Which app wrote it, so a sister app's file is refused (Codex's review).
        app: BACKUP_APP,
        format: BACKUP_FORMAT,
        exportedAt: new Date().toISOString(),
        phrases: this.phrases,
        attempts: this.attempts,
        past: this.past,
        seeded: readJSON(KEYS.seeded, []),
        aboutMe: aboutMe.turns,
        decks: customDecks.byLanguage,
        progress: progress.lessons,
        messages: messages.items,
        chats: chats.items,
        books: books.items,
        bookGlosses: await bookStore.allGlosses(),
        stories: stories.results,
        streak: streak.data,
        match: matchTally.data,
        sentences: sentenceTally.data,
        reviewAside: this.aside,
        reviewFirst: this.first,
        reviewRetired: [...this.retired],
        sayAs: settings.sayAs,
      },
      null,
      2
    );
  },

  /** Read a backup without touching anything: the parsed file, or a thrown
      reason. Settings shows its counts before `importJSON` commits it. */
  parseBackup(text) {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error("That file isn't JSON.");
    }
    const problem = backupProblem(parsed);
    if (problem) throw new Error(problem);
    return parsed;
  },

  /* All or nothing (v181). Every `xerra.*` key is copied first; if any write
     fails part way — a full phone, mostly — the copy goes back and the error
     is thrown, and Settings reloads so memory matches what is on disk. Before,
     a failure part way left the phrases replaced and everything after them
     not (Codex review, #2). The glosses go first: they are added, never
     replaced, so a failure after them costs nothing. */
  async importJSON(text) {
    const parsed = typeof text === "string" ? this.parseBackup(text) : text;
    const snapshot = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith("xerra.")) snapshot[key] = localStorage.getItem(key);
    }
    await bookStore.putGlosses(parsed.bookGlosses);
    /* A file from before v190 has every pasted page's reading in the page. The
       older ones move over now, not at the next start: they may not fit here. */
    const pages = await packedPages(parsed.messages);
    const failuresBefore = storageHealth.failures;
    try {
      this.applyBackup({ ...parsed, messages: pages });
    } catch (error) {
      storageHealth.failures += 1;
      storageHealth.lastError = error;
    }
    if (storageHealth.failures === failuresBefore) {
      this.clearPurgedAudio();
      return;
    }
    storageHealth.frozen = true;
    /* Every `xerra.*` key goes, not only the ones the copy holds (Codex's
       follow-up): a key the import created — attempts, on a phone with none
       yet — kept its megabytes and left no room to put the phrases back.
       With all of them gone the copy fits, since it fitted before; and it is
       read back, so "nothing was changed" is only said when it is true. */
    const current = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith("xerra.")) current.push(key);
    }
    for (const key of current) localStorage.removeItem(key);
    const lost = putBack(snapshot);
    if (lost.length) {
      throw new RestoreFailed(
        `The phone ran out of room part way, and ${lost.map((k) => k.replace("xerra.", "")).join(", ")} could not be put back.`
      );
    }
    throw new RestoreFailed("The phone ran out of room part way, so nothing was changed.");
  },

  applyBackup(parsed) {
    /* The old history goes before anything is written: on a full phone nothing
       fits beside it. `importJSON` has the copy that puts it back. */
    localStorage.removeItem(KEYS.attempts);
    const ids = new Set(parsed.phrases.map((phrase) => phrase.id));
    const mine = new Set(this.phrases.map((phrase) => phrase.text));
    this.phrases = parsed.phrases.map(mendPhrase);
    // An attempt whose phrase is not in the file has nothing to hang off.
    this.attempts = (parsed.attempts ?? []).filter((attempt) => ids.has(attempt.phraseID));
    // Absent in a backup taken before older goes were folded up: they are all there.
    this.past = Object.fromEntries(Object.entries(cleanPast(parsed.past)).filter(([id]) => ids.has(id)));
    this.savePhrases();
    // A long history is shortened before it is written: it must fit too.
    this.savePast();
    if (!this.prune()) this.saveAttempts();
    // Absent in a file exported before the interview existed, which is not an
    // error — those backups simply have no conversation to restore. Same for
    // the hand-made deck names: an older backup's decks are all implied by its
    // phrases, so there is nothing extra to put back.
    aboutMe.replace(Array.isArray(parsed.aboutMe) ? parsed.aboutMe : []);
    customDecks.replace(parsed.decks);
    progress.replace(parsed.progress);
    messages.replace(parsed.messages);
    chats.replace(parsed.chats);
    /* Absent in a backup taken before books existed, which is not an error.
       The glosses go back under their hashes, so re-importing the EPUB after
       an eviction finds them and calls the Worker for nothing. */
    books.replace(parsed.books);
    // Absent in a backup taken before the stories existed; not an error.
    stories.replace(parsed.stories);
    // Absent in a backup taken before the streak existed; not an error.
    streak.replace(parsed.streak);
    // Absent in a backup taken before Match existed; not an error.
    matchTally.replace(parsed.match);
    // Absent in a backup taken before Build had a square; not an error.
    sentenceTally.replace(parsed.sentences);
    // Absent in a backup taken before cards could be put aside; not an error.
    this.loadAside(parsed.reviewAside);
    // Absent in a backup taken before cards could be queued first.
    this.loadFirst(parsed.reviewFirst);
    // Absent in a backup taken before cards could be retired from Review.
    this.loadRetired(parsed.reviewRetired);
    // Absent in a backup taken before Say it as; then the list is left as is.
    if (parsed.sayAs && typeof parsed.sayAs === "object") {
      settings.sayAs = cleanSayAs(parsed.sayAs);
      settings.save();
    }
    /* The decks that came with the app after the backup was made. The phone
       has them down as already offered, so a restore used to take them away
       for good (v190). The backup's own list says what it had been offered. A
       backup from before it carried the list is judged by its date: a card on
       the phone now, whose deck came after the backup was made, is newer. Any
       other card not in the file was deleted, and stays so, on a new phone as
       on the old one. */
    const made = new Date(parsed.exportedAt ?? NaN).getTime();
    const offered = Array.isArray(parsed.seeded)
      ? parsed.seeded.filter((text) => typeof text === "string")
      : SEED_PHRASES.filter((seed) => !(mine.has(seed.text) && arrivedAfter(seed, made))).map((seed) => seed.text);
    writeJSON(KEYS.seeded, [...new Set([...offered, ...this.phrases.map((phrase) => phrase.text)])]);
    this.installNewSeedContent();
  },
};

/* How long the card assistant's calls actually take.

   Written for one question — "is it slow, and slow where?" — because until
   this existed the only evidence was how long the button felt like it spun
   for, and that can't tell a slow model from a slow connection from a silent
   fallback after the first model timed out.

   Kept small and deliberately *not* in export/import: it is diagnostics about
   this device's last few calls, not anything you would be sad to lose. Rolling,
   so it can't grow without bound in a storage the browser may evict under
   pressure anyway. */
const AI_LOG_KEEP = 30;

export const aiLog = {
  entries: [],

  load() {
    const stored = readJSON(KEYS.aiLog, null);
    this.entries = Array.isArray(stored) ? stored.slice(-AI_LOG_KEEP) : [];
  },

  record(entry) {
    this.entries.push({ ...entry, at: new Date().toISOString() });
    if (this.entries.length > AI_LOG_KEEP) this.entries = this.entries.slice(-AI_LOG_KEEP);
    writeJSON(KEYS.aiLog, this.entries);
  },

  clear() {
    this.entries = [];
    writeJSON(KEYS.aiLog, this.entries);
  },

  /* One row per endpoint: how many calls, and the median round trip and Worker
     time. Median rather than mean because one 25-second timeout in a run of
     eight would drag an average somewhere no single call ever was. */
  summary() {
    const byPath = new Map();
    for (const entry of this.entries) {
      if (!byPath.has(entry.path)) byPath.set(entry.path, []);
      byPath.get(entry.path).push(entry);
    }
    return [...byPath]
      .map(([path, calls]) => ({
        path,
        calls: calls.length,
        failed: calls.filter((call) => !call.ok).length,
        fellBack: calls.filter((call) => call.fellBack).length,
        ms: median(calls.map((call) => call.ms)),
        workerMs: median(calls.map((call) => call.workerMs).filter((value) => typeof value === "number")),
        model: calls.filter((call) => call.model).slice(-1)[0]?.model ?? null,
      }))
      .sort((a, b) => (b.ms ?? 0) - (a.ms ?? 0));
  },
};

function median(values) {
  const sorted = values.filter((value) => typeof value === "number").sort((a, b) => a - b);
  if (!sorted.length) return null;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

/* The About me interview: the English conversation the assistant's questions
   and the learner's answers accumulate in.

   Persisted, unlike the card chat panel's history, and that is the difference
   between the two. A card chat is a study aside that dies with the panel; this
   one is the material the deck is built from, so it has to survive drilling a
   card and coming back, a reload, and the weekly reinstall — and it is what
   stops the assistant asking your job twice.

   Kept whole here and trimmed only when sent, so an interview that ran for
   months still reads back in full on the page. */
export const aboutMe = {
  turns: [],

  load() {
    const stored = readJSON(KEYS.aboutMe, null);
    this.turns = Array.isArray(stored?.turns) ? stored.turns : [];
  },

  save() {
    writeJSON(KEYS.aboutMe, { turns: this.turns });
  },

  add(role, text) {
    const turn = { role: role === "assistant" ? "assistant" : "learner", text: String(text ?? "").trim() };
    if (!turn.text) return null;
    this.turns.push(turn);
    this.save();
    return turn;
  },

  replace(turns) {
    this.turns = turns
      .filter((turn) => turn && typeof turn === "object" && typeof turn.text === "string")
      .map((turn) => ({ role: turn.role === "assistant" ? "assistant" : "learner", text: turn.text }));
    this.save();
  },

  clear() {
    this.turns = [];
    this.save();
  },

  /** Has the learner actually said anything, as opposed to just been asked? */
  get answered() {
    return this.turns.some((turn) => turn.role === "learner");
  },
};

// ----------------------------------------------------------------- messages

/* Messages people have sent you, and what you made of them. Each is the text
   exactly as it was pasted, what the assistant supplied for reading it
   (`read`: the translation, the register, the glossary and the phrases worth
   keeping), the gist you wrote before you were shown the translation, how many
   words you had to look up, and the reply you drafted and what it became.

   Persisted, for the About me transcript's reason: it is material, not a
   study aside. "What did that notice say?" is a question you ask three days
   later, and a reply you sent is the best record of how you write. Newest
   last; capped, since a phone's storage is evictable and the phrases worth
   having are already cards. Rides in export/import with the phrases. */
const MESSAGES_KEEP = 60;
/* Pages of a pasted book sit in this list too, and are not counted in the
   sixty: they used to be, so page 61 silently deleted page 1 and the words
   looked up on it (v190). They all stay until the book is forgotten. What is
   heavy about a page is its reading (every word glossed), so past the newest
   PAGES_FULL that part moves to the store imported books keep theirs in,
   which rides in the backup already, and is fetched when the page is opened. */
const PAGES_FULL = 30;
const pageGlossKey = (id) => `page:${id}`;

function capMessages(items) {
  let room = MESSAGES_KEEP;
  return items
    .slice()
    .reverse()
    .filter((item) => item.kind === "book" || room-- > 0)
    .reverse();
}

/* The pages whose reading belongs in the bigger store and is still here. */
const pagesToPack = (items) =>
  items.filter((item) => item.kind === "book").slice(0, -PAGES_FULL).filter((item) => item.read && !item.read.packed);

/* A backup's messages with those moved over; as they came if that fails. */
async function packedPages(items) {
  if (!Array.isArray(items)) return items;
  const old = new Set(pagesToPack(items.filter((item) => item && typeof item === "object" && item.id)));
  if (!old.size) return items;
  try {
    await bookStore.putGlosses(Object.fromEntries([...old].map((item) => [pageGlossKey(item.id), item.read])));
  } catch {
    return items;
  }
  return items.map((item) => (old.has(item) ? { ...item, read: { packed: true } } : item));
}

export const messages = {
  items: [],
  unpacked: new Set(), // pages opened this session, which stay whole in memory

  load() {
    const stored = readJSON(KEYS.messages, null);
    this.items = Array.isArray(stored) ? capMessages(stored.filter((item) => item && typeof item === "object")) : [];
    this.packPages();
  },

  save() {
    this.items = capMessages(this.items);
    return writeJSON(KEYS.messages, this.items);
  },

  /* At start only, while no page is open. The readings are on the other side
     before any is let go of here. */
  async packPages() {
    const old = pagesToPack(this.items);
    if (!old.length) return;
    const readings = old.map((item) => item.read);
    try {
      await bookStore.putGlosses(Object.fromEntries(old.map((item) => [pageGlossKey(item.id), item.read])));
    } catch {
      return; // Still whole; next time.
    }
    old.forEach((item, i) => {
      if (item.read === readings[i] && !this.unpacked.has(item.id)) item.read = { packed: true };
    });
    this.save();
  },

  /** Make a page whole again before it is shown. False if its reading has gone. */
  async unpackPage(id) {
    this.unpacked.add(id);
    const item = this.find(id);
    if (!item?.read?.packed) return Boolean(item);
    const read = await bookStore.getGloss(pageGlossKey(id)).catch(() => null);
    if (!read) return false;
    item.read = read;
    return true;
  },

  add(entry) {
    const saved = {
      id: uid(),
      language: settings.language,
      at: new Date().toISOString(),
      text: "",
      read: null,
      gist: null,
      taps: 0,
      reply: null,
      ...entry,
    };
    this.items.push(saved);
    this.save();
    return saved;
  },

  find(id) {
    return this.items.find((item) => item.id === id) ?? null;
  },

  /* Mutates in place, like `keepNote` on a phrase: the page is holding the
     object, and replacing it would leave the page repainting a stale one. */
  update(id, patch) {
    const item = this.find(id);
    if (!item) return null;
    Object.assign(item, patch);
    this.save();
    return item;
  },

  remove(id) {
    const before = this.items;
    const item = this.find(id);
    this.items = this.items.filter((entry) => entry.id !== id);
    if (!this.save()) {
      this.items = before;
      return false;
    }
    if (item?.kind === "book") bookStore.deleteGloss(pageGlossKey(id)).catch(() => null);
    return true;
  },

  forLanguage(language) {
    return this.items.filter((item) => item.language === language);
  },

  replace(items) {
    this.items = Array.isArray(items)
      ? capMessages(items.filter((item) => item && typeof item === "object" && typeof item.text === "string" && item.id))
      : [];
    this.save();
  },
};

// -------------------------------------------------------------------- chats

/* Rehearsal conversations: the scene, and every turn of it. A partner turn
   carries the line, its English and the hint at what to say back; a learner
   turn carries what they said and, once the next reply has come, the
   correction of it. Persisted for the messages' reason — the corrections are
   the best record there is of what you get wrong, and "what did I say last
   time?" is a question you ask on the way to the next one. Newest last,
   capped, in export/import with the phrases. */
const CHATS_KEEP = 30;

export const chats = {
  items: [],

  load() {
    const stored = readJSON(KEYS.chats, null);
    this.items = Array.isArray(stored) ? stored.slice(-CHATS_KEEP) : [];
  },

  save() {
    if (this.items.length > CHATS_KEEP) this.items = this.items.slice(-CHATS_KEEP);
    writeJSON(KEYS.chats, this.items);
  },

  add(entry) {
    const saved = {
      id: uid(),
      language: settings.language,
      at: new Date().toISOString(),
      scene: { key: "", title: "", brief: "" },
      turns: [],
      ended: false,
      ...entry,
    };
    this.items.push(saved);
    this.save();
    return saved;
  },

  find(id) {
    return this.items.find((item) => item.id === id) ?? null;
  },

  /* Mutates in place, like `messages.update`: the page is holding the object. */
  update(id, patch) {
    const item = this.find(id);
    if (!item) return null;
    Object.assign(item, patch);
    this.save();
    return item;
  },

  remove(id) {
    this.items = this.items.filter((item) => item.id !== id);
    this.save();
  },

  forLanguage(language) {
    return this.items.filter((item) => item.language === language);
  },

  replace(items) {
    this.items = Array.isArray(items)
      ? items
          .filter((item) => item && typeof item === "object" && item.id && Array.isArray(item.turns))
          .slice(-CHATS_KEEP)
      : [];
    this.save();
  },
};

// -------------------------------------------------------------------- feeds

/* The last fetch of each feed the reader page shows, so the page opens on
   something when the train is in a tunnel and an episode you started can be
   found again. Diagnostics-grade rather than record-grade: not in export/
   import, since the Worker will hand the same list back. */
export const feeds = {
  bySource: {},

  load() {
    const stored = readJSON(KEYS.feeds, {});
    this.bySource = stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
  },

  get(source) {
    return this.bySource[source] ?? null;
  },

  set(source, data) {
    this.bySource = { ...this.bySource, [source]: data };
    writeJSON(KEYS.feeds, this.bySource);
  },
};

// -------------------------------------------------------------------- books

/* An imported book, as everything about it *except* its text.

   The text lives in `bookStore` because a novel is too big for localStorage,
   and the glosses live there too because they are bigger still. What is here
   is the small, durable half: what the book is called, how far through it you
   are, and — per page you have actually read — what you wrote it was about,
   how many words you looked up and which ones.

   That division is the whole answer to reading a book slowly. iOS evicts a
   web app's storage under pressure, and a book read over months will meet
   that; this half is what rides in export/import, so a backup restores your
   place and your lookups, and re-importing the same file puts the pages and
   their paid-for glosses back underneath by hash. */
export const books = {
  items: [],

  load() {
    const stored = readJSON(KEYS.books, null);
    this.items = Array.isArray(stored) ? stored.filter((b) => b && b.id) : [];
  },

  save() {
    return writeJSON(KEYS.books, this.items);
  },

  add(entry) {
    const saved = {
      id: uid(),
      language: settings.language,
      at: new Date().toISOString(),
      title: "",
      author: "",
      pageCount: 0,
      hashes: [],
      position: 0,
      pages: {},
      ...entry,
    };
    this.items.push(saved);
    this.save();
    return saved;
  },

  find(id) {
    return this.items.find((book) => book.id === id) ?? null;
  },

  forLanguage(language) {
    return this.items.filter((book) => book.language === language);
  },

  /* Mutates in place, like `messages.update` and `keepNote` on a phrase: the
     page being drawn is holding this object, and replacing it would leave the
     view repainting a stale one. */
  update(id, patch) {
    const book = this.find(id);
    if (!book) return null;
    Object.assign(book, patch);
    this.save();
    return book;
  },

  /* What you have done with one page. Absent means a page you have opened but
     not yet read — `gist: null` is the same "not read yet" the message page
     already understands. */
  pageState(id, hash) {
    return this.find(id)?.pages?.[hash] ?? { gist: null, taps: 0, looked: [] };
  },

  updatePage(id, hash, patch) {
    const book = this.find(id);
    if (!book) return null;
    book.pages = { ...book.pages, [hash]: { gist: null, taps: 0, looked: [], ...book.pages?.[hash], ...patch } };
    this.save();
    return book.pages[hash];
  },

  /* Forgetting a book drops its record and its pages, and leaves every card
     it made behind — the same bargain as forgetting a message or a chat. */
  async remove(id) {
    const before = this.items;
    this.items = this.items.filter((book) => book.id !== id);
    if (!this.save()) {
      this.items = before;
      return false;
    }
    await bookStore.deletePages(id).catch(() => null);
    return true;
  },

  replace(items) {
    this.items = Array.isArray(items) ? items.filter((b) => b && typeof b === "object" && b.id && typeof b.title === "string") : [];
    this.save();
  },
};

// ------------------------------------------------------------------ stories

/* How each hand-written story went: the best score, how many questions it
   has, how many times it has been read and when. Keyed by story id the way
   `progress` is keyed by lesson id — the stories themselves are code in
   stories.js, so this is the one thing about them that is data. A story
   counts as read once its questions have all been answered, whatever the
   score; the best is what the list shows beside it. Ported from
   Deb-o-lingo's `stories` store in the same shape. In export/import with
   the phrases. */
export const stories = {
  results: {},

  load() {
    this.replace(readJSON(KEYS.stories, {}));
  },

  save() {
    writeJSON(KEYS.stories, this.results);
  },

  /** Take a stored or imported shape, forgivingly — an older backup has none. */
  replace(data) {
    this.results = {};
    const entries = data && typeof data === "object" ? data : {};
    for (const [id, r] of Object.entries(entries)) {
      if (!r || typeof r !== "object") continue;
      this.results[id] = {
        best: Number(r.best) || 0,
        of: Number(r.of) || 0,
        times: Number(r.times) || 0,
        lastAt: typeof r.lastAt === "string" ? r.lastAt : null,
      };
    }
    this.save();
  },

  isRead(id) {
    return Boolean(this.results[id]);
  },

  /** Record a finished story. Returns the entry, with `improved` set when the
      best moved, so the page can say so. */
  record(id, score, of) {
    const entry = this.results[id] ?? { best: 0, of, times: 0, lastAt: null };
    const improved = entry.times === 0 || score > entry.best;
    if (improved) entry.best = score;
    entry.of = of;
    entry.times += 1;
    entry.lastAt = new Date().toISOString();
    this.results[id] = entry;
    this.save();
    return { ...entry, improved };
  },
};

// ------------------------------------------------------------------- streak

/* Ten minutes a day, and the days in a row you have managed it.

   Asked for as *"the concept of streaks to encourage me to do at least 10
   (maybe 15) minutes a day. The time can be made up of using any of the
   sections."* Ported from Deb-o-lingo's study clock, with the shape chosen
   here: a plain run of consecutive days (the Duolingo flame) rather than her
   six-days-wins-the-week challenge, because that is what was picked.

   One thing is written as it happens — `study`, seconds of study per local
   day, ticked by app.js while an active page is on screen and the phone is
   being touched. Whether a day counts and how long the run is are *computed*
   from it, never stored, for `reviewOf`'s reason: a stored verdict drifts
   from the facts it was made from. `best` is the one exception, because the
   days it was read from are let go after a year and a best run is a thing to
   be beaten for longer than that.

   Days are local calendar days. A run is alive on a day the target is not yet
   met if yesterday counted — the flame does not go out at midnight, it goes
   out at the end of the first day you skip — so `current` reports the run
   ending today or yesterday, and `todayDone` says which. */

export const DAY_DONE_SECONDS = 10 * 60;
export const WEEK_STARTS = 1; // Monday, as Date#getDay counts
const STUDY_KEEP_DAYS = 400;

/** A local calendar day as YYYY-MM-DD. */
export function localDay(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** A YYYY-MM-DD shifted by n local days. */
export function dayPlus(day, n) {
  const [y, m, d] = day.split("-").map(Number);
  return localDay(new Date(y, m - 1, d + n));
}

/** The Monday (see WEEK_STARTS) on or before a day. */
export function weekStart(day) {
  const [y, m, d] = day.split("-").map(Number);
  const weekday = new Date(y, m - 1, d).getDay();
  return dayPlus(day, -((weekday - WEEK_STARTS + 7) % 7));
}

export const streak = {
  study: {},
  best: 0,
  /* The day the counting started: the first day this ran, or the day a
     backup without one is restored. The page says so, which is what stops a
     fresh install reading as a year of missed days. */
  since: null,

  load() {
    this.replace(readJSON(KEYS.streak, {}));
  },

  save() {
    writeJSON(KEYS.streak, this.data);
  },

  get data() {
    return { study: this.study, best: this.best, since: this.since };
  },

  /** Take a stored or imported shape, forgivingly — an older backup has none. */
  replace(data) {
    const entries = data && typeof data === "object" ? data : {};
    const today = localDay();
    this.since = typeof entries.since === "string" && /^\d{4}-\d{2}-\d{2}$/.test(entries.since) ? entries.since : today;
    this.study = {};
    const study = entries.study && typeof entries.study === "object" ? entries.study : {};
    for (const [day, seconds] of Object.entries(study)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
      const n = Number(seconds);
      if (n > 0) this.study[day] = n;
    }
    // The stored best, or the longest run in the days we still have —
    // whichever is longer — so a backup never reads lower than its own days.
    this.best = Math.max(Number(entries.best) || 0, this.longestRun());
    this.save();
  },

  /** Seconds of study on a day (today by default). Old days are let go. */
  addStudy(seconds, day = localDay()) {
    this.study[day] = (this.study[day] ?? 0) + seconds;
    /* Old days are let go — but never a day of the run still going, or a run
       of more than four hundred days lost its own beginning and stopped at
       401 (Codex review, #14). The day before a run is a gap, so cutting
       there costs no count. */
    const end = this.dayDone(day) ? day : dayPlus(day, -1);
    const runStart = dayPlus(end, 1 - this.runEnding(end));
    const cutoff = dayPlus(day, -STUDY_KEEP_DAYS);
    const oldest = runStart < cutoff ? runStart : cutoff;
    for (const key of Object.keys(this.study)) if (key < oldest) delete this.study[key];
    if (this.dayDone(day)) this.best = Math.max(this.best, this.runEnding(day));
    this.save();
  },

  secondsOn(day) {
    return this.study[day] ?? 0;
  },

  dayDone(day) {
    return this.secondsOn(day) >= DAY_DONE_SECONDS;
  },

  /** How many consecutive counted days end on `day`, inclusive. */
  runEnding(day) {
    let n = 0;
    for (let d = day; this.dayDone(d); d = dayPlus(d, -1)) n += 1;
    return n;
  },

  longestRun() {
    let best = 0;
    for (const day of Object.keys(this.study)) {
      if (this.dayDone(day) && !this.dayDone(dayPlus(day, 1))) best = Math.max(best, this.runEnding(day));
    }
    return best;
  },

  /** The run as it stands on a day: its length, whether that day has counted
      yet, and whether the run is still alive (today or yesterday counted). */
  current(day = localDay()) {
    const todayDone = this.dayDone(day);
    const end = todayDone ? day : this.dayDone(dayPlus(day, -1)) ? dayPlus(day, -1) : null;
    const days = end ? this.runEnding(end) : 0;
    return { days, todayDone, alive: Boolean(end), best: this.best };
  },

  /** The week a day falls in: its seven days and whether each counted.
      `today` is passed in so the page can say which dot is now. */
  weekOf(day = localDay()) {
    const start = weekStart(day);
    const days = Array.from({ length: 7 }, (_, i) => {
      const id = dayPlus(start, i);
      return { day: id, seconds: this.secondsOn(id), done: this.dayDone(id), today: id === day, future: id > day };
    });
    return { start, days, done: days.filter((d) => d.done).length };
  },
};

// -------------------------------------------------------------------- match

/* The matching game's lifetime tallies — see match.js. Pairs matched is the
   number the page shows; rounds, clean rounds and the best clean time are
   kept to be beaten. Nothing is won with any of it: Deb-o-lingo hangs medals
   on these numbers and this app does not. Rides in export/import. */
export const matchTally = {
  total: 0,
  rounds: 0,
  perfect: 0,
  bestTime: null,
  /* The best clean Listen round, kept apart: a round you only hear is not
     the same race as one you read, so it gets its own best. `bestTime` stays
     the reading one, which is every round before Listen existed. */
  bestListen: null,

  load() {
    this.replace(readJSON(KEYS.match, {}));
  },

  save() {
    writeJSON(KEYS.match, this.data);
  },

  get data() {
    return { total: this.total, rounds: this.rounds, perfect: this.perfect, bestTime: this.bestTime, bestListen: this.bestListen };
  },

  /** Take a stored or imported shape, forgivingly — an older backup has none. */
  replace(data) {
    const d = data && typeof data === "object" ? data : {};
    this.total = Math.max(0, Number(d.total) || 0);
    this.rounds = Math.max(0, Number(d.rounds) || 0);
    this.perfect = Math.max(0, Number(d.perfect) || 0);
    this.bestTime = typeof d.bestTime === "number" && d.bestTime > 0 ? d.bestTime : null;
    this.bestListen = typeof d.bestListen === "number" && d.bestListen > 0 ? d.bestListen : null;
    this.save();
  },

  /** One pair matched. */
  recordPair() {
    this.total += 1;
    this.save();
  },

  /** A round finished: a clean one counts, and may be the fastest yet. */
  recordRound({ misses, seconds, listen = false }) {
    this.rounds += 1;
    if (misses === 0) {
      this.perfect += 1;
      const key = listen ? "bestListen" : "bestTime";
      if (this[key] == null || seconds < this[key]) this[key] = seconds;
    }
    this.save();
  },
};

/* Build's tallies (sentences.js): sentences built without Show me, rounds,
   and clean rounds. Like Match's, to be beaten rather than won; nothing here
   is an attempt. */
export const sentenceTally = {
  total: 0,
  rounds: 0,
  perfect: 0,

  load() {
    this.replace(readJSON(KEYS.sentences, {}));
  },

  save() {
    writeJSON(KEYS.sentences, this.data);
  },

  get data() {
    return { total: this.total, rounds: this.rounds, perfect: this.perfect };
  },

  /** Take a stored or imported shape, forgivingly — an older backup has none. */
  replace(data) {
    const d = data && typeof data === "object" ? data : {};
    this.total = Math.max(0, Number(d.total) || 0);
    this.rounds = Math.max(0, Number(d.rounds) || 0);
    this.perfect = Math.max(0, Number(d.perfect) || 0);
    this.save();
  },

  /** One sentence built, not shown. */
  recordBuilt() {
    this.total += 1;
    this.save();
  },

  /** A round finished; a clean one counts. */
  recordRound({ misses }) {
    this.rounds += 1;
    if (misses === 0) this.perfect += 1;
    this.save();
  },
};

// ----------------------------------------------------------------- progress

/* Which lessons on the Practice path have been finished, and the best average
   each has scored. Ported from Deb-o-lingo, minus her lesson streak (the
   ten-minutes-a-day one is `streak`, above): this app has no
   6:30 coffee to keep, and a flame nobody asked for is a nag.

   A lesson is five cards of a deck in order, and its id is the deck's name
   with the lesson's number on it (`Salutacions#2`), so the ticks follow the
   deck through everything the deck can do — a card added to it grows a new
   lesson at the end rather than renumbering the ones you have done, and a deck
   deleted takes its ticks into irrelevance rather than onto another deck.
   `best` is the mean over the cards of the best *weakest-word* score each got
   during that run, so it is not a number this file has already argued against
   trusting; an unscored run (no Azure key) ticks with no number. Nothing is
   ever locked by any of this: the ticks record what you did, not what you may
   do. Rides in export/import with the phrases. */
export const progress = {
  lessons: {},

  load() {
    this.lessons = readJSON(KEYS.progress, {}) ?? {};
  },

  save() {
    writeJSON(KEYS.progress, this.lessons);
  },

  replace(lessons) {
    this.lessons = lessons && typeof lessons === "object" && !Array.isArray(lessons) ? lessons : {};
    this.save();
  },

  isDone(lessonId) {
    return Boolean(this.lessons[lessonId]);
  },

  bestFor(lessonId) {
    return this.lessons[lessonId]?.best ?? null;
  },

  completeLesson(lessonId, average) {
    const entry = this.lessons[lessonId] ?? { completedAt: null, best: null, times: 0 };
    entry.completedAt = new Date().toISOString();
    entry.times += 1;
    if (average != null && (entry.best == null || average > entry.best)) entry.best = Math.round(average);
    this.lessons[lessonId] = entry;
    this.save();
    return entry;
  },
};

// ----------------------------------------------------------------- settings

const DEFAULT_SETTINGS = {
  language: "ca-ES",
  azureKey: "",
  azureRegion: "northeurope",
  /* Enric: the male Catalan voice. The default is male in every language — see
     `defaultVoice` — and this is `defaultVoice("ca-ES")` spelled out, because
     LANGUAGES is declared further down the file. */
  azureVoice: "ca-ES-EnricNeural",
  /* A voice per phrase instead of one voice for everything, picked off the
     phrase's own text so a card always sounds like itself — see `voiceFor`.
     On by default: the whole reason there is a second provider at all is that
     one voice heard every day stops being a voice you listen to, and a mix
     nobody switches on is a mix nobody hears. Real life is never mixed. */
  mixVoices: true,
  assistantEndpoint: "",
  assistantPasscode: "",
  slowRate: 0.65,
  showTranslationUpFront: true,
  recallMode: true,
  /* Road mode: the drill stripped back to the four things you can use without
     looking at the screen — Listen, the record button, You and the score. It
     is a setting rather than a flag on the drill because it is a way you are
     practising for the whole walk, not a decision about one card. */
  roadMode: false,
  /* The rehearsal chat's Talk/Type switch. Talk — say the line, hear the
     answer — is what the feature is for, so it is the default; it needs an
     Azure key to hear you, and without one the page is in Type whatever this
     says (`talkNow` in app.js). A setting for road mode's reason: how you are
     practising today, not a fact about one chat. */
  chatTalk: true,
  /* The voice the rehearsal chat's partner speaks in, once you have chosen
     one. Empty means "the other one": `partnerVoice` picks the first voice of
     the language whose gender is not your drill voice's, so the two sides of
     a chat are never the one man talking to himself. Validated against the
     language's voices on load like `azureVoice`, and back to empty when it
     isn't one of them. */
  chatVoice: "",
  /* Quiet mode: road mode's mirror, and the other half of the same question —
     which channels have you got right now? On the road you can speak but not
     look; in a train, an office, or a room with someone asleep in it you can
     look but not speak. So the drill keeps everything you can read and swaps
     the record button for a box you type the answer into.

     A setting rather than a flag on the card, for road mode's reason: it is
     where you are, not a decision about this sentence. The two are mutually
     exclusive — see `quietNow` in app.js, which is what actually enforces it. */
  quietMode: false,
  // Match: read the cards, or hear them only. See `startMatch` in match.js.
  matchListen: false,
  /* Dot or line: on a card that carries a shape, the drill asks you to name it
     before it will show you the sentence. Only the past-tense decks carry one,
     so this switch does nothing at all to the rest of the library — it is here
     so the question can be turned off on a day you just want to say the words. */
  aspectGate: true,
  // Daily Review session size (5–30 cards, defaulting to 10).
  reviewCap: 10,
  /* Say it as: per language, words the voices get wrong and what to give
     them instead — { "ca-ES": [{ word: "Fin", say: "Finn" }] }. See
     `spokenText`. */
  sayAs: {},
  // Deck families you have folded open or shut, by name. Anything absent
  // falls back to the FOLD_FROM rule, so a family you have never touched can
  // change its mind as decks are added to it.
  openFamilies: {},
  /* Units on the Practice path you have folded open or shut, by deck name.
     Anything absent follows the default — open if it holds the lesson START is
     on, folded otherwise — so the one open unit walks down the path with you
     until you say otherwise. Same shape as openFamilies, for the same reason. */
  openUnits: {},
  /* Folded lists, open or shut by key: the reader's sections (your books,
     what you have read, each feed, Viquipèdia), Real life's *Asked for
     before* and *From your messages*, Xerrada's chats, About me's cards. All
     shut by default — a page is the boxes you act on and then a few headers
     — and a list you opened stays open, as a family fold does. The keys are
     namespaced by page (`reader:sapiens`, `quick:asked`, `about:cards`).
     This was `readerOpen` while only the reader folded; `load` carries an
     old blob's choices across. */
  folds: {},
  /* The voice a text on the message page — a story, an article, a page of a
     book, a message — is read aloud in. Empty means the drill voice. One
     setting rather than a field on each text, for the chat voice's reason:
     it is how you are listening today, not a fact about one story. */
  readerVoice: "",
};

export const settings = {
  ...DEFAULT_SETTINGS,

  load() {
    Object.assign(this, DEFAULT_SETTINGS, readJSON(KEYS.settings, {}));
    /* A saved voice that isn't one of the saved language's — an old export, a
       voice Azure retired — falls back to the language's default rather than
       being sent to Azure, which would answer with an error on every Listen.
       A saved voice that is valid is left alone whatever its gender: the
       default is a default, not a preference imposed on a choice already made. */
    /* The whole list, and only the whole list. A voice this language has never
       heard of is a mistake to correct; a voice whose provider is not set up
       today is a choice to leave standing — see `voicesFor`. */
    const voices = LANGUAGES[this.language]?.voices ?? [];
    if (voices.length && !voices.some((v) => v.id === this.azureVoice)) this.azureVoice = defaultVoice(this.language);
    if (this.chatVoice && !voices.some((v) => v.id === this.chatVoice)) this.chatVoice = "";
    if (this.readerVoice && !voices.some((v) => v.id === this.readerVoice)) this.readerVoice = "";
    /* The reader's folds were `readerOpen`, keyed by section, before every
       long list in the app folded. Carried across once, under the reader's
       namespace, so a feed you had open stays open across the rename. */
    if (this.readerOpen && typeof this.readerOpen === "object") {
      const carried = Object.fromEntries(Object.entries(this.readerOpen).map(([key, open]) => [`reader:${key}`, open]));
      this.folds = { ...carried, ...(this.folds ?? {}) };
      delete this.readerOpen;
      this.save();
    }
    if (!this.folds || typeof this.folds !== "object") this.folds = {};
    const cap = Number(this.reviewCap);
    this.reviewCap = Number.isInteger(cap) && cap >= 1 && cap <= 15 ? cap : DEFAULT_SETTINGS.reviewCap;
    this.sayAs = cleanSayAs(this.sayAs);
  },

  save() {
    const { load, save, hasAzure, hasAssistant, ...data } = this;
    writeJSON(KEYS.settings, data);
  },

  get hasAzure() {
    return Boolean(this.azureKey?.trim() && this.azureRegion?.trim());
  },

  get hasAssistant() {
    return Boolean(this.assistantEndpoint?.trim() && this.assistantPasscode?.trim());
  },
};

/* Is this deck family showing its decks? A big one starts folded — on a page
   listing every family, five castells decks would push the everyday ones off
   the screen.

   `foldBig` is what a section page turns off. Behind a tile the section *is*
   the fold: Grammar holds one family, so folding it by default puts everything
   that page has behind a second tap and shows a single row. What the user has
   actually folded still wins either way — the remembered choice is a lasting
   opinion, and this is only what to do in the absence of one. */
export function familyOpen(name, deckCount, foldBig = true) {
  return settings.openFamilies?.[name] ?? (!foldBig || deckCount < FOLD_FROM);
}

export function setFamilyOpen(name, open) {
  settings.openFamilies = { ...settings.openFamilies, [name]: open };
  settings.save();
}

/* The voice a language starts on, and the one it goes back to when you switch
   to it: the male one. Asked for from the phone — the lists lead with a female
   voice in all three languages, so every language switch meant a second trip
   to the voice select to put the male voice back. Whichever voice is preferred
   is a fact about the one person using this app rather than about the
   languages, so it lives here in one place and nowhere else. The first voice
   is the fallback for a language with no male one. */
export function defaultVoice(language) {
  /* The whole list, deliberately, not `voicesFor` — so this is always an
     Azure voice where the language has one. A default is the app choosing for
     you, and the app must not choose a voice that is charged by the character:
     Azure's audio is bought by the month, so an Azure voice is the one that
     always works once the key is in. A Matxa voice is only ever reached by
     picking it — it needs the card assistant, a third party's machine and a
     few seconds, none of which the app should take on for you. */
  const voices = LANGUAGES[language]?.voices ?? [];
  return (voices.find((v) => v.gender === "Male") ?? voices[0])?.id ?? "";
}

/* The voices this device can actually speak in right now.

   Two providers, two different things configured: the Azure voices need the
   speech key, the Matxa ones need the card assistant, and either can be
   absent. A voice you cannot reach is worse than no voice — `modelAudio`
   returns null for it and every Listen quietly falls through to the browser
   voice — so the select never offers one, `partnerVoice` never picks one, and
   `settings.load` moves off one that has become unreachable.

   With neither configured the whole list comes back rather than nothing —
   an empty select is not a state worth having a rule for.

   What this is deliberately *not* used for is defaulting or resetting the
   drill voice. Filtering there would mean clearing the Azure key silently
   moved you onto a voice charged by the character, which is the one thing an
   app should never do on your behalf. An unreachable drill voice behaves
   exactly as a missing Azure key always has — the browser voice — and the
   Settings list says which thing it is waiting for. */
export function voicesFor(language) {
  const voices = LANGUAGES[language]?.voices ?? [];
  const usable = voices.filter((v) =>
    voiceProvider(v.id) === "worker" ? settings.hasAssistant : settings.hasAzure
  );
  return usable.length ? usable : voices;
}

/* Which voice says this, and it is the one reader of that question.

   Four answers, in this order, and the order is the argument:

   1. **A voice the caller named wins.** The rehearsal chat's partner, the
      reader's *Read it in*, the Settings voice test. A voice chosen on purpose
      is never overruled — the rule everywhere else in this app.
   2. **`fast` pins the language's default voice**, which is Azure's and for
      Catalan is Enric. Real life is the whole of who asks: you are standing in
      a doorway with about as long as it takes to open it, and a voice fetched
      from somebody's free box is seconds you have not got. The one place the
      app overrides the voice you picked, because speed is what that section
      is for.
   3. **The mix**, when it is on. A voice per phrase, picked off the text, so
      the same card always sounds like itself — which is what keeps the audio
      cache worth having: a voice rolled fresh on every tap would be a fetch
      every tap, and the offline copy would never be the one played. The point
      is the complaint that started the second provider off, that three voices
      heard every day for a year stop being voices you listen to.
   4. **Otherwise the voice you drill against**, exactly as before.

   The pool is `voicesFor`, so the mix never reaches for a voice this device
   cannot speak in. That does mean a card moves voice if the card assistant
   goes away — unavoidable, and better than silence. */
export function voiceFor(phrase = {}, from = settings) {
  if (phrase.voice) return phrase.voice;
  const language = phrase.language || from.language;
  if (phrase.fast) return defaultVoice(language);
  /* The alphabet is Azure's (v162). Its cards are given a bare letter to say
     (`spokenFor`), and the ElevenLabs voices do not take one: on the phone d,
     h, j, l and m — every one of them dealt to Núria, Guillermo or Roger by
     the mix — came out clipped at the front, as something other than the
     letter, or not at all (the phone voice). g, the letter the bare-letter
     rule was found on, was Enric's. So the deck mixes among the Azure voices
     only, and a drill voice that is an ElevenLabs one gives way to the
     language's default here. Without an Azure key nothing changes. */
  const alphabet = phrase.deck === ALPHABET_DECK && from.hasAzure;
  if (!from.mixVoices) {
    return alphabet && voiceProvider(from.azureVoice) === "worker" ? defaultVoice(language) : from.azureVoice;
  }
  let voices = voicesFor(language);
  if (alphabet) {
    const azure = voices.filter((v) => voiceProvider(v.id) === "azure");
    if (azure.length) voices = azure;
  }
  if (!voices.length) return from.azureVoice;
  return voices[voiceHash(phrase.text || "") % voices.length].id;
}

/* FNV-1a over the text. Any stable hash would do; what matters is that it is
   stable — see the cache argument above. */
function voiceHash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/* The voice the other person in a rehearsal chat speaks in. Your choice if
   you have made one and it is one of this language's voices; otherwise the
   first voice whose gender is not `mine`'s — so with Enric as the drill voice
   the partner is Joana, and with Joana it is Enric — and, in a language with
   one voice, that voice. `mine` is the drill voice, and it is the voice your
   own corrected lines are read back in, which is what makes the two sides of
   the chat two people. */
export function partnerVoice(language, mine = settings.azureVoice, chosen = settings.chatVoice) {
  const voices = voicesFor(language);
  if (chosen && voices.some((v) => v.id === chosen)) return chosen;
  const myGender = voices.find((v) => v.id === mine)?.gender;
  return (voices.find((v) => v.gender !== myGender) ?? voices.find((v) => v.id !== mine) ?? voices[0])?.id ?? "";
}

/* ------------------------------------------------------- who says it

   A voice is still only a string, and that is the whole of how a second
   provider fits in here. `phrase.voice`, `settings.azureVoice`, the chat
   partner's voice, the reader's voice and the key the model audio is cached
   under are all one id, and every one of them goes on working untouched
   because the id says who says it: a `say:` prefix means the Worker's /speak
   endpoint, anything else means Azure. Same argument the deck names make —
   the naming *is* the grouping, so nothing downstream had to learn a new
   field.

   Why a prefix rather than a `provider:` field on the entry. The id travels
   on its own to places that have no entry to look it up in: into the audio
   cache key, into an export, back out of an import written months ago. A
   field would have to be carried alongside it every time or looked up against
   a table that may since have changed; a prefix is readable from the string
   wherever it turns up.

   It was `rep:` for one release, when the Worker only ever spoke to Replicate.
   The Catalan voices come from a Hugging Face Space now and the Worker picks
   the provider per voice, so a prefix naming a vendor had become a lie about
   a thing the client never knew in the first place. `say:` is what it always
   meant: this one is said by the Worker rather than by Azure. An old `say:`-
   less id saved in settings is simply not in the language's list any more, and
   `load` puts the drill voice back to Azure's default — which is the same path
   a retired Azure voice has always taken. */
export const WORKER_VOICE = "say:";

/* ------------------------------------------------------- say it as

   Every voice — Azure's as much as ElevenLabs' — reads some short words as
   abbreviations or by English rules: "Em dic Fin" came out "Em dic
   Finlandia", the letter "ge" as "Germania", "hac" with a sounded h. You
   copy the model, so a voice that says the wrong word teaches the wrong
   word and the scorer gives you 0 for saying it.

   The fix is the text the voice is *given*, never the card: the scorer still
   hears against `phrase.text`, the card still reads as it is spelt. A list
   per language of whole words and what to say instead, kept in Settings and
   in the backup. It is the user's list because only the phone can hear
   whether a respelling works — none of this can be tried from a desk with
   no key. A rule can be for the whole card only (the letter "de", not the
   word). Otherwise whole words only, so "Fin" never touches "Finestra"; a word
   written with a capital (a name) matches only that way, so "Fin" leaves
   the Spanish "fin" alone, and a lower-case one ("hac") matches any case. Every
   spoken path goes through it: `modelAudio`, its cache key (so a changed
   entry makes a fresh clip rather than replaying the bad one), the warm,
   and the phone's own voice. */
export function cleanSayAs(value) {
  const out = {};
  if (!value || typeof value !== "object") return out;
  for (const [language, list] of Object.entries(value)) {
    if (!Array.isArray(list)) continue;
    const rows = list
      .map((row) => ({
        word: String(row?.word ?? "").trim(),
        say: String(row?.say ?? "").trim(),
        ...(row?.whole ? { whole: true } : {}),
      }))
      .filter((row) => row.word && row.say);
    if (rows.length) out[language] = rows;
  }
  return out;
}

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function spokenText(text, language, from = settings) {
  const rows = from.sayAs?.[language];
  if (!rows?.length || !text) return text;
  let out = String(text);
  for (const { word, say, whole } of rows) {
    /* `whole`: only a card that is this word and nothing else. Letter names
       are also words — a rule for the card "de" written as a plain word
       would respell de in fifty-three other cards (and remake their clips,
       ElevenLabs ones included). */
    if (whole) {
      const bare = out.trim().replace(/[.!?¡¿,;:…]+$/u, "");
      const same = /\p{Lu}/u.test(word) ? bare === word : bare.toLowerCase() === word.toLowerCase();
      if (same) return say;
      continue;
    }
    const pattern = new RegExp(`(?<![\\p{L}\\p{N}·])${escapeRegExp(word)}(?![\\p{L}\\p{N}·])`, /\p{Lu}/u.test(word) ? "gu" : "giu");
    out = out.replace(pattern, () => say);
  }
  return out;
}

/* What the voice is given for a card: the user's Say it as rules, then the
   alphabet's own. A Catalan letter name on its own — *ge*, *hac*, *ics*,
   *ela* — is read by every voice, Azure included, as a word or an
   abbreviation ("Germania" for *ge*). Given the bare letter, the voice says
   the letter's name, which is what the card says. So in L'alfabet every
   letter name in the card is swapped for its letter, in the two-word names
   too: *be alta* → "b alta", *ce trencada* → "c trencada", *ela geminada* →
   "l geminada". Found on the phone (v161): g, x, l and h read right; the
   rest follow the same rule, unheard. Keyed on the deck, so *de* or *te* in
   any other card is left alone. A rule of the user's wins. */
export const ALPHABET_DECK = "Paraules · L'alfabet";
const LETTER_OF_NAME = {
  be: "b", ce: "c", de: "d", efa: "f", ge: "g", hac: "h", jota: "j", ca: "k", ela: "l",
  ena: "n", pe: "p", cu: "q", erra: "r", essa: "s", te: "t", ics: "x", zeta: "z",
};
/* Heard on the phone (v164), once the deck was Azure's. Azure says a bare
   v as its whole name, so "v baixa" came out *ve baixa baixa* and "doble v"
   *doble ve baixa*: those two cards (the second is *ve doble* since v165) are given the bare letter alone, v and
   w. And a bare m is *eme*, the Spanish name, so *ema* is left as written —
   read as a word it is the Catalan name. */
const ALPHABET_WHOLE = { "ve baixa": "v", "ve doble": "w" };

export function spokenFor(phrase, from = settings) {
  const text = phrase?.text;
  const said = spokenText(text, phrase?.language, from);
  if (said !== text || !text) return said;
  if (phrase.language !== "ca-ES" || phrase.deck !== ALPHABET_DECK) return said;
  const whole = ALPHABET_WHOLE[text.trim().toLowerCase()];
  if (whole) return whole;
  return text.replace(/\p{L}+/gu, (word) => LETTER_OF_NAME[word.toLowerCase()] ?? word);
}

export function voiceProvider(id = "") {
  return String(id).startsWith(WORKER_VOICE) ? "worker" : "azure";
}

/* The Worker's own name for the voice, with our prefix taken off. */
export function workerVoiceName(id = "") {
  return String(id).slice(WORKER_VOICE.length);
}

/* How much one voice will read in a single go before an Azure voice takes over.

   It was one number for every Worker voice, and that was two different limits
   wearing one hat. **Matxa is physics**: a CPU model on a free box at about
   49 ms a character, so 605 characters take half a minute and 1211 time out —
   reported from the phone as *"It works for the shorter example bits. But
   fails on the longer text"*. No amount of patience buys a book page from it.
   **ElevenLabs is money and nothing else**: one round trip, a few seconds, and
   charged by the character. Holding it to Matxa's ceiling was refusing to
   spend rather than being unable to, which is not the app's call to make —
   asked for as *"For the books I'd like to try the other voices too.
   Especially the eleven labs one."*

   So the cap is per voice, keyed off the entry's own `source`:

   - **ElevenLabs, 1500.** A page of a book is `PAGE_CHARS` 1200, so the
     ordinary page fits with room over, and at roughly 36 ms a character the
     top of the range lands inside the Worker's 60 s deadline. A longer page
     falls back to Azure, which is also why the reader's voice select offers
     what can read *this* text rather than a fixed list.
   - **Azure, no cap here.** The Worker refuses over `SPEECH_MAX_CHARS`, which
     nothing in the app approaches.
   - **Matxa had 600**, and the Matxa voices have left the list (see below);
     a saved one is caught by `WORKER_VOICE_MAX`, which is that number.

   The number is a ceiling on one request, not a budget: the audio is cached by
   text and voice, so a page read once is free ever after. A whole book at
   1200 characters a page is real money the first time through, which is the
   thing to know before reading a novel in Guillermo. */
const VOICE_MAX_CHARS = { ElevenLabs: 1500 };

/* The cautious one, for a Worker voice whose entry has no source — a voice
   from an export written before this, or one that has left the list, which
   the retired Matxa voices now have. Matxa's own ceiling, since those are the
   ids that reach it. */
export const WORKER_VOICE_MAX = 600;

export function voiceMaxChars(id, language) {
  if (voiceProvider(id) !== "worker") return Infinity;
  const source = (LANGUAGES[language]?.voices ?? []).find((v) => v.id === id)?.source;
  return VOICE_MAX_CHARS[source] ?? WORKER_VOICE_MAX;
}

/* Can this voice read this much text in one go? The one reader of the table
   above, asked by `readableVoice` on the way to synthesising and by the
   reader's voice select on the way to offering a choice — which is what stops
   the select offering a voice the app is about to overrule. */
export function voiceCanRead(id, language, length) {
  return length <= voiceMaxChars(id, language);
}

/* The Matxa voices are gone from this list, and the list is the whole of it.

   Six MiniMax voices stood here for one release and were reported as sounding
   French or Italian. Six Matxa-TTS voices (Projecte AINA and the Barcelona
   Supercomputing Center — a Catalan model and nothing else) replaced them,
   were cut to three on the ear, and were lived with for a few releases. The
   verdict that retired the last three was that *"they don't register any
   punctuation"*: a comma, a full stop or a question mark changes nothing in
   what comes out, and in an app whose drill is listen-then-say-it-back, a
   model that reads *Vols un cafè?* as a statement is a model to copy the
   wrong intonation from. The pitch plot on the score card compares exactly
   that melody, so this was never cosmetic.

   The ids stay known to the Worker's own `MATXA_VOICES`, deliberately: an id
   it does not know falls through to Replicate, so forgetting one there would
   turn a chat saved with `say:ona` on it into a drawing model being asked to
   speak. Nothing offers them any more, `load` repairs a saved one back to the
   language's default (the path a retired Azure voice has always taken), and a
   chat or an export that already carries one goes on working — the audio
   cache keeps whatever was fetched in them, and anything not cached is
   synthesised by the Worker as before. Nothing deployed: this is a client
   list and the Worker is untouched.

   `WORKER_VOICE_MAX` below is what still bounds one of those ids, since it
   has no entry to read a source off. */

/* ElevenLabs, and one voice of it.

   The Matxa voices shipped and were lived with, and the verdict was that Azure
   was still better. This is the avenue the notes had named as the only one left
   with real upside, and it is here because it passed the same test on the same
   phone: six of them were listened to and exactly one was kept.

   Guillermo is a *peninsular Spanish* voice rather than a Catalan one — the
   account has no verified Catalan speaker, and Iberian Spanish is the closest
   mouth available. That is the shape of the MiniMax failure, which is why it
   was listened to before a line of this was written rather than after.

   One voice, and that is not a problem the way it would have been: `voicesFor`
   offers whatever is reachable and `partnerVoice` picks a voice of the other
   gender from the same list, so the rehearsal chat pairs Guillermo with one of
   Azure's women. A second ElevenLabs voice is one line here and a voice id in
   the Worker.

   v151: five Catalan voices from ElevenLabs' library, picked on the ear —
   real Catalan speakers at last, so Guillermo goes to the end of the list.
   Ona is `ona-eleven` because `say:ona` is the retired Matxa Ona, and the
   audio cache would hand her old clips to the new one. Roger is slower to
   answer (moderated on ElevenLabs' side); the drill caches, so it is the
   first hearing that waits. */
const ELEVEN_VOICES = [
  { id: `${WORKER_VOICE}joan`, name: "Joan", gender: "Male", source: "ElevenLabs" },
  { id: `${WORKER_VOICE}martina`, name: "Martina", gender: "Female", source: "ElevenLabs" },
  { id: `${WORKER_VOICE}nuria`, name: "Núria", gender: "Female", source: "ElevenLabs" },
  { id: `${WORKER_VOICE}ona-eleven`, name: "Ona", gender: "Female", source: "ElevenLabs" },
  { id: `${WORKER_VOICE}roger`, name: "Roger", gender: "Male", source: "ElevenLabs" },
  { id: `${WORKER_VOICE}guillermo`, name: "Guillermo", gender: "Male", source: "ElevenLabs" },
];

/* v154: five Spanish (Spain) voices from ElevenLabs' library, chosen by ear
   for Mum-o-lingo and Dad-o-lingo and offered here too, after Elvira and
   Álvaro. Spoken on the same model with `es` pinned. Charged to this app's
   key as before; only the family apps send `account: "family"`. */
const SPANISH_ELEVEN_VOICES = [
  { id: `${WORKER_VOICE}monserrat`, name: "Monserrat", gender: "Female", source: "ElevenLabs" },
  { id: `${WORKER_VOICE}alfonso`, name: "Alfonso", gender: "Male", source: "ElevenLabs" },
  { id: `${WORKER_VOICE}borja`, name: "Borja", gender: "Male", source: "ElevenLabs" },
  { id: `${WORKER_VOICE}amparo`, name: "Amparo", gender: "Female", source: "ElevenLabs" },
  { id: `${WORKER_VOICE}immaculada`, name: "Immaculada", gender: "Female", source: "ElevenLabs" },
];

export const LANGUAGES = {
  "ca-ES": {
    name: "Català",
    englishName: "Catalan",
    voices: [
      { id: "ca-ES-JoanaNeural", name: "Joana", gender: "Female" },
      { id: "ca-ES-EnricNeural", name: "Enric", gender: "Male" },
      { id: "ca-ES-AlbaNeural", name: "Alba", gender: "Female" },
      ...ELEVEN_VOICES,
    ],
  },
  "es-ES": {
    name: "Español (España)",
    englishName: "Spanish (Spain)",
    voices: [
      { id: "es-ES-ElviraNeural", name: "Elvira", gender: "Female" },
      { id: "es-ES-AlvaroNeural", name: "Álvaro", gender: "Male" },
      ...SPANISH_ELEVEN_VOICES,
    ],
  },
  /* Italian is wired up on the same terms as the other two: a locale, its
     voices and nothing else. It is the one with no seed content, so it starts
     as an empty library you add cards to — Spanish has the six past-tense
     decks now, and everything downstream (decks, the assistant, scoring)
     already reads the language off the phrase either way. */
  "it-IT": {
    name: "Italiano",
    englishName: "Italian",
    voices: [
      { id: "it-IT-ElsaNeural", name: "Elsa", gender: "Female" },
      { id: "it-IT-DiegoNeural", name: "Diego", gender: "Male" },
      { id: "it-IT-IsabellaNeural", name: "Isabella", gender: "Female" },
    ],
  },
};
