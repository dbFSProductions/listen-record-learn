# Xerra — working notes

A Catalan pronunciation trainer, used every day by one person on one iPhone.
You hear a native model, record yourself, and the app shows where the two
differ. Around that core it has grown a message reader, a rehearsal chat, a
reader for podcasts, articles and books, grammar and vocabulary decks, and a
streak. The repo and the code say **Xerra**; everything the user sees — the
home header, the `<title>`, the manifest, the name under the home-screen icon —
says **fin·o·lingo** (since v145). Storage keys and cache names keep `xerra`.

`README.md` is for the person using the app. This file is for whoever is
working on it. It is deliberately short: the rules, the map, and an index.
The reasoning behind every feature is in `notes/` — read the relevant file
before changing that feature.

---

## Rules

These are not preferences. Each one is here because breaking it has already
cost the owner something.

1. **Work is not finished until it is merged to `main`.** The phone runs the
   GitHub Pages build of `main` and nothing else can be tested — a LAN address
   is not a secure context, so no microphone and no service worker. Open a pull
   request (use `.github/pull_request_template.md`), then **merge it**, then
   report. The exception is work asked for as a draft; say so and say what is
   missing.
2. **Bump both version strings on any change under `docs/`**: `VERSION` in
   `docs/js/version.js` (`vNNN`) and in `docs/sw.js` (`xerra-vNNN`). Read
   `main`'s values at the moment you merge and bump past them — two branches
   cut from the same base will otherwise pick the same number and the phone
   will keep the old bundle. A change that ships nothing to the phone (this
   file, `notes/`, `tools/`) needs no bump. A change to a file under
   `docs/vendor/` also bumps `VENDOR_CACHE` in `sw.js` (`xerra-vendor-vN`).
3. **Say the two version numbers** in the pull request and again when you
   report the work done. Settings → Version on the phone is checked against
   them.
4. **A new file under `docs/js/` must be added to `SHELL` in `docs/sw.js`**, or
   the app breaks offline.
5. **`docs/js/content.js` is generated.** Edit `content/SeedContent.swift`,
   run `python3 tools/gen-content.py`, commit both. See `notes/content.md`
   before changing or withdrawing a seed card: a card already on the phone is
   not changed by changing the source.
6. **The Worker is shared by three apps and deploys on merge.** Anything under
   `worker/**` merged to `main` is live on Cloudflare within a minute, for
   Xerra, Deb-o-lingo and Mum-o-lingo. Keep changes additive: a new endpoint
   or an optional field, never a reshaped payload. Run
   `sh worker/tools/run-tests.sh` first (CI runs it too and blocks the deploy
   on a failure).
7. **No build step, no `package.json`, no dependencies in the repo.** Vanilla
   ES modules loaded by the browser. That is why this deploys to a phone at
   all. Third-party code is vendored in `docs/vendor/` only when the platform
   lacks the thing.
8. **Never commit a key.** There is no Azure, Gemini, ElevenLabs or Replicate
   key in this repo or in CI, so anything touching those services is tested
   against fakes — say so plainly when reporting.
9. **Run the checks before merging**: `tools/checks/run.sh`. Add to them when
   you add a feature (see *Checking a change* below).
10. **Report honestly.** "Passes headless against a fake" is not "works on the
    phone". Name what was not tried.

---

## The map

```
docs/                 The PWA. GitHub Pages serves this folder from main.
  index.html          The shell. All UI is rendered from JS into #view.
  app.css             The one stylesheet.
  sw.js               Service worker: precache list (SHELL) and VERSION.
  js/                 See the table below.
  vendor/             Azure Speech SDK, jsPDF, fonts. Vendored on purpose.
worker/               Cloudflare Worker (src/index.js): every AI call, feeds,
                      and the non-Azure voices. tools/ holds its tests.
content/              SeedContent.swift: the seed phrases (Swift syntax — they
                      began in the native app, removed in v181).
tools/gen-content.py  SeedContent.swift → docs/js/content.js.
tools/checks/         Headless checks (Playwright). run.sh runs them all.
tools/split-app/      The script that split app.js, and how to reuse it in a fork.
notes/                Why things are the way they are. Indexed below.
```

