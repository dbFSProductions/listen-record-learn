# The project in long form

CLAUDE.md summarises all of this; here is the full reasoning: why work must land on `main`, the two apps, the forks, the palette, running it, the phone, the two version strings, storage.

> **How to read this.** These are the working notes written as each feature was built and reported on from the phone — the *why*, not the *what*. The code is the truth about what the app does now. Notes written before v130 say `app.js` for code that now lives in a page module; the map in `CLAUDE.md` says which. Add new history to the end of the right file here, not to `CLAUDE.md`.

---

## Work is not finished until it is on `main`

**If you want the owner to try something, put it on `main`.** Not on a branch,
not on a branch with a pull request open, not "pushed and ready to merge" —
merged, so GitHub Pages rebuilds and the phone can be reloaded onto it.

This is not a preference about tidiness. It is the whole shape of this project:
the only device that matters runs the published Pages app from `main`, the
`docs/` tree is served straight out of that branch with no build step, and the
notes below spell out at length why the working tree *cannot* be served to the
phone instead — `http://192.168.x.x` is not a secure context, so there is no
microphone and no service worker, which is most of the app. So a branch is a
thing nobody can test. Asking "does this fix it?" while the fix sits on a branch
is asking a question that cannot be answered, and it has been asked more than
once.

What that means in practice, every time:

- **Land it, then report it.** The turn that says "this is fixed, try it" is the
  turn after the merge, not the turn after the push. Say the two version numbers
  in that same message — they are what the phone is checked against.
- **A pull request is a step, never the destination.** Open one if the repo's
  workflow wants the record (it does — every change here has arrived through
  one), and then *merge it*. A PR left open is work that has not shipped.
- **Re-read `main`'s two version strings at the moment of merging** and bump
  past them, as *Running it* below insists. That check is worth most exactly
  when several branches are in flight, which is the situation this rule creates.
- **The exception is work that was asked for as a draft**, or that is genuinely
  unfinished and known to be. Say so out loud when leaving it on a branch, and
  say what is missing — silence reads as "go and look", and there is nothing to
  look at.

---

## There was a second app in this repo

`Xerra/` was the original native SwiftUI app — the reference implementation,
and for most of the project's life impossible to deploy (a 2015 Mac capped at
Xcode 14.2, a phone on iOS 17+). The PWA in `docs/` was built to route around
that and is the only app that has ever run on the phone.

By December 2026 the Swift app had not been built in months and lacked nearly
every feature (level two, Review, Real life, Chat, the reader, Match, Build).
It was removed in v181, at the owner's request, after two code reviews spent
effort on its bugs. Everything is in git history before that commit if
"make it an actual iOS app" ever comes back. What it still provided moved:
its seed phrases are `content/SeedContent.swift` (still Swift syntax, which
`tools/gen-content.py` parses), and the audio algorithms are in
`docs/js/audio.js`, which was a direct port.

---

## Xerra is upstream; the forks follow

There are three apps in this family, in three repos, all cloned side by side
under `~/dev/`:

| repo | app | language |
|---|---|---|
| `listen-record-learn` | **Xerra** — this one | Catalan, Spanish, Italian |
| `deb-o-lingo` | Deb-o-lingo | Spanish |
| `mum-o-lingo` | Mum-o-lingo | Spanish |

**Changes are made here first and rolled out to the other two afterwards.**
Where this file says a feature "came from Deb-o-lingo" or that Deb-o-lingo
"now has this too", that is the history of one particular feature, not the
direction of travel — read those as notes on what already happened, and assume
new work starts in Xerra.

Two consequences worth keeping in mind:

- **The forks can be behind, and being behind is invisible from in here.** The
  way to tell is to diff the shared files (`docs/js/app.js`, `speech.js`,
  `audio.js`, `store.js`, `card-assistant.js`) against the fork's copy, or to
  read the fork's own working notes, which record what it has taken.
- **The Worker is shared and is on a deploy trigger**, so a `worker/**` change
  merged here is live for all three within the minute — the forks' *clients*
  can lag their Worker, but never the other way round.

Each app is its own GitHub Pages deployment, so a rollout is not done until
each one has been merged, reloaded on the phone, and checked against its own
version pair in Settings.

---

## Layout

