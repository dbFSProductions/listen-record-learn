# The drill, scoring, levels and review

What sits where, road and quiet modes, replies, the ask panel, level two, Review, and why the score is the weakest word.

> **How to read this.** These are the working notes written as each feature was built and reported on from the phone — the *why*, not the *what*. The code is the truth about what the app does now. Notes written before v130 say `app.js` for code that now lives in a page module; the map in `CLAUDE.md` says which. Add new history to the end of the right file here, not to `CLAUDE.md`.

---

### What sits where in the drill

The card carries the phrase, its translation and the `focusNote` — and nothing
else. The topbar carries the progress pill, the star, the road-mode switch and
Edit. Situation and usage note render *below* the record button, in their own
card via `drillContext()`: they are reference material, and between the phrase
and the record button is the worst place for them. The `focusNote` stays on the
card deliberately, because it is the one thing you want in front of you in the
moment before you speak.

Two gates carry over from when they lived on the card: nothing shows while
`showTranslation` is off (a situation can hand you the meaning you asked to
hide), and the usage note stays out entirely while a level-two question is
standing — the situation alone is the clue.

Deb-o-lingo's drill card has never shown situation or usage, so there is
nothing to keep in step here.

#### Next under the score, and the rest folded

Reported from the phone, after the tiles: *"When practicing I find I am
scrolling a lot. I never use the listen again button (the listen button is
right there). The model waveform is only occasionally useful and I don't
know what the intonation thing tells me about how to improve. The score is
useful and an occasional drill down into what word I am getting wrong. I
rarely listen to myself or the slow version. The what they might say back
and ask sections are amazing but even if I don't use them I still have to
scroll past them to get to Next."* What an attempt puts on the screen now,
top to bottom: the score card, then **Compare**, then History and Next, and
only then the situation, the replies, the kept notes and the ask box.

- **Listen again is gone.** It played the model exactly as Listen does, two
  inches up. `#play-model` no longer exists.
- **The score card is the dial, the verdict and the weakest word**, named in
  the head. The chips, the sub-scores and *Heard:* wait behind **Word by
  word** (`#word-details`), a native `<details>` inside the card, shut by
  default and remembered in `settings.folds` as `drill:words`.
- **Compare** (`#compare-details`) holds *Play what you said* (`#play-you`),
  both waveforms, the timing note and the intonation plot, shut by default
  and remembered as `drill:compare`. `wireComparison` redraws the canvases
  on toggle, since `prepare` declines to draw at zero width; `drawCanvases`
  on render still covers a fold that opens remembered. The intonation note
  now says what to do with the two lines. Slow stays beside Listen: there it
  costs no scrolling.
- **Next and History sit under the score and above the reference cards.**
  Before an attempt that puts them under the record button, which is fine.
  Road mode is unchanged in shape: You in the open, no folds, Next full
  width.
- **`.fold-details`** is the summary styling for a native `<details>` used
  as a fold; the `.card-fold` button-and-body shape is for lists that are
  repainted in place, which nothing in the drill is.

Worth asserting, with `Recorder` stubbed through a route on `js/audio.js`
and `scoring.score` on `js/speech.js` returning two words at 92 and 71:
before an attempt `#next` precedes `.drill-context` (where there is one),
`#drill-get-replies` and `#drill-chat` and there is no `#compare-details`;
after one there is no `#play-model` and no button reading *Listen again*,
`.dial-value` reads 71 with *“dia”* named in `.score-head`, `.score-head`
precedes `#compare-details`, both folds are shut with `#play-you`,
`#wave-model`, `#wave-you` and `#pitch` inside Compare and two `.chip`s and
the `.subscores` inside Word by word, and `#next` sits after `.dial-value`
and before the reference cards; opening Compare gives `#wave-you` a width
and writes `drill:compare`, a chip opens its `.phoneme`s and writes
`drill:words`, and on the next card Compare opens as remembered with the
waveform drawn; road mode keeps `#play-you` and has neither fold.

#### Hear the one word, and a plot that says what it means

Two things asked together from the phone: *"one word in the sentence is
marking me down so I just want to hear that word to get it right next time"*,
and *"what does the intonation bit tell me? How can I use it to get better.
The explanation makes little sense."*

- **The weakest word gets a play button beside its name**, on the score card
  where the number points at it, and every chip's sound box gets **Hear** and
  **Slow** — the drill's two speeds, one word at a time. `wordSayRow` prints
  them and `wireWordSay` plays them; the box is repainted on each chip tap, so
  it is wired again each time. The word is *synthesised on its own*, not cut
  out of the model clip: Azure's word timings describe your recording, and
  the model's are never returned. It goes through `sayAloud` with
  `voiceFor(phrase)` named explicitly — with the mix on, a bare word would
  hash to a voice of its own and the card would stop sounding like itself —
  and is cached like any line, so the second tap is free. A word said alone
  is its full form; `Em` before `pot` sounds a touch fuller here than in the
  sentence, which is a fair thing to copy from. A chip Azure gave no sounds
  for still offers the two buttons: hearing it is the point of tapping it.
  Road mode's bare card has none of this, on the far side of the reveal with
  the chips. The fold's sub reads *Tap a word to hear it and see its sounds*.
- **The intonation plot has a legend, a verdict and a note that says what to
  do.** It had none of the first two, and green-against-blue meant nothing
  without the wave labels above. `melodySummary` is `timingSummary`'s
  counterpart for the tune: `contourShape` reads two things off each
  contour in the same relative semitones the plot draws — how far it moves
  (10th to 90th percentile) and which way its end goes (the last fifth of
  the voiced frames against the fifth before, ±1.5 semitones) — and the line
  under the plot says whether you are flatter than the model, and whether
  the phrase ends the way the model's does, with *let the last word drop* or
  *lift the last word* where they differ. Never a number: the audio page is
  a comparison, not a score, and a number invented here would sit beside
  real ones. Null unless both clips have twelve voiced frames and the model
  moves at all. The note under it was cut to what a learner can act on —
  which line is whose, why the dashed line is there, hum the model's tune
  without the words, and the one Catalan fact that matters: statements fall
  at the end, yes/no questions climb.

Worth asserting, with `Recorder`, `analyse`, `scoring.score` and
`speech.modelAudio` stubbed (22): no `[data-say-word]` before an attempt; a
54 on the first word puts one button in `.score-head` carrying that word and
no `[data-rate]`; tapping it makes one `modelAudio` call with the word alone
and `voice` equal to `voiceFor(card)`; a chip's `#phoneme-detail` carries two
`[data-say-word]`, Slow asks for the same word in the same voice and sets
`playbackRate` 0.65, and a chip with no phonemes still offers both;
`.pitch-legend` names Model and You; a flat take against a falling model
reads *flatter* and *falls at the end and yours stays level — let the last
word drop*, the same shape reads *about as much* and *Both fall at the end*;
road mode has neither `[data-say-word]` nor `#melody-note`; and no console
errors. Both would port to the forks whole — the drill's score card and the
comparison are shared, and neither touches the Worker.

### Road mode: the drill with the reading taken off it

The drill is mostly writing, and some of the practice this app gets happens
where writing is no use — walking, driving, washing up. The phrase, its
translation, the `focusNote`, the
situation, the replies, the kept notes, the waveforms, the word chips: all of
it is either text or a picture, and none of it survives a pocket. Road mode is
the same drill with everything you cannot use without looking taken off it,
leaving the four things you can: **Listen** (with Slow beside it — the same
act at another speed, and the only other way to hear it slowly is to leave the
mode), the record button, **You**, and the score.

- **One flag, read in one place.** `roadNow()` is `settings.roadMode &&
  !state.roadRevealed`, and everything that hides asks it. There is
  deliberately no second renderer: a `renderRoadDrill` would be a copy of
  `renderDrill` that drifts, and the first thing to drift would be the level-two
  gates, which are the ones that matter.