### `docs/js/`

`app.js` was one 11,000-line file until v130. It is now the entry point and
one module per page. Older notes that say "in app.js" mean one of these.

| file | what is in it |
|---|---|
| `app.js` | Entry point. Boot (loads every store), `render()` — the dispatcher that picks a page from `state` — `goHome()`, and the one delegated click listener on `#view`. |
| `core.js` | Shared by everything: `view`, `state`, `player`, `esc`, `toast`, sheets, `foldCard`, `deckField`, `TILES` / `SECTIONS`, `pageHead`, `sayRow` (Listen / mic / Yours), `stopEverything`, `normaliseSentence`, `GOOD` / `OK`. **Imports no page module.** |
| `practice.js` | Home tiles, the Practice path and lessons, deck lists, search, `queueFor`, `startDeck`. |
| `drill.js` | The drill: `loadPhrase`, `renderDrill`, level two, road mode, quiet mode and its marking, the grammar gate, recording. |
| `score.js` | After an attempt: the score card, word chips, waveform and pitch canvases. |
| `phrase.js` | The phrase sheet, attempt history, the editor and its AI rebuild. |
| `add.js` | Add a phrase, Add a word. |
| `ask.js` | `cardChatPanel`: the ask box used by the drill, sheet, chat and reading page. |
| `replies.js` | "You might hear back": showing, fetching and keeping replies. |
| `phonemes.js` | The sound cues on a word chip, read off the spelling (Catalan) or Azure's phoneme names. |
| `pictures.js` | Vocab mnemonics: picture block, gender cue, drawings, the picture prompts. |
| `voices.js` | `sayAloud`, the read-aloud row with Stop, the voice select, the no-sound toast. |
| `quick.js` | Real life (key `quick`): the ask box, the message box, Record / Upload a voice note. |
| `message.js` | The reading page for a message, article, story or book page: glosses, the gist gate, quiz, keep, reply, voice note. |
| `reader.js` | Listen & read: feeds, folds, the story card, Viquipèdia. |
| `story-page.js` | The hand-written stories page and the shared quiz component. |
| `books.js` | Pasted and imported books, words looked up across pages. |
| `chat.js` | Chat (key `xerrada`): scenes, starter, the conversation. |
| `about.js` | About me: the interview and the cards it writes. |
| `streak.js` | The study clock, flame, strip and streak page. |
| `match.js` | Match, the pairs game behind its home square. |
| `sentences.js` | Build, the sentence game behind its home square: frames × nouns (Catalan, Spanish) and sentences from the decks; *Now say it* once built. |
| `build.js` | Build over a page of a book: its sentences from `/book-build`, put back together before reading. |
| `deck-manager.js` | Settings → Decks, and the print page. |
| `settings.js` | Settings and its panels. |
| `store.js` | All persisted data and its rules: `library`, `settings`, `messages`, `chats`, `books`, `streak`, `LANGUAGES`, `ASPECTS`, voices, review, IndexedDB. |
| `speech.js` | Azure: synthesis, scoring, transcription (`transcribe`, `listen`), retry. |
| `audio.js` | Recorder, Player, waveform and pitch analysis, resampling to 16 kHz. Shared with the forks. |
| `card-assistant.js` | The client for every Worker endpoint. |
| `epub.js` | EPUB import, nothing vendored. |
| `print-pdf.js` | The print sheet as a PDF. Loaded on demand; not in `SHELL`. |
| `stories.js` | The ten hand-written stories (content, not generated). |
| `content.js` | **Generated** seed phrases. |
| `version.js` | `VERSION`. |

To find where something lives: `grep -n "function name" docs/js/*.js`.

---

## How the app is put together

- **One render loop.** `state` (in `core.js`) says where you are; `render()`
  (in `app.js`) reads it and calls one `renderX()`, which replaces
  `view.innerHTML` and wires its own listeners. To navigate: set `state`,
  call `render()`.