```
content/              SeedContent.swift  ← source of truth for all phrases

docs/                 The PWA. Served by GitHub Pages, no build step.
  index.html          Shell, ~50 lines. All UI is rendered from JS.
  app.css             Single stylesheet.
  js/app.js           Views, routing, drill loop, canvas rendering (largest file)
  js/audio.js         Recording, playback, waveform + pitch analysis
  js/speech.js        TTS and scoring; Azure SDK wrangling
  js/card-assistant.js Client for AI-assisted study-card completion
  js/store.js         localStorage (metadata) + IndexedDB (audio blobs)
  js/print-pdf.js     The print sheet as a PDF the app writes itself
  js/content.js       GENERATED — do not hand-edit, see below
  sw.js               Service worker, offline cache
  vendor/             Azure Speech JS SDK, jsPDF, and the PDF's fonts — vendored deliberately

tools/gen-content.py  Regenerates docs/js/content.js from SeedContent.swift
worker/               Cloudflare Worker; keeps the Gemini key out of the PWA
```

No package.json, no bundler, no test runner. Vanilla ES modules loaded directly
by the browser. Keep it that way unless there's a real reason not to — the lack
of a build step is why this deploys to a phone at all.

### The palette is Deb-o-lingo's

`docs/app.css` wears the sister fork's colours: bright primaries, chunky
buttons with a solid darker slab underneath, coloured tab pills, Nunito
(vendored in `docs/vendor/fonts/`). The senyera red and gold are gone from the
chrome. The two apps' palettes are meant to stay in step — change a colour here
and change it there.

Two things to know before "fixing" it:

- **`--teal` is in both palettes now.** It was the one colour the two forks
  didn't share while quiet mode was Xerra-only; Deb-o-lingo has quiet mode and
  the Review strip since its v52, both in teal, so everything in the palette
  is meant to stay in step. `--pink` reached Deb-o-lingo with the gender cue.
- **White on these fills does not clear 4.5:1**, and that is the accepted
  trade-off of the look, not an oversight. The `-ink` variants are the darkened
  versions, and they are what text on the page background uses.
- Each strong colour has a `-dark` twin (`--green-dark`, `--blue-dark`, …).
  That twin is the *underside* of a pressable control, not a shade for text.
  Buttons, tabs and the record circle all lose the slab and translate down on
  `:active`; keep the pair in sync or the press stops looking like a press.

Structure stayed Xerra's — the `.sec-*` section accents, the `page-head`
banners and the section accents are all still here, just repainted. (The deck
meters went with the deck scores — see below.) Add gets its
own orange now instead of borrowing Settings' colour. Phrases' blue outlived
its tab: `--phrases-ink` is what every `.link` and every "Listen for" note is
painted with, so the variable stays even though `.sec-study` has gone.

**The Worker serves both apps.** The sister fork Deb-o-lingo has no `worker/`
of its own — it ships a verbatim copy of `docs/js/card-assistant.js` pointed at
this same deployment, which works because the Worker takes the target language
per request and because GitHub Pages serves both apps from the one
`https://dbfsproductions.github.io` origin already in `ALLOWED_ORIGINS`. So:
narrowing that list, changing the passcode, or reshaping the `/complete-card`
and `/chat` payloads breaks the other app too. Both share the one rate limit.

---

## Running it

```bash
cd docs && python3 -m http.server 8791
# then open http://127.0.0.1:8791
```

Port 8791 rather than 8765, which is often taken by another project on this
machine. Must be `127.0.0.1` or `localhost` — microphone access requires a secure
context, and those are treated as secure. A `file://` open will not work.

### On the actual phone

The phone runs the published GitHub Pages app
(`https://dbfsproductions.github.io/listen-record-learn/`) — a proper secure
context, so microphone and service worker just work. Merge to `main`, let
Pages rebuild, reload on the phone. **`main` is the only place anything can be
tried from** — see *Work is not finished until it is on `main`* at the top.

Don't try to serve the working tree to the phone over the LAN instead:
`http://192.168.x.x` is **not** a secure context, so the app loads and plays
audio but cannot reach the microphone — `navigator.mediaDevices` is undefined
and the app reports "Couldn't start recording." A self-signed certificate
doesn't fix it; untrusted HTTPS also blocks service worker registration. A
`tools/serve.py` that solved this with a locally-trusted CA existed before
Pages was set up; it was removed as a dead workflow (recoverable from git
history if ever needed).

**The service worker caches aggressively.** When iterating, either hard-reload
or tick *Update on reload* in DevTools → Application → Service Workers.
Confusing "my change didn't apply" symptoms are nearly always this. Bump the
cache name in `sw.js` when shipping changed assets.