- **The mode is a setting; the reveal is per card.** `settings.roadMode` is how
  you are practising for the whole walk and rides in the topbar and in
  Settings; `state.roadRevealed` is "show me *this* one anyway" and resets in
  `loadPhrase`, so one look at a card you keep failing doesn't quietly end the
  mode. `Show the phrase` sits *under the score*, because that is the moment
  you want it, and what comes back is the whole card — text, notes, replies,
  Edit, waveforms, chips — not a peek at the phrase.
- **Level two cannot stand in it, and that is a real constraint rather than a
  simplification.** A level-two question *is* the translation printed on the
  screen, and its answer is the model audio — which road mode's Listen button
  plays. So `loadPhrase` doesn't set `recall` while road mode is on, and the
  topbar toggle clears a standing question when you switch mid-card (only
  before an attempt: once you have recorded, the attempt has already been filed
  as the kind of go it was). Nothing is written to the phrase, so its question
  is waiting when the mode is over.
- **What road mode drops from the score is what spells the phrase.** The dial
  and its one-line verdict stay; the word chips, the weakest-word line and
  `Heard:` all print what you were supposed to be saying, so they are on the far
  side of the reveal with the card. The sub-scores go too — they are the
  aggregates this file spends a section arguing not to be judged by, which is
  not what a glance is for. `scoreDial` was pulled out of `renderScore` so both
  shapes draw the same dial.
- **The waveforms and the pitch line go, and the pacing note goes with them.**
  It reads as feedback that could stay, but it lives on the wave card because
  it is a caption to that drawing.
- **Edit and History go; the star stays.** Both of those open a screenful of
  small print. Starring is one tap, reveals nothing, and mid-drill starring is
  exactly the thing you want on a walk — you have just failed a phrase four
  times. Next takes the whole width with History gone, which is the point:
  a bigger target for a moving thumb.
- **The targets grow and nothing else moves.** `.road` on the view scales the
  buttons and the record circle; the layout is the same drill with things
  missing, not a second screen with its own geometry.
- **The switch is gold.** It is the one strong colour in the palette not
  already doing a job in the drill — green is the primary and the record
  button, blue is You, purple is the level-two badge, red is recording. White
  does not sit on gold, so its lettering is dark on both grounds.

Deb-o-lingo does not have this. It would port — the flag, the gates and the
CSS are all drill-local — but its drill card has never carried the situation or
the usage note, so half of what road mode is for taking off is not there.

### Quiet mode: the drill with the speaking taken off it

Road mode's mirror, and the other half of one question — *which channels have
you got?* On the road you can speak but not look. In a train, an office, or a
room with someone asleep in it you can look but not speak. So quiet mode keeps
everything you can read and replaces the record button with a box you write the
answer into.

- **One flag, and the two modes cannot both be on.** `quietNow()` is
  `settings.quietMode && !settings.roadMode`, so a settings blob carrying both
  (an old export, a half-finished write) drills as road mode rather than as
  some half-and-half screen with a record button and a text box on it. Both
  toggles clear the other when they are switched on, in the topbar and in
  Settings. As with road mode there is no second renderer.
- **It makes *every* card a question, and that is the whole of what it adds to
  the level-two machinery.** Typing a phrase that is printed on the screen is
  copying, so the phrase is withheld at level one too — the English goes where
  it goes at level two, and the card comes back when you have committed to an
  answer. `questioned` is `asking || typing`, and everything that already
  waited for a level-two answer waits for a typed one for exactly the same
  reason, so the two are read as one flag from there down.
- **Level two is the one thing road mode had to refuse and this one doesn't.**
  A level-two question *is* a written question, so quiet mode can ask it —
  `loadPhrase` needs no `!settings.quietMode` beside its `!settings.roadMode`.
  What still holds is that the model audio is the answer: `asking` withholds
  Listen exactly as before, which is also what makes level one and level two
  feel different in this mode. At level one you may hear it before you write.
- **Which means the two exercises are one screen.** Write it from the English
  and you are practising recall; tap Listen first and write what you hear and
  you are doing dictation. There is deliberately no setting choosing between
  them — it would be two modes built to save one tap — and a card with no
  English still asks, with the audio as the whole prompt.
- **Nothing a typed go produces is persisted.** No attempt, no tally, nothing
  in export/import. `library.goodAttempts` counts an *unscored* attempt as a
  good one — that is the no-Azure path and it is right there — so a typed go
  filed as an attempt would push a phrase to level two after four quiet
  sessions in which you had never once said it, and would land in `bestScore`
  and the history besides. Credit in this app means having said it well, and
  the verdict says so out loud. Same call the dot-or-line gate makes about a
  wrong shape, for the same reason: a memory of what you get wrong is a decay
  rule wanting to be designed, not a counter bolted on here.
- **The mark is which word, not a percentage.** `checkTyped` is the whole of
  it. `normaliseSentence` is already the right first pass — it folds case,
  curly apostrophes, punctuation and whitespace and deliberately leaves
  straight apostrophes and hyphens alone. `alignWords` is a plain LCS over the
  accent-folded words, because comparing position by position marks every word
  after a missed one as wrong, which is the opposite of naming the one you got
  wrong. There is no dial and no number: nothing was scored, and a number
  invented here would sit beside real ones in the same app.
- **A slip of one letter is a slip, not a different word.** `ballerina` for
  `ballarina` was struck through as wrong *and* listed as left out — two marks
  for one vowel, reported from the phone as the corrections being over-zealous,
  which they were. `closeEnough` in app.js is the whole of the fix: a typed
  word within one edit of the word meant (two from eight letters; nothing
  under four, because `i` is one edit from `a` and both are words) is *close*.
  It pairs with its word in `alignWords`, so nothing is "left out"; it is
  dotted in amber rather than struck through; and the spelling it should have
  had is printed under the line. The distance allows a swap of two neighbours,
  since `muisc` is a typo too, and is measured on the accent-folded forms so an
  accent lost on the same word isn't charged twice. The alignment is weighted —
  an exact word is worth two, a close one is worth one — so a near miss never
  stands in where an exact match was there to be had. The verdict is a fourth,
  *Nearly — one letter off*, between accents and wrong: worst mark wins.
- **Three verdicts, and the middle one is the point.** An answer right but for
  its accents is **right**, marked with a wavy underline on the words that lost
  them. Accents are a long-press on an iOS keyboard; failing `esta` for `està`
  makes the mode too annoying to use, and silently accepting it teaches the
  wrong spelling. `l·l` written `ll` folds the same way, and for the same
  reason. A wrong word is struck through as well as coloured — colour alone
  wouldn't survive a glance or a colour-blind reader.
- **`autocorrect` and `spellcheck` are off, and are not decoration.** iOS will
  correct your Catalan for you, and a mode that marks you on what the keyboard
  knows is worse than no mode. `lang` is the card's own locale so the keyboard
  and its dictation key are in the right language.
- **The shape gate still stands, unlike in road mode.** It is already silent
  and tappable, so quiet mode is the most at home it has ever been — you name
  the shape, then write the sentence. Its `aspectNote` waits behind the typed
  question the same way it waits behind a level-two one.
- **Edit stays through the question, and that is load-bearing rather than
  lax.** It was hidden at first, on the shape gate's argument that the editor
  prints the sentence you are being asked for — and that took **Delete phrase**
  off every card in the mode, because Edit is the drill's only way into the
  editor and the editor is where the delete lives. Reported as *"I seem to have
  lost a way to delete cards"*, which is exactly what it was. Level two asks the
  same kind of question and has always kept its Edit; peeking has never been
  the thing this app guards against, and losing a delete is a real cost against
  a notional one. The shape gate is the exception that stays an exception: it
  is a screen you pass through in one tap, not a state every card sits in.