- **`state.section`** is which tile you are behind (`null` is the home tiles;
  keys are `decks`, `vocab`, `quick`, `grammar`, `reader`, `xerrada`,
  `phrases`, `streak`, `match`, `sentences`). `state.deck` set means the drill is showing.
  `state.message`, `state.chat`, `state.story`, `state.book`,
  `state.bookPage`, `state.about` are pages open behind a tile.
- **Tile titles are not keys.** *Practice* is key `decks`, *Real life* is
  `quick`, *Chat* is `xerrada`, *Build* is `sentences`. Titles come from `TILE_BY_KEY`; never match on
  them.
- **A deck is only a name** — the string on `phrase.deck`. `Family · Deck`
  groups decks into a family. Which tile a deck sits behind is
  `sectionOf(deck)` in `store.js`; anything unclaimed is Practice.
- **Cards made by features are ordinary cards** in ordinary decks (Quick,
  Missatges, Xerrades, Lectures, Llibres, About me). No flags, no special
  kinds. That is what makes them drill, export and edit for free.
- **Storage** is `localStorage` for JSON (`xerra.*` keys) and IndexedDB for
  blobs (audio, drawings, book text, glosses). Export / import in Settings is
  the only backup: if you add persisted data, add it to both.
- **Three languages** (`ca-ES`, `es-ES`, `it-IT`) in `LANGUAGES`. Every list
  filters on `phrase.language`.

---

## Things that have already bitten — check these first

- **`hidden` loses to `display`.** Any element whose CSS sets `display: flex`,
  `inline-flex` or `block` needs its own `[hidden] { display: none }` rule.
  This has broken the app several times, once by leaving an invisible sheet
  swallowing every tap.
- **Never add a listener to `view` inside a render function.** `view` is never
  replaced, so the listener multiplies on every visit. Listeners go on
  elements the render just created, or in the one delegated listener in
  `app.js`.
- **The drill holds phrase objects, not ids.** Changing a phrase the drill may
  be showing must mutate it in place (`library.keepNote`, `setReplies`,
  `moveToDeck`, `setPicture`, `toggleFavourite`). `library.update` replaces
  the object and leaves the drill showing the old one.
- **Do not call `render()` to update something small in the drill or on a
  page with unsaved input.** It throws away the attempt or the text on
  screen. Repaint the one element instead.
- **A value another module must change goes on `state`.** An imported `let`
  is read-only; that is why the recorder is `state.recorder`.
- **`core.js` must not import a page module.** Page modules import each other
  freely (cycles are fine for functions called later), but a top-level
  `const` that needs another module's `const` at load time will throw
  "Cannot access before initialization" unless that other module is `core.js`
  or a non-page module. The smoke check catches this at boot.
- **Language is a locale string** (`"ca-ES"`), not the `LANGUAGES[...]` entry.
  Seven Listen buttons once passed the object and silently did nothing.
- **A phrase with the wrong `language` is invisible, not lost.** Check that
  before assuming a save failed.
- **"Did the user write this?" cannot be answered by "is it non-empty"** on a
  field the app also writes to. Remember what the app wrote and compare.
- **Stale service worker.** "My change didn't apply" is nearly always this:
  both version strings bumped? The checks run with the worker blocked.
- **Anything added to the drill card or the reading page must pick a side of
  the gate.** While a question stands (level two, quiet mode, the gist box on
  a message) nothing that gives the answer may show — including Listen, notes,
  replies and the ask box.
- **iOS only.** Chromium is where the checks run, not where the app lives.
  Safari cannot encode WebP, will not autoplay an audio element that has not
  played inside a tap, draws native selects its own way, and has no in-page
  speech recognition. Do not "fix" an iOS workaround on the evidence of a
  desktop browser.
- **A control that exists is not a control that can be found.** For anything
  visual, take a screenshot in the check and look at it.

---

## Design decisions to keep

Each has a full argument in `notes/`. Do not reverse one without reading it.

- **The score is the weakest word in the attempt**, not any Azure aggregate
  (`attemptScore` in `store.js`). `notes/drill.md`.
- **Only spoken attempts count.** Nothing typed in quiet mode, no practice
  go in the chat and no round of Match is filed as an attempt. Level two (four good goes) and
  Review (spaced repetition read off the attempts) depend on it.