**Two version strings, bumped together:** `VERSION` in `sw.js` and `VERSION` in
`docs/js/version.js`. They aren't derived from each other — `sw.js` is a classic
worker and can't import an ES module, and inlining one into the other needs the
build step this app deliberately doesn't have. Settings shows both instead, as
*Running* (the executing JavaScript) and *Installed* (read back from
`caches.keys()`), so forgetting one shows up as two different numbers on the
screen rather than silently. That panel is also the answer to "is the fix in, or
has my phone not caught up?" — after a deploy the installed number moves first,
and the gap is the reload you still owe.

**Say the two numbers out loud whenever you hand work over.** Every pull
request and every merge should end with the pair written out — `js/version.js`
first, then `sw.js`'s — because that Settings panel is the only way to tell
"the fix is in" from "the phone hasn't caught up", and the check is worthless
without knowing what number to expect. So: state them in the PR body, and state
them again when reporting a change as done, rather than leaving them to be dug
out of the diff. `.github/pull_request_template.md` has a slot for them (and
for the "does this touch `worker/**`" question) so the PR half is structural
rather than a thing to remember. Same rule in Deb-o-lingo.

**The number is only good against `main` as it stands when you merge, and two
branches will pick the same one.** Bumping is not the part that goes wrong —
both sides of the collision that prompted this had bumped. What goes wrong is bumping
relative to what your branch started from: #48 and #49 were cut from the same
v59 and both wrote v60, so whichever landed second merged its bump as a no-op
and shipped a changed `app.js` under a cache name the phone already had
installed. Cache-first then served the old bundle, with the Settings panel
agreeing that everything was fine — the one symptom the two numbers exist to
make visible, hidden by the two numbers being right.