- **Enter checks; an empty box is refused rather than marked.** "I don't know"
  is Show me, which reveals without marking anything and so prints no verdict.
  It only appears at level one — level two already has its own full-width Show
  me, the one that plays the audio with it.
- **Every verdict ends in *Write it again*, and Show me in *Now write it from
  memory*.** Until that button existed the only way to have another go at a
  card you had just got wrong was Next, and round the whole deck again — which
  is the moment you least want to leave it. `#quiet-again` puts the question
  back on the same card: `state.typed` cleared, and at level two `revealed`
  cleared too, so the model audio is withheld again and level two's own Show me
  returns. `peeked` is deliberately left alone — a card you looked at before
  writing it was still looked at. The verdict goes with the box coming back;
  what stands is the go in front of you, not the last one. Still nothing is
  filed, so a card written five times is still a card said none.
- **The switch is teal**, the last strong colour in the palette not already
  doing a job in the drill. Purple was the near miss and had to be left alone:
  a purple Quiet pill beside a purple *Level 2* badge reads as the same thing,
  which is exactly what it isn't.

Deb-o-lingo has this now (its v52), ported whole — the flag, the gates, the
marking and the CSS are all drill-local, and the Worker is untouched. Two
things differ over there by design: it has no road mode, so `quietNow` is the
bare setting with nothing to be exclusive with; and its `typedWords` does its
own word-keying rather than starting from `normaliseSentence`, because that
fork's `normaliseSentence` folds accents itself (it was written to dedupe
Sobre mí cards) and would have hidden the *accents* verdict. `ñ` folds like an
accent there, on the long-press argument. Keep the marking in step.

### Asking about the phrase you are practising, and keeping the answer

Getting a phrase right and not knowing *why* it is right is where practice
stalls — you say *que tingui un bon dia* perfectly and still can't see what
`tingui` is doing. So the drill carries the same `cardChatPanel` the phrase
sheet and the Add tab use, at the bottom of the page, and an answer worth
having can be kept on the card.

- **Kept per answer, not per conversation.** A chat wanders; the one paragraph
  that explained the subjunctive is the part you want under the phrase next
  time. The button lives inside the answer bubble, and the question that drew
  it is stored with it — an answer with no question in front of it reads like
  a note someone else left.
- **`notes` lives on the phrase**, for the same reason `favourite` does: it
  exports, imports and survives the weekly reinstall with the rest of the card.
  `library.keepNote`/`forgetNote` mutate in place like `toggleFavourite`, so
  the object in `state.queue` stays current — don't reach for `library.update`
  here, which replaces the object and would leave the drill holding the old one.
- **Both halves pick their side of the level-two line, and they pick
  differently.** The printed notes are reference material like the situation
  card: out while a question is standing *and* out while the meaning is hidden,
  because a note about a phrase quotes it and always explains it. The ask box
  shows nothing until you type, so it only goes out while the question is
  standing — but it does have to go, because the answer it fetches is built
  from the card and would otherwise be the way round the question.
- **Keeping a note repaints `#drill-notes` in place rather than re-rendering.**
  A `render()` in the drill takes the attempt you are looking at off the
  screen, which is the same reason the star updates itself by hand.
- The sheet is where a note can be dropped again (`Forget this`). The drill
  prints them and otherwise keeps out of the way.

Deb-o-lingo now has this too, in the same shape — the panel, the keep button,
the printed notes and the same two gates. Keep them in step. Its notes live in
their own store keyed by phrase id rather than on the phrase, because a course
phrase over there is code; the rest reads the same.

### "You might hear back"

Saying your line well is half of it; the half that strands you is the answer.
So a card carries `replies` — two or three things a person actually says back,
each with its English and a Listen button.

- **They have their own Worker endpoint, `/replies`, and that is not a detail.**
  They were briefly extra fields on `/complete-card`, and it took the Add tab
  down: a required array of objects on top of the six string fields roughly
  doubled the output, a Flash model already shedding load took longer than
  `ATTEMPT_TIMEOUT_MS` (25s) to produce it, both attempts on the primary timed
  out, the fallback got what was left of the 60s budget, and the button spun for
  a minute before reporting Gemini busy. **Card generation must stay the small,
  fast call it is.** Anything extra earns its own endpoint and its own failure.
- **`worker/**` is on a deploy trigger.** `.github/workflows/deploy-worker.yml`
  pushes to Cloudflare on every merge to `main` that touches it, so a Worker
  edit is live within a minute of merging, for both apps, with no separate step
  and no staging. Treat editing that directory as shipping.
- **Adding the endpoint is additive on purpose.** `/complete-card` and `/chat`
  are byte-identical to what Deb-o-lingo calls, so it is unaffected until it
  grows a UI of its own. Don't move replies back into the card payload to save
  a request.
- **The Add tab never waits for them.** `askForReplies()` is fired after the
  card is on screen and is never awaited, so the card lands at its old speed,
  Save is enabled immediately, and a failure here costs nothing but the section.
- **A card without replies is still a card.** Gemini omitting or mangling them
  is sanitised away rather than failed on, and the prompt says to return an
  empty list where nothing is ever said back (a shouted casteller order, a
  phrase that ends the exchange).
- **The seed decks predate the field**, so *What might they say back?* offers to
  go and get some, on the phrase sheet **and in the drill** — the moment you
  want them is the moment you've just said the line and wondered what happens
  next. Either way it calls `/replies` with the finished card; the card itself
  is never rewritten behind your back.
- **`library.setReplies` mutates in place**, like `keepNote` and
  `toggleFavourite`, and that is what makes the drill's offer work at all:
  `update` replaces the object, and the queue is holding a reference to it, so
  the phrase you are practising would keep the empty replies it was rendered
  with. Fetching from the sheet now repaints its own section instead of
  reopening the sheet on a replacement record, for the same reason.
- **The offer sits behind the same gate as the replies it would fill in** — out
  while a level-two question is standing, out while the meaning is hidden.
  Pressing it puts three answers and their English on the screen, so it can't
  be on the near side of a line the replies are on the far side of.
- **Every reply offers *Keep as a card*.** A reply is a phrase somebody
  actually says, and the one you keep hearing is the one you will want to be
  able to say — so the way from "I like this one" to a card of its own is one
  tap, on the reply, rather than retyping it into Add. `keepReply` in app.js
  is the whole of it: the reply's text and English become the card, the phrase
  it answers is written into the situation (that is exactly what a situation
  is for), no focusNote because nobody has written one — the editor's AI
  rebuild is there for that. `replyDeck` decides where it lands: it follows its
  card into an everyday deck, and lands in `My phrases` otherwise, because the
  past decks are a designed curriculum a reply would dilute, a Paraules deck
  holds single words, About me is about you and Quick is what you asked for.
  *Kept as a card ✓* is read off the library at render (`replyKept`), so it
  survives a re-render, a second visit and a reload, and a duplicate is refused
  on the button rather than in a toast. `wireReplies` takes a `source` read at
  the tap, not at wiring, because on the Add review the deck select and the
  phrase box are still being edited. In all three apps.
- Replies play through `speech.modelAudio`, which keys its cache on the text,
  so a reply you've heard once is available offline like any phrase.
- **They are held back harder than the usage note in the drill.** A situation is
  a clue; "we're full, about twenty minutes" is the answer to the question you
  are being asked to produce, so `drillReplies` stays out entirely while a
  level-two question is standing, as well as while `showTranslation` is off.
- The editor's AI rebuild replaces them, because the old ones answered the old
  card; `wireEditorAI` returns the rebuilt set for Save to carry across, and
  Undo puts the originals back.