- **A miss steps a card back, it does not reset it**, and a card missed
  three days running rests a week. `notes/drill.md`.
- **Review never deals the same ten twice running**: a card shown and not
  said is put aside three days, and a session is topped up to ten.
- **Review varies the task, never the card's level.** A due card is asked as
  its level has it, by ear, or from one of its replies (`reviewTask` in
  `drill.js`); every way ends in a spoken attempt filed as it always was.
  Only in Review, and not in road or quiet mode. `notes/drill.md`.
- **The answer is withheld until you commit**: the phrase at level two, the
  sentence behind the grammar gate, the English of a message, the transcript
  of a voice note.
- **Transcription and recognition steps fill a box; they do not act.** Audio
  is written into the message box for you to correct, then *Read it* is the
  one way a message is read.
- **Big Worker outputs get their own endpoint** with their own timeout. Card
  generation (`/complete-card`) must stay small and fast.
- **Nothing is fetched or generated unasked** that costs money or attention:
  no drawing, gloss or prefetch until the user taps.
- **Real life is never kept waiting**: it always speaks in the language's
  default Azure voice.
- **A voice is only a string id**; `say:` prefixes the ones the Worker speaks.
  `voiceFor` in `store.js` is the one place that decides who says what, and
  `spokenText` the one place that decides what they are given to say.
- **Write a probe against the real service before trusting a request shape
  written from documentation**, and believe your own caveats. Two features
  shipped on a guess and were withdrawn.

---

## Running and checking

```bash
cd docs && python3 -m http.server 8791 --bind 127.0.0.1   # then http://127.0.0.1:8791
tools/checks/run.sh            # every headless check; serves docs/ itself
tools/checks/run.sh smoke      # one of them
sh worker/tools/run-tests.sh   # the Worker, stubbed
python3 tools/gen-content.py   # after editing SeedContent.swift
```

`tools/checks/` needs Playwright installed globally (it is not a repo
dependency); `run.sh` sets `NODE_PATH` to the global npm root. On this Mac
(macOS 12) pin it: `npm install -g playwright@1.49.1`, which drives Chromium
build 1148 (Chromium 131). Newer Playwrights bring a Chromium that will not
launch on macOS 12 ("browser has been closed" at launch). If the browser is
missing, `npx playwright@1.49.1 install chromium`.

- `smoke.js` opens every page and fails on any console error. Run it after
  every change — a missing import shows up here.
- `drill.js` records with a fake microphone and is scored by a fake Azure.
- `voice-note.js` covers audio in, text out.
- `review-tasks.js` steers `Math.random` to ask a due card each of Review's
  three ways; `match.js` plays two rounds of Match; `sentences.js` checks
  the articles Build's frames make and plays a round of it.
- `review-first.js`: seed cards queued to open Review.
- `drill-say.js`: the drill's *Now say it* panel under the sentence — Listen, mic, Yours, the score, then Next, then the rest.
- `quant.js`: the how-much gate — the ladder, near and far verdicts.
- `phone-voice.js`: the phone voice marker, offline and with a clip.
- `vocab-basics.js`: the days, months and numbers decks arrive and are queued;
  `alphabet.js` the same for L'alfabet.
- `book-build.js`: Build over a pasted book page, against a stubbed Worker.
- `pitch-quiet.js`: a quiet take still draws the blue intonation line.
- `quick-where.js`: Real life's two boxes; the place goes as `situation` and stays.
- `quick-fast.js`: Real life's phrase first, notes after, Listen made in advance.
- `quick-send.js`: the place cleared on leaving, Send to Spanish.
- `quick-practice.js`: Send to practice list, on both language sides.
- `eleven-voices.js`: the ElevenLabs voices in Settings' select, and Ona's key.
- `spanish-voices.js`: the Spanish ElevenLabs voices in Settings, sent
  without `account`.
- `app-icon.js`: the home-screen and manifest icons are the crest, square and opaque.
- `review-ladder.js` plants attempt histories and reads `reviewOf` back:
  step back, rest, and the shuffled session. `review-fresh.js`: put aside,
  the top-up, the day's ten and *Review done for today*.