So, before merging anything under `docs/`: read `main`'s two strings again and
bump *past* them, and re-check after any rebase or merge of the base branch. If
it has already happened, the fix is a bump-only commit on top (#50) rather than
anything clever. A change that touches no shipped asset — this file, the PR
template, `tools/` — needs no bump at all, and that is the other half of the
rule: the number tracks what the phone downloads, not what the repo did.

Bumping it is necessary and, on its own, was once not sufficient — see the
mixed-bundle gotcha below. A local run from a fresh browser profile cannot
show you any of this: the way to test a deploy is to serve the *old* tree,
let the worker install, swap the directory for the new tree and reload.

---

## Storage

Plain JSON, not a database — `phrases.json` and `attempts.json` alongside
`ModelAudio/` and `Recordings/`. Chosen so state survives the weekly reinstall
that free Apple provisioning forces, with no migration to get wrong.

Web app equivalent: `localStorage` for metadata, IndexedDB for audio blobs, with
export/import in Settings because iOS will evict a web app's storage under
pressure. If you touch the schema, keep export/import working — it's the only
backup the user has.

---

---

## v159 — the service worker's vendor cache and navigations

Vendored files under `docs/vendor/` that are not in `SHELL` (the Speech
SDK, jsPDF, fonts) now live in `xerra-vendor-v1`, a cache that survives a
version bump, so each update no longer re-downloads the SDK. It is served
cache-first for good: **a changed file under `docs/vendor/` must bump
`VENDOR_CACHE` in `sw.js` too**, or the phone keeps the old one.
Navigations are fetched by URL with `cache: "no-cache"`; a redirected
response is handed back as a redirect (Safari refuses a followed response for
a navigation). Neither has been exercised anywhere: the checks block the
service worker. Watch Settings → Version after this lands.

---

## v186 — Warm Mediterranean & Tactile UI refresh

Replaces the flat Duolingo-style primaries and Nunito with a warm
paper/charcoal palette (`#f6f2eb` / `#131619` canvas, `#fffefb` / `#1c2126`
elevated cards), sunlit accents (emerald `#1d9a6c`, cobalt `#2474d6`,
terracotta `#e46b2e`, saffron `#f2b632`, plum `#7e57c2`, sea-glass
`#0f9690`), and a vendored variable font pairing: **Plus Jakarta Sans** for UI
and **Fraunces** for phrases (`docs/vendor/fonts/`). `nunito-latin.woff2` was
removed; `pdf-fonts.js` still embeds Nunito for PDF export.

- **Drill studio separation:** Listen (emerald), Record (terracotta hero, red
  while recording), Yours (cobalt), and Next (deep ink `--text` on `--bg`).
- **Hierarchy fixes:** nested child decks (`.rows-spaced .row.filled.nested`)
  step down to tinted elevated cards with a `4px` `::before` accent bar; the
  Practice path's `START` callout clears `.unit-banner` via `.path` top
  padding; the drill topbar fits on one row at 390px.
- **Porting to `deb-o-lingo` and `mum-o-lingo`:**
  1. Copy `docs/vendor/fonts/plus-jakarta-sans-latin.woff2`,
     `fraunces-latin.woff2`, and both `LICENSE-*.txt` files; remove
     `nunito-latin.woff2`.
  2. Replace `SHELL`'s font entry in `sw.js` and bump `VERSION` and
     `VENDOR_CACHE`.
  3. Port `docs/app.css` (same class names and `[hidden]` rules; check any
     fork-specific rules such as parrot/medals classes).
  4. Update `docs/index.html` (media-matched light/dark `theme-color`),
     `docs/manifest.webmanifest` (`#f6f2eb` / `#1d9a6c`), and any hardcoded
     light-ink hex maps (`DECK_INK` in `deck-manager.js`, `INK` in
     `print-pdf.js`).
  5. Update the header logo `img` dimensions if resized (`44×44` here).


## v190 — the history has a limit, and backups keep newer decks

From the review of 28 December 2026 (*"We should be able to purge old attempts,
there's no point keeping recordings beyond 5 old"*).

**The newest five goes of each phrase are kept.** Every go used to be stored
for good, about 1 KB each, in a localStorage of about 5 MB: at a few thousand
the phone was full and nothing saved. `library.prune` runs at start, before
anything else saves, and for a phrase each time a go is recorded. What it lets
go is folded into `library.past` (`xerra.past`): how many, how many good, the
best, first and latest score, and the Review ladder as far as the last finished
day. Everything that read the whole history (level two, `reviewOf`, best score,
Weak spots, *up N points since your first go*) reads the summary plus the five,
and gives the same answer; `history-limit.js` compares the two over 300 random
histories. Three choices worth knowing:

- Goes from today all stay until tomorrow. A score may still be on its way, and
  the day's count and a lesson's result are read off today's goes.
- The sound-by-sound detail is dropped after its day. Only the go just made
  ever shows it.
- The shorter list is written before the summary. On a full phone nothing fits
  until it has been. If either write is refused, both keys go back.

The recordings are deleted after, from a list on disk (`xerra.purgedAudio`), so
closing the app part way leaves none behind.
`prune` only lists them: a restore starts the deleting once all of it has
fitted, or a rolled-back one would lose the audio of a go it put back.

**Backups are format 2**: they carry `past` and `seeded`. An older app would
drop `past` and the levels with it, so it must refuse the file. Format 1 and
untagged files are still read. `seeded` is what lets a restore bring back the
decks that shipped after the backup; for a backup without it, its date
is held against when each deck shipped (`DECK_ARRIVED` in `store.js`): a card
from a later deck is newer, any other card missing from the file was deleted.
The first version asked the phone instead (on it now and not in the file means
newer), which on a new phone, holding every built-in card, brought back all the
deleted ones (Claude review of #181). One gap: a deck that had shipped but not
yet reached the phone when it was backed up counts as deleted.

**Pages of a pasted book are not counted in the sixty messages.** Past the
newest thirty, a page's reading moves to the gloss store under `page:<id>` at
start (`messages.packPages`) and is fetched when the page is opened.

**A restore that is rolled back freezes saving until the reload**
(`storageHealth.frozen`), because memory still holds the backup.

## v191 — leftover recordings are cleared after thirty days

`clearPurgedAudio` deletes the recordings of goes the app let go, so it only
knows the ones it had listed. Two kinds stayed for good, unseen: a go recorded
while the phone was too full to save it (the audio is written first), and a go
missing from a backup that was then restored. `library.sweepRecordings` runs
once at start and looks for recordings no go points at. dbFS agreed to it on
28 December 2026.

**It notes them first (`leftoverAudio`, id to date) and deletes one only when it
has had no go for `LEFTOVER_DAYS`.** The first version deleted at once, and did
nothing if the history was missing or unreadable. Claude's review showed that
held for one opening: the next go writes a list of one, every older recording
then looks like a leftover, and the backup restored afterwards has no audio left
to go with it. Waiting covers that, restoring the wrong backup and then the
right one, a go another tab holds but hasn't saved, and a go still being saved.
The list isn't in the backup. Lost with the rest, it only starts the thirty
days again.

Voice notes (`msg:`) share the store and are left alone: `keepNoteAudio` clears
the ones whose message has gone the next time one is kept.