- **The chat sees them, and that took a Worker change.** They are printed under
  the card being looked at, so "what does *marxando* mean?" is a question about
  that card — but `validateChat` built its `card` from five string fields and
  dropped everything else, so the tutor answered with no idea what was being
  pointed at. `card.replies` is now accepted (optional, capped at
  `MAX_REPLIES`, sanitised like the `/replies` output it comes from) and the
  prompt says what they are. Additive in both directions: a card without them
  sends an empty list and the prompt omits the paragraph, so an old client and
  the new Worker — or the reverse — are fine, and the deploy order doesn't
  matter for Deb-o-lingo either.

## Level two: drilling from memory

A phrase is read aloud until `library.goodAttempts()` reaches `RECALL_AFTER`
(4), then `library.recallReady()` flips it to a memory question: the drill
prints the *translation* where the phrase normally goes and withholds three
things, all of which would answer it — the phrase text, its `focusNote`, and
the Listen/Slow buttons (the model audio says it out loud). **If you add
anything to the drill card, decide which side of that line it falls on.**

A fourth thing withholds all three, from the other direction: road mode, which
takes the writing off the drill entirely and therefore cannot ask a written
question. `loadPhrase` doesn't set `recall` while it is on — see *Road mode*
above.

Three flags in `state` carry it: `recall` (this phrase is a question),
`revealed` (the answer is on screen — always true at level one) and `peeked`
(Show me was used rather than remembering). Recording reveals; so does Show me.
Attempts now carry `mode` — `"listen"`, `"recall"` or `"recall-shown"`. Older
attempts have no `mode`, which reads as `"listen"`, because that is what they
were.

An attempt counts toward the four if it scored a pass **or wasn't scored at
all** — with no Azure key there is no score to judge by, and the alternative is
that nothing ever leaves level one on the degraded path.

Deliberately *not* done: peeking doesn't demote a phrase, and nothing ever
comes back down. Spaced repetition is built now — see *Review* below — and it
is a decay rule read off the attempts, not a special case bolted onto this:
it decides *when* a card comes round, never which level it is at.

Deb-o-lingo has the same feature in the same shape — same constants, same
flags, same `mode` values. Keep them in step. The Swift app does **not** have
it, and gains nothing from it while it can't be installed.

## Review: spaced repetition, read off the attempts

Retrieval practice was in (level two) and scheduling was not: nothing ever
brought a card back. It does now, and the shape is the decay rule this file
said it should be rather than a counter bolted onto level two.

- **`library.reviewOf(id)` is the whole rule, and nothing is stored.** The
  interval doubles with every *day* a phrase has been said well and resets
  to one day the moment it isn't — `REVIEW_DAYS` is 1, 2, 4, 8, 16, 32, 64
  — read off the attempt history like `recallReady` is. Days rather than
  goes, because four good goes in one sitting are one act of remembering.
  A phrase never attempted has no review: it is new, and the path is where
  new cards are met. A typed go in quiet mode is not an attempt, so it does
  not count, on the argument that credit here means having said it.
- **Nothing demotes.** Level two is `recallReady` and stays whatever the
  review says; a lapsed card comes round sooner, that is all.
- **`review:due` is the fifth string in deck-key space** (`REVIEW_DECK` in
  store.js), after `*`, `★`, `family:` and `section:`; `deckNameProblem`
  refuses the `review:` prefix and `queueFor` drills `library.due()` — most
  overdue first — capped at `REVIEW_CAP` (10; it was 30, then 20), so a session is
  finishable and the rest come round tomorrow. The strip and the path node
  print that same session count, with the backlog as a quieter clause —
  see *The Matxa voices are gone, and the review is twenty a day*; twenty
  was then reported as still too many, and it is ten.
- **Two surfaces, both absent when nothing is due.** `.due-strip` under the
  language line on the home page (*Review · 2 phrases due today · Start ›*),
  and a Review node first in the path's Everything unit. Purple, because
  purple is what memory looks like in this app. A strip reading *0 due*
  would be a nag.

Worth asserting: no strip and no node with no attempts; plant one good attempt
three days old, one good today and one failed yesterday, and the strip reads
*2 phrases due today*, the node counts 2, the strip drills `1/2` with the
three-day-old card first and `#back` reading *‹ Home*. Deb-o-lingo has it
since its v52 — the same two functions in store.js, the strip under the parrot
and a node in Mézclalo — with `REVIEW_CAP` at ten, which this app matches
now; its review runs as a practice queue, so it ticks
nothing. Mum-o-lingo has neither this nor quiet mode yet.

## The score is your weakest word

Azure has **no strictness setting**. `GradingSystem` only rescales (100-point
vs 5-point), and the one genuinely harsh input — prosody assessment, which
scores stress, intonation and rhythm — is **en-US only**, so `ca-ES` can never
have it. `enableMiscue` is already on, so skipped and invented words do cost.

What makes everything read 90+ is aggregation, and every number Azure returns
is an aggregate. `PronScore` is the worst: for a read phrase without prosody it
is `0.6·s0 + 0.2·s1 + 0.2·s2` over accuracy, fluency and completeness sorted
lowest first, and completeness is 100 whenever you say all the words while
fluency on a five-word phrase is nearly always 95+, so two slots are pinned
near the top. Swapping the headline to `AccuracyScore` was tried first and was
not enough — it is a mean over the phrase, so four good words carry a mangled
fifth. Real reading: accuracy 88, PronScore 93, and one word at 61.

So `attemptScore()` in store.js returns **the lowest word score in the
attempt**, with an `Omission` counting as zero — not saying a word is the worst
way of saying it. A listener doesn't average you; they hear the word you got
wrong. Word detail has been stored on every scored attempt since the first
version, so this reads back over the whole history without a migration.
The aggregates are the fallback for an attempt with no word detail.

This is a strong claim on the bands, so know what they now mean: `GOOD` 90 in
app.js means *every word in the phrase* cleared 90, and `RECALL_PASS` 75 in
store.js means every word cleared 75, four times over. That is meant to be
hard. All four aggregates (accuracy, fluency, completeness, PronScore) stay on
the card as sub-scores, and the card names the weakest word so the dial points
at the chip that earned it.