- `coaching-and-kept.js`: the word-chip sound cues, NoMatch vs a network
  failure, Practise the cards kept from a message. `weak-and-retire.js`:
  Weak spots, retiring from Review, the Daily Review size.
- `say-as.js`: what text reaches the synthesiser and the phone voice under a
  Say it as rule, the cache, the panel, the backup.
- `review-fixes.js`: v181's fixes from the code reviews — offline download,
  restore, failed saves, the PDF at boot, the mic, the picture hint, the
  streak, Add a word.
- `review-followup.js`: v182's — restore against Chromium's real storage
  quota, a take finished after Next, delete with a refused write, the
  download count.
- `limits-and-decks.js`: the count under a long message and the refusal
  to send it; deleting a deck in one write, and nothing on a refused one.
- `backup-tag.js`: a backup names its app; a sister app's is refused.
- `history-limit.js`: five goes a phrase, the same level and Review as the
  whole history gives, and a full phone rescued. `restore-and-pages.js`: an old
  backup keeps newer decks, damaged cards, book pages past sixty, saving
  frozen after a failed restore.
- `leftover-audio.js`: a recording no go points at goes after thirty days, and
  not if its go comes back first.
- `take-order.js`: an older take finishing late leaves the newer on screen.
- `drill-fixes.js`, `small-fixes.js`: v189's fixes from the December 2026
  review — the Record button mid-take, quiet typing, Back in Review, silent
  goes; sound and answers after leaving a page, the chat's two mics, feeds by
  language, EPUB fonts, two-tap deletes, the twice-listed Castells cards.
- `ui-refresh.js`: v186 Warm Mediterranean & Tactile refresh — vendored fonts
  loaded, distinct light/dark surfaces, no horizontal overflow, `START`
  callout clears the unit banner, nested decks step down visually.
- `lib.js` has the helpers: `open()` (a fresh phone-sized page, service worker
  blocked, settings seeded), `stubWorker()` (answer the card assistant),
  `fakeAzure` (a stand-in Speech SDK; `__sdk.once` steers scoring), `toneWav()`, `tally()`.

**When you add or change a feature, add a check for it** as
`tools/checks/<feature>.js`, in the shape of the existing ones. The
assertions written for older features are listed in prose in
`notes/checks-history.md`; turn the relevant list into a script when you
next touch that feature.

To test the Worker's promise that the sister apps' prompts are unchanged:
`git show origin/main:worker/src/index.js > /tmp/before.js && BEFORE=/tmp/before.js sh worker/tools/run-tests.sh`.

---

## The forks

`deb-o-lingo` and `mum-o-lingo` are sister apps in their own repos (Spanish).
Changes are made here first and ported afterwards. They share this Worker,
`audio.js`, and the shape of `speech.js`, `store.js` and `card-assistant.js`;
their `app.js` is still one file and has long since diverged. This session can
only reach this repo. See `notes/project.md`. The v130 module split has not
been done in them; `tools/split-app/PORTING.md` is how, with the tool that did
it here.

---

## Notes index

Read the file before changing the feature. Each is the history and reasoning
as it was written at the time, newest additions at the end.

| file | read it before touching |
|---|---|
| `notes/project.md` | The `main` rule, the two apps, forks, palette, versions, storage — the long form of this file. |
| `notes/home-and-navigation.md` | Tiles, the Practice path, colours, page heads, search, Settings' gear. |
| `notes/drill.md` | The drill card, road mode, quiet mode, replies, ask panel, level two, Review, scoring. |
| `notes/grammar.md` | The shape gate: past, future, conditional, subjunctive, pronouns, how much. |
| `notes/vocab-pictures.md` | Paraules, mnemonics, drawings, gender colours. |
| `notes/decks.md` | Deck rows, families, the deck manager, the deck field, printing. |
| `notes/add-and-edit.md` | Add a phrase / word, the review step, the editor, deleting. |
| `notes/real-life.md` | Quick, the message reader, audio in / text out, voice notes. |
| `notes/chat.md` | The rehearsal chat. |
| `notes/reader-and-books.md` | Feeds, Viquipèdia, books, EPUB import, stories, the page quiz. |
| `notes/about-me.md` | The interview and its deck. |
| `notes/streak.md` | The streak. |
| `notes/voices.md` | Every voice provider tried, the mix, per-voice length caps, Azure 1006. |
| `notes/audio.md` | Playback levelling, the resampler, padding, trimming, iOS audio, the scorer check. |
| `notes/worker.md` | Endpoints, model chains, timeouts, Replicate, quota errors. |
| `notes/content.md` | Seed content generation, retiring and fixing seed cards, languages. |
| `notes/checks-history.md` | What each feature was asserted on when it shipped. |
| `notes/state-2026-09.md` | A snapshot of everything built up to v129. |
| `notes/reviews/` | Outside code reviews, and what was fixed or declined from each. |