Deb-o-lingo scores Spanish through the same Azure call and is **now in step**:
same `attemptScore`, same fallbacks, same three constants (its `PASS_GREAT` and
`PASS_OK` are this file's `GOOD` and `OK`). Keep them that way.

## Review asks a card three ways (v131)

Reported as *"can Xerra be more interesting, I quickly get bored of the same
revisions"*. The cards have to come back — that is what Review is — but until
now it asked the same thing of them every time: read it, hear it, say it. So
the task varies and the card does not.

- **`reviewTask` in drill.js picks one of up to three ways** for each card of
  a Review session, at random, leaving out the way the previous card was
  asked: as its level has it (read aloud at level one, from the English at
  level two), **by ear** (`"echo"` — no phrase and no English on the card,
  Listen and Slow stay, say back what you heard), or **from a reply**
  (`"answer"` — one of the card's *You might hear back* lines is printed as
  the question: somebody answers you with this, what had you said?).
- **Every way ends in a spoken, scored attempt, filed as it always was.**
  `mode` is `"listen"` for an echo and `"recall"` / `"recall-shown"` for an
  answer, so `goodAttempts`, `recallReady` and `reviewOf` read the same
  history they did before. Nothing is persisted and nothing changes a card's
  level; `state.levelTwo` remembers what the card had earned so
  `announceLevelUp` does not mistake a task for a change of level.
- **Both tasks pick their side of the gate.** By ear is `echoing`, a third
  flag beside `asking` and `typing` and read with them as `questioned`: the
  phrase, the tip, the situation, the replies, the kept notes, the card check
  and the ask box all wait. Unlike `asking` it keeps Listen, because the
  audio is the prompt rather than the answer. An answer card *is* `asking` —
  `state.recall` is set for it — and only what is printed as the question
  changes, so everything level two withholds is withheld.
- **The English is a hint on an answer card, not the question.** A reply
  alone can be ambiguous (*Igualment!* answers a dozen lines), so *Hint: what
  you meant, in English* is one tap away and is not peeking. Show me is
  level two's and is.
- **By ear is one tap from the text.** *Show the phrase* turns the card back
  into one you read aloud; it is a task, not a wall.
- **Only in Review.** A lesson on the path is where a card is met, and
  meeting it by ear would be a different lesson. Not in road mode (already by
  ear) or quiet mode (already a written question), and switching either on or
  off mid-card takes the task off through `dropTask` — a card cannot be asked
  two ways at once. An answer card needs replies on the card and level two
  switched on; nothing is fetched to make one possible.
- **There is no switch.** Review has none either. If one of the ways turns
  out to be a nuisance, the list in `reviewTask` is the place to take it out.
- The reply prompt is slightly backwards on purpose: a reply is what is said
  *after* your line, so it is a cue from the far side of the exchange. Options
  not built, in case this is not enough: a fresh sentence around a due phrase
  (needs a Worker endpoint and a decision on whether a variation counts for
  the original card), and Review held as a conversation in Chat.

Asserted in `tools/checks/review-tasks.js`, with `Math.random` steered.
Deb-o-lingo has Review and could take this whole; Mum-o-lingo has no Review.

## A miss steps back, a stuck card rests, a session is shuffled (v133)

Still reported after v131: *"I find the reviews too repetitive, I feel like
I'm always doing the same things, I get bored and so avoid doing the
reviews."* Varying the task was half of it. The other half was which cards
came back: a miss reset a card to one day, and the score is the weakest
word, so a card with one stubborn sound failed every time and came back
every day. A handful of those filled most of a ten-card session, in the
same most-overdue-first order each morning.

- **`reviewOf` reads the history a day at a time, oldest first.** A day
  with no miss in it climbs one rung of `REVIEW_DAYS`; a day with any miss
  in it steps back `REVIEW_STEP_BACK` (two) rungs — sixteen days back to
  four, not to one. Three bad goes in one sitting are one bad day, as four
  good goes were already one good day. The rung is capped at the top of the
  ladder, so a card said well for months still drops when it is missed.
- **A card missed on `REVIEW_REST_AFTER` (three) days running is rested**
  `REVIEW_REST_DAYS` (seven) days instead of tomorrow; `resting` is on the
  returned review. A good day ends the run. Daily repetition is not what
  fixes a card by then, and it is the main source of sameness.
- **A card never missed is scheduled exactly as before** — the rung is the
  count of good days, which is what the old trailing streak was. Cards with
  a miss in their past come round later than they did, so the first Review
  after v133 is shorter, not longer. Nothing is stored; no migration.
- **The session is shuffled.** `queueFor(REVIEW_DECK)` still takes the
  `REVIEW_CAP` most overdue (`library.due` is unchanged), then shuffles
  them. `review-tasks.js` steers the shuffle to identity with two 0.99s.
- **Not done at v133, on purpose:** due-by-calendar-day. Done at v134, below.

Asserted in `tools/checks/review-ladder.js`, which plants histories and reads
`reviewOf` back, and starts six sessions over twelve due cards. Same change
in Deb-o-lingo at its v66.

## Due by calendar day (v134)

`reviewOf` set `dueAt` to the last attempt's timestamp plus the interval in
milliseconds, so a card said well at 06:40 was due at 06:40 the next day. A
session at 06:30 found it ten minutes short; the strip read nothing due and
the card waited a whole extra day. The count also crept up mid-session as
the clock passed yesterday's timestamps. Everything else in the app (the
strip's "today", the streak's `localDay`) already counted in days.

- **`dueAt` is local midnight of the last attempt's day plus `interval`
  days**, built with `setHours(0…)` and `setDate`, so a clock change cannot
  shift it by an hour. `DAY_MS` went with it.
- **Ties are broken by `last`**: cards from the same day are due at the same
  instant, and the older go is chosen first for the capped session (which is
  then shuffled anyway).
- Held back at v133 because it brings cards round more reliably, which was
  the thing being avoided. Asked for once step-back, resting and the shuffle
  were in. Nothing stored; no migration.

Asserted at the end of `tools/checks/review-ladder.js`: a good go at 06:40
yesterday is due at 06:30 today and from midnight; one at 06:40 today is not
due again today. Same change in Deb-o-lingo at its v67.

## Never the same ten twice running (v135)

Reported straight after a session: *"I just finished a review of 10 phrases
and it wants me to do them again. And still on the same … sentences. I'm
sooooo bored of these 10 phrases!! Can we start afresh with ten different
phrases."*

Reproduced headless: a session gone through in quiet mode, or with Next,
files no attempt (rightly: only spoken attempts count), so all ten were
still due the moment it ended and the strip offered the same ten again. A
session recorded through cleared them. Separately, Review only ever drew on
due cards, so a short list of cards that kept being missed was the whole of
Review for weeks.

- **A card shown in Review is put aside until it is said.** `loadPhrase`
  calls `library.setAside([id])` on every Review card;
  `library.recordAttempt` takes it back out. What stays aside is what was
  looked at and not spoken, and it comes back in `REVIEW_ASIDE_DAYS` (three)
  days. Nothing is filed for it, so level two and `reviewOf` are untouched.
  `library.aside` is phrase id → the local day it may come back. It is
  stored (`xerra.reviewAside`), because it is something you did rather than
  something the attempts say; expired entries are dropped on load. It is in
  export/import.
- **A session is topped up to ten** (`library.reviewSession`). It holds:
  - the most overdue cards, as before;
  - then cards already met but not yet due, soonest first, none said today;
  - then cards never tried, at random.

  The whole session is then shuffled. Cards put aside are left out of all
  three. Fresh cards are filed like any other Review attempt, which is how a
  new card joins the ladder.
- **The strip is still absent when nothing is due.** The top-up keeps a
  session fresh; it does not invent a session. With a top-up the strip reads
  *3 due today + 7 fresh*. `reviewToday()` returns the session's `cards`,
  which `queueFor(REVIEW_DECK)` shuffles, so the strip and the session agree.
- **"Bored of these? Ten different ones ›"** sits under the strip. It puts
  today's due cards (the ten a session would take) aside and starts the
  topped-up session. It is the "start afresh" that was asked for, and it
  stays as a way out whenever the due set is stale.
- The first card of a session is put aside as soon as it is shown, even if
  you leave at once. That is the price of covering every way out of the
  drill (Next, Done, back, closing the app) with one line.

Asserted in `tools/checks/review-fresh.js`:
- a session typed and skipped through is not due again, and is back in
  three days;
- the next session is ten different cards;
- recording takes a card back out;
- the top-up order is due, then met, then new;
- *Ten different ones* starts a session with none of the ten that were due;
- with nothing due there is no strip;
- put-aside cards survive export and import.

`review-tasks.js` now puts every other card aside so its three-card
steering holds.

## Queued first: a new deck can open Review (v136)

Asked with the Nadal deck: *"add them in a deck. And start review with 10
of them"*. A new card otherwise reaches Review only as the random top-up,
which would take weeks to get round ten particular cards.

- **`SEED_REVIEW_FIRST` in store.js** is a set of seed texts. When
  `installNewSeedContent` installs one of them as a newcomer, its id goes on
  `library.first` (`xerra.reviewFirst`). That only happens once, on arrival,
  and **only on a phone that already had seed content**: on a first install
  everything is new and Review starts the ordinary way (and the other checks,
  which start fresh, see no queue).