**Keep this file short.** When you finish a piece of work, add the reasoning
to the end of the right `notes/` file and, only if a rule, the map or the
state below changed, update this one.

---

## State

- **v191 / `xerra-v191`** — `js/version.js` first, `sw.js` second.
  (`VENDOR_CACHE`: `xerra-vendor-v2`.)
- Home is ten tiles: Practice, Vocab, Real life, Grammar, Listen & read,
  Chat, Match, Build, About me, All Phrases; plus the Review strip, the
  flame in the header, search, and the gear to Settings.
- 601 seed phrases: 488 Catalan in forty-six decks, 113 Spanish in fourteen.
  Italian starts empty.
- Azure (key on the phone) does voices, scoring and transcription. The Worker
  does every AI call, feeds, and the ElevenLabs voice (Guillermo).
- v130 was a refactor with no intended change in behaviour: `app.js` split
  into modules, the switched-off screenshot upload removed (app and Worker),
  checks moved into `tools/checks/`, Worker tests run before each deploy, and
  these notes reorganised.
- v131 added two things against boredom in revision: Review asks each card
  one of three ways, and Match was ported from Deb-o-lingo (without her
  prizes).
- v132: Match has Read / Listen and says a card when picked; the service
  worker precaches `?v=VERSION` past stale copies.
- v133: in Review a miss steps a card back two rungs rather than to one
  day, a card missed three days running rests a week, and the session is
  shuffled (`reviewOf` in `store.js`, `queueFor` in `practice.js`).
- v134: reviews fall due by calendar day (midnight of the last attempt's
  day plus the interval), not to the minute.
- v135: a card shown in Review and not said (quiet mode, Next) is put aside
  three days instead of staying due; a session is topped up to ten with
  met, then new cards.
- v136: the Nadal deck (25 Christmas small-talk cards). Seed cards listed
  in `SEED_REVIEW_FIRST` are queued to open Review when they arrive on an
  existing phone (`library.first`); ten of Nadal's are.
- v137: after an attempt, Next and History sit between the score card and
  Compare, not below Compare.
- v138: Build, ported from Deb-o-lingo, over a page of a book — a warm-up
  card above the text; the page's sentences come from `/book-build` once and
  are cached on its gloss. `notes/reader-and-books.md`.
- v139: *Ten different ones* removed. The day's review is ten; cards done
  in Review today come off it, and at ten the strip says *Review done for
  today* (`library.reviewedToday`). `notes/drill.md`.
- v140: once the ten are done, neither the strip nor the path's Review
  node gives the backlog count.
- v141: days, months and numbers — five more Paraules decks (48 cards,
  focusNotes, no mnemonics); ten queued to open Review.
  `notes/vocab-pictures.md`.
- v142: when Listen will be the phone's own voice (no key, no connection),
  the drill's Listen button says *phone voice*; read-alouds toast it.
- v143: Quant, the how-much scale (gens … moltíssim) on the Grammar gate —
  three decks, 33 cards, one rung off is near. `notes/grammar.md`.
- v144: the home-screen icon (apple-touch-icon and the manifest's) is the
  crest on white. `notes/home-and-navigation.md`.
- v145: the app's visible name (home screen, manifest, `<title>`) is
  fin·o·lingo; storage keys and cache names keep `xerra`.
- v146: the icons renamed `crest-*.png` so no cache serves the old one; an
  icon that changes gets a new file name.
- v147: the Review strip is always on home (with nothing due it offers the
  top-up: *Nothing due · 10 to keep your hand in*); the streak strip is gone,
  leaving the flame and count in the header.
- v148: the drill's dock — Listen, Record and Next fixed to the foot of the
  screen, the score above them after a go (not in road or quiet mode). The
  phrases-ready line left home for Settings → Language. `notes/drill.md`.
- v149: the dock is one slim row — after a go a small score dial at its
  left, the verdict only in the page, Next the one filled button, no hint.
- v150: the score circle is always in the dock (empty until scored, then
  its arc fills), so the row never shifts.
- v151: five Catalan ElevenLabs voices — Joan, Martina, Núria, Ona
  (`say:ona-eleven`, since `say:ona` is the retired Matxa one) and Roger —
  before Guillermo. `notes/voices.md`.
- v152: the blue intonation line draws on quiet takes — the pitch tracker's
  loudness gate is relative to the clip, not fixed. `notes/audio.md`.
- v153: Real life asks for a phrase with two boxes — *What do you want to
  say?* and *Where are you?*; the place goes as `situation`.
  `notes/real-life.md`.
- v154: five Spanish ElevenLabs voices (Monserrat, Alfonso, Borja, Amparo,
  Immaculada) after Elvira and Álvaro. `/speak` takes `account: "family"`,
  sent by Mum's and Dad's apps and charged to `ELEVENLABS_API_KEY_FAMILY`,
  never to the main key. `notes/voices.md`.
- v155: L'alfabet — a Paraules deck of the letter names (28, with ç and
  l·l); ten queued to open Review. `notes/vocab-pictures.md`.
- v156: Real life is faster — `/quick-phrase` (fast model) puts the
  phrase on screen, `/quick-notes` (main model) fills the notes in after,
  and Listen's audio is made as soon as the phrase lands.
  `notes/real-life.md`.
- v157: Real life's *Where are you?* lasts one visit (cleared on leaving
  the page, or after fifteen minutes away); *Send to Spanish* asks the same
  question in Spanish and keeps it on the Spanish side (and back).
  `notes/real-life.md`.
- v158: *Send to practice list* on a Real life answer (and the Spanish
  card under it) moves it from Quick to My phrases, in Practice on its own
  language side. `notes/real-life.md`.
- v159: a batch from another agent, reviewed and fixed — a NoMatch go
  doesn't count (a network failure still does), the next card's Azure audio
  made in advance, Weak spots, retire from Review, Daily Review size (5/10/15),
  sound cues on a word chip, Practise the cards you kept, a vendor cache in
  the service worker, and client bug fixes. `notes/drill.md`.
- v160: Settings → *Say it as* — words the voices (Azure included) get
  wrong and the spelling they are given instead; never the card's or the
  scorer's text. `notes/voices.md`.
- v161: the alphabet deck is spoken as letters — the voice is given `g` for
  *ge*, `b alta` for *be alta* (`spokenFor` in `store.js`); the card and the
  scorer keep the name. `notes/voices.md`.
- v162: the Review strip never gives the backlog (*· N more waiting* is
  gone before the ten as well as after); it says only what Start starts.
  `notes/drill.md`.
- v163: L'alfabet is said by Azure only — the mix dealt d, h, j, l, m to
  ElevenLabs voices, which mangle a bare letter. `notes/voices.md`.
- v164: *ve baixa* given `v`, *doble ve* `w` (Azure says the whole name
  of a bare v), and *ema* left as a word (a bare m is *eme*).
- v165: the W card is *ve doble* (was *doble ve*), renamed on the phone
  by `SEED_REPLACEMENTS` with its attempts.
- v166: Build, Deb-o-lingo's sentence game, as a home square — eight
  frames × hand-picked nouns in Catalan (el / la / l', al / a la / a l')
  and in Spanish; none in Italian yet. Match left its strip for a square
  beside it, so the grid is ten. `notes/home-and-navigation.md`.