- **`reviewSession` takes queued cards first**, ahead of anything due, in the
  order queued, then due, met and fresh as before. Saying a card
  (`recordAttempt`) takes it out of the queue. A queued card shown and not
  said is put aside like any Review card and comes back to the front of the
  queue after three days.
- **The strip shows with nothing due** if cards are queued: *10 new from
  Nadal*, or *8 new from Nadal + 2 due today · 10 more waiting*.
  `reviewToday()` returns `first` and `firstDeck` for it.
- **"Ten different ones" now puts aside the session the strip offers**
  (`reviewToday().cards`), not the first ten due. These were the same set
  until queued cards could come before the due ones. It is hidden when
  nothing is due: queued cards alone are the session that was asked for, and
  putting them aside would leave nothing to start. Left as it was: with ten
  or fewer due and nothing queued, the link still puts them all aside and
  the next session can be empty (v135 behaviour, not reported).
- In export/import as `reviewFirst`.

Asserted in `tools/checks/review-first.js`: a first install queues nothing;
on an older phone the ten arrive queued, in order, with no cards due, and the
strip and Start agree; a second load queues nothing more; a card said leaves
the queue and a card shown and not said is put aside; the queue survives a
backup; there is no *Ten different ones* over queued cards alone, and with
cards due it skips the queued ones.

## Next above Compare (v137)

Reported from the phone: *"I'm sure at some point we put the next button
above the compare section. So I didn't have to scroll all the way to the
bottom."* We had put it above the *reference cards*, but still after
Compare. Compare remembers being open (`drill:compare`), and open it is two
waveforms and a pitch plot. Headless at phone size, Next was about 1,500px
down an 844px screen after an attempt with Compare open.

- **The Next / History row now sits between the score card and Compare**
  whenever there is a score and the drill is not in road mode.
  `renderDrill` builds the row once (`nextRow`) and hands it to
  `renderComparison(road, nextRow)`, which puts it after the verdict.
  Before an attempt, and in road mode (no Compare), it stays where it was.
- Still one `#next` on the page; the listeners are unchanged.

Asserted in `tools/checks/drill.js`: after an attempt `.dial-value`,
`#next` and `#compare-details` come in that order, `#history` comes before
Compare, and there is one `#next`.

## The day's ten, and saying when they are done (v139)

Reported: *"We can probably remove the 'bored of these' function on the
review tile. Now it's working better only a few repeat. But can it say if
I've done the review for the day? I do my 10 for the day and it simply tells
me I have 10 more and 80 waiting."*

- **"Bored of these? Ten different ones" is gone.** Put-aside (v135) and the
  gentler miss rule (v133) did what it was a stopgap for.
- **The day's review is ten** (`REVIEW_CAP`). `library.reviewedToday(language)`
  counts the cards done in Review today: those said there — an attempt made
  while `state.deck === REVIEW_DECK` carries `review: true` — and those shown
  there and passed, which are exactly the cards put aside today (their return
  day is today + `REVIEW_ASIDE_DAYS`). Read off what is already stored, so
  nothing new to persist or export. Attempts from before v139 carry no flag,
  so on the day this lands only cards done after the update count.
- **`reviewToday()` takes them off the ten.** Four done, a second visit
  offers six. At ten it returns `done`, and the strip turns to the quiet
  white-with-teal-stripe shape (the streak strip's), reading *Review done for
  today ✓ · Ten done · 80 more waiting*, with *Ten more ›* still dealing a
  full session for a day with time to spare. When done and nothing is left
  to deal, it is a plain line, not a button.
- Attempts said outside Review (a deck, the path) do not count toward the
  ten, though they still move the card's ladder as before.

Asserted in `tools/checks/review-fresh.js`: no *Ten different ones* link;
ten typed and skipped through make the strip say done, in the `.done` shape,
with the backlog; *Ten more* deals ten others still due; four said in Review
leave six; an attempt outside Review is not counted. `review-first.js`: the
card shown and passed counts as one of the ten.

## No backlog count once the ten are done (v140)

Asked next: *"Why do I still have 82 waiting for review?"* The backlog is
every card whose day has come, and with ten a day it does not shrink when
more than ten fall due daily — every card met anywhere joins the ladder, the
first rungs are one, two and four days, and a miss steps back two. Three
answers were weighed: raise the cap (ruled out — twenty was already reported
as too many), stretch the first rungs (reverses the v133/v134 ladder on a
guess, with no data from the phone on where the inflow comes from), or stop
showing the number once the day's ten are done. The last was chosen: the
schedule is unchanged, nothing is lost, and "done ✓ · 82 waiting" read as
the day not being done.

- The done strip reads *Review done for today ✓ · Ten done · more if you
  like*, with *Ten more ›*. No count.
- The Review node on the Practice path agrees: *Review · done ✓*
  rather than *Review · 10 today* (the session size goes back to ten once
  done, which the node was printing).
- Before the ten are done, "· N more waiting" is still said after the
  session, as since v135.

If the backlog itself needs answering, the measured way is a Settings export:
count, per day, cards falling due from first meetings on the path against
cards falling due after a miss.

Asserted in `tools/checks/review-fresh.js`: the done strip has no count and
still has *Ten more*; the path node says done.

## The strip is always there (v147)

Reported: *"The review section has disappeared. Put it back where it was."*
It had not been removed: since v135 it was absent whenever nothing was due
or queued ("the top-up keeps a session fresh; it does not invent one"), and
on a day with nothing due it read as gone.

- **`reviewToday()` no longer returns early** when nothing is due or queued;
  the session is then the top-up alone (met, then new). The strip reads
  *Nothing due · 10 to keep your hand in* and Start deals that session. The
  Practice path's Review node follows it.
- Still absent only when the language has no cards to deal (Italian, fresh).
- The done shape and every other wording are unchanged.

Asserted in `review-fresh.js` (nothing due: the strip offers ten) and
`review-first.js` (a first install shows the top-up strip, nothing queued).

## The dock: Listen, Record, Next and the score always on screen (v148)

Reported with three screenshots: *"After I record a phrase it pushes the next
button off the screen. The main three buttons I always want on screen are
listen, record and next. And I want to see the score. Everything else is
secondary."* A grammar verdict plus a card with a Listen-for note is taller
than the phone before the score is reached, so no order of the page could
keep all four in view.

- **`.drill-dock`**, fixed to the foot of the drill: Listen (Show me during
  a level-two question), the record button (70px, same ids, so
  `toggleRecording` is untouched), Next / Done, and the record label under
  them. Next is white before a go and green after.
- **The score above them** once there is one: `scoreGlance()` in `score.js`
  — a small dial and the verdict line, or *Scoring…*. Tapping it scrolls to
  the full score card, which stays in the page with Word by word and
  Compare.
- **Slow and History stay in the page** where Listen was (`.drill-secondary`).
  Everything else — context, replies, notes, the check, the ask box — is
  where it was, scrolled to under the dock.
- **Not in road mode** (already those four, bigger), **quiet mode** (no
  Record) or **the shape gate** (its own screen); those keep the old layout,
  including Next under the score.
- The page is padded (`.view:has(.drill-dock)`) so its end clears the dock;
  toasts sit above it; while an input or textarea has focus the dock is
  hidden by CSS so iOS does not float it over the keyboard. `:has` needs iOS
  15.4+.

Asserted in `tools/checks/drill-dock.js` at 390×700 on a card made taller
than two screens: Listen, Record, Next on screen before a go; score, Listen,
Record, Next on screen after, and still when scrolled to the bottom; the
page's end clears the dock; the score scrolls to the details; none in road
or quiet mode. `drill.js` now asserts Next is in the dock.

## The dock made one slim row (v149)

v148's dock was reported from the phone (dark mode, a *divuit* card) as
*"This isn't ideal"*: the score was printed twice — the glance in the dock
and the card in the page, same number, same sentence — the dock with its
score line and hint took over a quarter of the screen and cut the page's
score card in half, and Listen, Record and Next were all green.

- **One row.** Before a go: Listen · Record · Next. After a go: a 46px dial
  at the left (`scoreGlance`, number and arc only), then the three. The
  verdict sentence is printed once, in the page's score card. Tapping the
  dial still scrolls to it; while scoring the slot is a spinner.
- **No *Tap, say it, tap again*.** `#record-label` stays (toggleRecording
  writes *Recording… 2.1s*, *Working on it…*, *Too short — try again* to it
  without a null check) but is empty and hidden at rest, and shows as a
  line just above the row when it has something to say.
- **One filled button after a go: Next.** Listen goes to green lettering on
  an outline — still the model waveform's colour, which is why it was the
  primary — and Record is the circle it always was. Before a go Next is
  white.
- Record is 60px in the dock; page padding and the toast offset are 100px
  plus the safe area.
- Considered and dropped: the score at the top of the page after a go. If
  you had scrolled down to read the note or the replies before recording,
  the top is off screen; only the dock is certain to be seen.

`drill-dock.js` asserts the dock is under 15% of a 700px screen, the verdict
appears once, Next is the only `.btn-primary` in the dock after a go, the
label is hidden at rest and shows the timer while recording, and keeps a
dark-mode screenshot.

## The score circle is always there (v150)

Asked from the phone: *"I like the score at the bottom in line with the
listen button but feel like the circle should always be there.
ScoreCircle-button-mic-button. Then the score fills out after I record
rather than everything moving across as the score appears."* In v149 the
dial slot only existed once there was a score, so Listen, Record and Next
jumped right when it arrived.

- **`scoreGlance` always returns the 46px slot**: an empty ring (no arc, no
  number, `div.empty`, "No score yet") before a go *and* after a go with no
  score (no key, a failed scoring) — the second is the easy one to miss;
  the spinner while scoring; the dial after. `.dock-row` is always
  `auto 1fr auto 1fr`; `has-score` is gone.
- **The arc fills in** with a keyframe on `stroke-dashoffset` (from the full
  circumference to the score), because `render()` rebuilds the dock and a
  transition would never run. Once per attempt (`state.dockFilled` holds the
  attempt id), so a later re-render (Show meaning, the picture) does not
  replay it. Off under `prefers-reduced-motion`.
- The empty ring's track is `--text-3` at 55%: `--surface-2` and `--line`
  are nearly white and the slot vanished in light mode.
- Dark mode was asked about at the same time: the app has no theme of its
  own and follows the phone's Appearance (`prefers-color-scheme`); nothing
  in v147–v150 changed that.

`drill-dock.js`: the circle is there and empty before a go; the left edge
and width of the circle, Listen, Record and Next are unchanged (±1px) when
the score arrives, on the next card, and after a go whose scoring fails;
light and dark screenshots before and after. `drill.js` and
`review-fresh.js` wait on `#comparison .dial-value`, since the dock's empty
dial now matches a bare `.dial-value` before any go.

---

## v159 — Antigravity's batch, reviewed and fixed (December 2026)

A large commit from another agent (Antigravity) arrived on local `main` with
no pull request; a review found its two new checks had never passed and one
fix that broke Review. What shipped, after fixing:

- **A NoMatch go is not a good go.** When Azure ran and heard no speech,
  the attempt is filed with `scoringFailed: true`, engine `Azure failed`
  (`attemptScoringFailed` in `store.js`), and does not count toward level two
  or climb a Review rung. **Only NoMatch.** The first version marked any null
  from `scoring.score()` — which includes a thrown network or SDK-load error —
  so a Review said on the metro with a key filed ten "failed" goes:
  *Review done for today* on the strip, all ten still due, and the same ten
  dealt again. `scoring.lastNoMatch` (since v188 `scoring.heardNothing(blob)`) is the one signal; every other failure
  is filed "Not scored", as offline always was, and counts as spoken
  (unchanged from the rule earlier in this file).
- **The next card's audio is made while you look at this one**
  (`speech.warmAzureNext`), only when Azure will speak it. Azure credit is
  plentiful (the owner, 8 December 2026); ElevenLabs credit is what to be
  careful with, so the Worker voices are never warmed. A warm swallows its
  own error; `modelAudio` joining a failed warm now makes the clip again
  rather than returning null with no `lastError` (which read as "need an
  Azure key").
- **Weak spots**, a node on the Practice path and a row on All Phrases:
  cards whose latest scored go is under 85, weakest first, plus cards
  resting after three missed days — those last, since the rest is there to
  give them a break.
- **Mastered — skip in Review**, on the phrase sheet and under a scored go
  (not behind any gate): the card leaves `due()` and the top-up but stays in
  its deck. The set is `xerra.retired`, exported as `reviewRetired`.
- **Daily Review size** in Settings: 5, 10 (default) or 15. The commit
  offered 20 and 30; both were reported as too many before (`REVIEW_CAP` in
  `core.js`), so the list stops at 15.
- **Sound cues on a word chip** (`phonemes.js`). Azure gives `ca-ES`
  scores with no phoneme names, so the cues are read off the spelling,
  Central Catalan, first three that match. The first version told you the
  final r was silent in *per, mar, cor, amor* and called *el* and *en* a
  "weak pronoun"; the rules now carry their exceptions (`R_SAID`,
  `LITTLE_WORDS`) and one x gets one cue (`xCue`: caixa sh, taxi ks,
  exemple gz; tx keeps its own ch, so cotxe is not also told sh). The
  said-r list was checked against Wiktionary's Central IPA — clar, ahir and
  major had been put in it from memory and are silent; sabor and valor are
  said, and a said final r is the rolled [r], so the cue says "firm", not
  "tap". ho/lo/hi/li/us have their own cue (u, i), not the schwa — but no
  native speaker has read the cues. Named-phoneme hints
  (Spanish, Italian) are still unprobed against real Azure output.
- The bug fixes in the batch that read correct and stayed: `Player.play`
  token race, `loadSDK` / `openDB` no longer stuck after one failure, seed
  dedup, numeric version sort, a late score saved after Next, and
  `loadPhrase` repainting in place rather than re-rendering mid-recording
  (which should end the "Record tap lost to the re-render" issue — not yet
  seen on the phone).

Checks: `coaching-and-kept.js` (cues on the words that were wrong, NoMatch
vs network failure through the fake SDK's `once`, an offline Review go
clearing due, the empty About log hidden, message → keep → practise → back)
and `weak-and-retire.js` (order, the path node, retire from the sheet and
export, the size choices and a five-card session).

Left for the owner: a Review go where Azure heard nothing still counts toward
the day's ten (`reviewedToday`) while the card stays due.

## No backlog count at all (v162)

Reported, with the strip reading *5 phrases to review today · 153 more
waiting*: *"Seeing it say 159 more feels like I'll never ever get through
them all so why start."* v140 had hidden the count only once the day's ten
were done; before that it still showed, and that is the moment it matters —
when deciding whether to start.

- The strip never gives the backlog. It says what Start starts (*5 phrases
  to review today*, *8 new from Nadal + 2 due today*, *Nothing due · 10 to
  keep your hand in*) and nothing more. `reviewToday()` still returns
  `rest`; nothing on screen reads it.
- The schedule is unchanged. The backlog still grows when more than the
  day's size fall due daily; if that needs answering, the export count
  described under v140 is still the way.

Asserted in `review-fresh.js` (twenty-two due: the strip has no count; four
done: six left, no count) and `review-first.js` (queued and due together,
no count).

## v169 — Now say it, under the sentence

Asked with Build's panel and a drill card side by side: *"put the listen
record section from build directly under the sentence part in all the other
sections, and all the other stuff below it."* The dock at the foot of the
screen (v148–v150) is gone. In its place, inside the card, straight under the
phrase and its English: Build's *Now say it* panel — Listen (Show me in a
level-two question), the mic, Yours (the take just recorded) — the hint line
(`#record-label`, which `toggleRecording` still writes to), then after a go
the dial, the weakest word, *Heard:* and every word as a chip with its score
(`sayResult` in `score.js`; a chip opens its sounds under the chips, as Word
by word did). Slow and History are links at the panel's foot, and Next is
the one filled button under it. Listen for, the picture, Compare (now only
the waveforms and pitch — the score is not repeated), replies, notes and the
ask box all follow.

Same cases as the dock: road mode, quiet mode and the shape gate keep their
own layouts. The dock had pinned Listen/Record/Next on screen however tall
the card; the panel does it by order instead — nothing tall now sits above
it. Checked in `tools/checks/drill-say.js` (was `drill-dock.js`).

v171: tapping a word chip in the panel says the word — *"it doesn't say the
word when I click the one I can't pronounce"*. Before, it only opened the
sounds box, whose ▶ buttons sat below. Now it works like Build's chips (v168):
the card's own voice (`voiceFor`), punctuation stripped, a second tap on the
same chip of the same attempt slow, a third at full speed again. Not while
recording.

v172: *"It's not giving me a score now"*. The panel showed nothing at all
after a go. In code, every path through `scoring.score` that fails sets
`lastError`, and the panel prints it. The one way to get a go with no score
and no message is that it was never sent: `settings.hasAzure` was false, so
the key or the region was missing on the phone. The old dock was just as
silent there (an empty ring). Now the panel always says why: the hint under
the mic adds *Scoring needs the Azure key in Settings* when there is no key,
and a go with no score shows a notice saying no key, or the engine's name and
a pointer to Check the scorer. Not reproduced on the phone; the cause is
inferred from the code.

v173: *"The listen button needs to stand out more. It's the main thing the
user needs to press."* The panel's Listen was a ghost button, plain text
beside the green mic. It is now filled in the model's green (`btn-primary`),
with a play mark, taller and wider than Yours; Yours keeps the blue ink of
your own waveform. The colour rule is the one the app already had: each
button wears the colour of the waveform it plays. And *"the compare section
needs a listen button too … to a/b without having to scroll back up"*:
Compare opens on Model (green, `#compare-listen`, the same `playModel(1)` as
Listen) beside You (blue, `#play-you`), on one row.

v174: *"This section now shows way too many places where I can hear the
worst words pronounced"*, from a screenshot showing the weakest word three
times: ▸ Hi under the headline, the Hi chip, and ▸ Hi / ▸ Slow in its sounds
box. Since v171 the chip says its word (a second tap slow), so in the panel
that is now the only way. `sayResult` no longer adds the `wordSayRow`, and a
chip inside `.say-chips` opens its sounds box without play buttons. The old
score card (`renderScore`, used outside the panel) keeps its own. Also: the
dial's track was drawn in `--surface-2`, the panel's own grey, so a low score
showed as a lone arc. Inside the panel (and Build's) it now uses `--line`.

v175: *"The listen button now seems unbalanced against the yours button"*.
v173 had made Listen filled and wider, with Yours left as plain blue text.
Now Yours matches it: the same size, filled in your blue (`btn-you`), with
a play mark. The row reads model green | mic | you blue. Before a go Yours
is faded (disabled), so Listen is still the obvious thing to press.

v176: *"These buttons need updating too. Are they not the same code? Seems
like a bit of refactoring is needed?"* They were two copies: Build's panel
(v167) and the drill's, copied from it at v169. So v173–v175 (Listen
filled, Yours matching) reached only the drill. The row is now one function,
`sayRow` in `core.js`, and one block of styles, `.say-box` / `.say-row` /
`.say-record` in `app.css`. Each caller passes its own ids (`listen` /
`record` / `say-yours` in the drill, `sb-listen` / `sb-record` / `sb-yours` in
Build), so listeners and checks stay as they were. The drill's level-two
Show me goes in through `left`. Both mics now use `MIC_SVG`, and both carry
the ring the drill animates while recording.

Still separate, on purpose: what sits under the row. The drill has the
weakest-word line, chips that open a sounds box, Slow / History and Next.
Build has chips with a ▸ mark and no sounds box. A change to the row goes
in `sayRow`; a change to the result belongs to whichever page owns it.

v178: Back. *"Sometimes I press next by mistake and there's no way to go
back one."* From the second card on, `‹ Back` (`#prev`) sits beside Next:
under the panel (a plain, narrower button, so Next stays the one to press),
and in the old Next row that road and quiet mode use. It steps `state.index`
back and calls `loadPhrase`, so the card comes back fresh, as if arriving at
it. A take already said there stays filed; nothing is undone. Not added to
Build, where Next starts a new sentence and the last one is gone.

v179: *"it seems to grade me twice on pa"*. The phrase was *Em pot donar
una barra de pa?*, and the chips read una 99 · pa 54 · barra 0 · de 68 ·
pa 100. With `enableMiscue` on, Azure's word list mixes two kinds of entry:
the phrase's own words (scored, or `Omission` when missing) and words it
heard that are not in the phrase (`Insertion`, with a score of their own).
*barra* said as something like *pa* comes back as an Insertion *pa* plus an
omitted *barra*. The app chipped and scored every entry, so the Insertion
looked like the phrase's *pa* graded twice, and could set the dial.

`scoring.score` now splits them: `words` holds only the phrase's words,
`extra` the inserted ones. `attemptScore` also skips Insertions, for
attempts filed before this. The drill's panel and Build show the extras as
one line, *Also heard, not in the phrase: «pa»*, with no chip and no score.
The omitted word still scores 0, so a substitution still costs what it
should.

Also reported, and left as it is at the owner's choice: Azure scores an
unstressed *Em* said correctly, [əm], below one said like English *em*.
That is Azure's model, which the app cannot change. The two options offered
were to show short clitics without counting them toward the dial, or to
hide them. The answer was to leave them scored like any word. See
`notes/audio.md`, *And then the card said `Em` on a hundred*.

v188: four drill bugs from the December 2026 review of v185, and one from
Antigravity's.

- **The Record button is painted from the recorder**, not from whichever tap
  lit it. A repaint can land mid-take (the last go's score, the model audio
  arriving while the mic opens, *Show meaning*) and used to put an idle
  button over a live recording. `renderDrill` reads `state.recorder`, and
  `paintRecord` looks the button up each time. If the repainted card has no
  Record button at all (quiet mode, the shape gate) the take is cancelled.
- **Typing in quiet mode survives the model audio landing.** The card is not
  repainted while the box has words or the focus (iOS drops the keyboard with
  the element and will not reopen it without a tap); Listen's *phone voice*
  mark is put on in place. A repaint you ask for, such as the picture hint,
  carries the draft across.
- **Back to a card already tried in Review today does not put it aside.** Its
  own result says when it is due; the three days were for cards passed over.
- **A take whose audio can't be stored is still filed and scored**, with a
  toast, including when the browser aborts the write with no error. It used to throw and leave *Working on it…* up for good.
- **A silent go (NoMatch) is not one of the day's ten**, and a card queued to
  open Review goes back to its place (`backToFirst`), also when a second
  silent go began before the first was answered. Passing the card after one
  still counts and puts it aside, and a card with nothing but silent goes is
  still new to Review (both from the review of #182).
- **A go keeps its own answer.** "Azure heard nothing" was one flag shared by
  every go being scored, so a first go that lost its signal could be marked
  silent by the second. It is now kept by recording (`scoring.heardNothing`).
- **A silent go never announces level two** (Agy, on #182). Straight after the
  fourth good go the count is still four, so it used to say it again.

Checked in `drill-fixes.js`.