- v167: Build's solved line has *Now say it* — Listen, the mic, Yours,
  scored with a key, never filed; half of each round is sentences from the
  decks (three to seven words, the card's English the prompt).
- v168: Build's word chips say their word when tapped (again for slow).
- v169: the drill's dock is gone; Build's *Now say it* panel sits in the
  card under the sentence (Listen, mic, Yours, the score and chips), Next
  under it, everything else below. `notes/drill.md`.
- v170: Settings opens on Version (Running / Installed / Check for an
  update), the one part of it used daily.
- v171: a word chip in the drill's panel says its word when tapped (again
  for slow), as Build's do.
- v172: the panel is never blank after a go — with no score it says why
  (no Azure key on the phone, or the engine's failure).
- v173: the panel's Listen is filled green and wider than Yours; Compare
  has Model and You side by side, to A/B without scrolling up.
- v174: in the panel a word is heard one way, its chip — no ▸ row under
  the weakest word, no play pair in the sounds box; the dial's track shows.
- v175: Yours matches Listen — same size, filled blue, faded until a take.
- v176: one *Now say it* row for Build and the drill — `sayRow` in
  `core.js`, `.say-box` in `app.css`; each keeps its own ids.
- v177: Real life asks *Where are you?* first, *What do you want to say?*
  under it.
- v178: Back beside Next in the drill from the second card (every mode);
  it reloads the card before, fresh.
- v179: a word Azure heard that is not in the phrase (an Insertion) is no
  longer a chip or a score — `words` is the phrase's, `extra` the rest,
  shown as *Also heard*. `notes/drill.md`.
- v180: a wrong grammar-gate pick says *The answer: «It would»* and *You
  picked «It will»*, in the buttons' own words. `notes/grammar.md`.
- v181: the native Swift app removed (seed phrases now `content/`), and the
  fixes taken from two outside code reviews of v180 — offline download is
  Azure-only, restore is checked and all-or-nothing with a counts sheet,
  failed saves are toasted, `print-pdf.js` loads on the print page only, a
  second tap on Record no longer leaks the mic, the level-two picture hint
  withholds the word, the streak passes 400 days. `notes/reviews/README.md`.
- v182: Codex's follow-up of v181 — restore rolls back under the real
  quota, a take finished after Next stays with its card, delete keeps audio
  if the list wasn't saved, EPUBs match on every page, Back beats a loading
  book page. `notes/reviews/README.md`.
- v183: a typed box the Worker reads only so much of shows a count and
  refuses to send more (`limitField`, `WORKER_LIMITS`); a deck is deleted in
  one write, all or nothing. `notes/reviews/README.md`.
- v184: a backup says which app wrote it (`app: "xerra"`, `format: 1`);
  one from a sister app is refused, and an untagged one is restored only
  after the sheet says it can't tell (Codex, on the forks' port).
  `notes/reviews/README.md`.
- v185: a take that finishes after a newer take has started is filed and
  scored but never replaces the newer one on screen (`takeSeq` in
  `drill.js`). `notes/reviews/README.md`.
- v186: Warm Mediterranean & Tactile UI refresh — warm paper/charcoal
  canvas, sunlit palette, Plus Jakarta Sans + Fraunces vendored fonts,
  distinct Listen/Record/Yours/Next drill studio, elevated nested child
  decks, cleared `START` callout, single-row drill topbar, and porting notes
  for `deb-o-lingo` and `mum-o-lingo`. `notes/project.md`.
- v189: the drill and smaller bugs from the December 2026 review of v185.
  The Record button is painted from the recorder; audio that arrives after you
  leave a page is dropped (`soundTicket`); a message's answer is not.
  `notes/drill.md`, `notes/voices.md`.
- v190: the newest five goes of each phrase are kept, older ones folded into
  `library.past` so levels and Review don't change; a restore keeps decks newer
  than the backup (format 2); pasted book pages have no cap. `notes/project.md`.
- v191: recordings no go has pointed at for thirty days are deleted
  (`library.sweepRecordings`). `notes/project.md`.
- Not built: shadowing along with continuous speech. A tap on Record before
  the model audio has loaded used to be lost to a re-render; v159 repaints in
  place instead, not yet confirmed on the phone.
