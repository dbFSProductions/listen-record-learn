# Code reviews

Outside reviews of the repo, kept with what came of them. Each was read
against the code before anything was changed; a finding is not a fact until
it has been checked.

## December 2026 — Codex and Antigravity, of v180

`2026-12-codex.md` and `2026-12-antigravity.md`. Both were run against
`5fc8998` (v180). Fixed in v181:

| finding | where | check |
|---|---|---|
| Download for offline sent ElevenLabs requests with Mix voices on (it only looked at the drill voice) | `speech.prefetch`, Settings | `review-fixes.js` |
| A damaged backup (`phrases: [null]`) was accepted and then stopped the app at start | `backupProblem`, `library.load` | `review-fixes.js` |
| A restore failing part way left the library half replaced; now all or nothing, rolled back, page reloads | `library.importJSON` | `review-fixes.js` |
| Settings → Import replaced everything without saying what; now a sheet with the counts and Replace / Cancel | `settings.js` | `review-fixes.js` (screenshot) |
| A refused write (storage full) was a console warning; now counted and toasted | `writeJSON`, `storageHealth` | `review-fixes.js` |
| Delete removed audio before saving the list | `library.remove`, `removeAttempt` | — |
| `print-pdf.js` was loaded at every boot but not in `SHELL`, so a first offline start after an update failed | `deck-manager.js` loads it on the print page | `review-fixes.js` |
| A second tap on Record while the first waited for the mic left the mic open with nothing to close it | `Recorder.start` / `cancel`, `stopEverything` | `review-fixes.js` |
| *Show me the picture* at level two / quiet printed the Catalan word in its gender line | `pictureBlock(…, { withhold })` | `review-fixes.js` (screenshot) |
| Quiet mode + level two: Show me left the phrase hidden under a second Show me | `drill.js` | `review-fixes.js` |
| Two EPUBs sharing a first page were one book, and the second overwrote the first | `importEpubFile` | — |
| The streak stopped at 401 days: the run's own start was pruned | `streak.addStudy` | `review-fixes.js` |
| Add a word: a second English-only card was "already in the library" | `add.js` | `review-fixes.js` |
| `var(--muted)` undefined; feed links and audio not checked for `http(s):`; the service worker cleared every cache on the origin, not only `xerra-*`; the maskable icon not in `SHELL` | | — |

Not taken, and why:

- **Every Swift finding.** The native app was removed in v181 instead.
- **Antigravity's refactoring section** (split `store.js` and the Worker,
  remove import cycles, regroup `state`). No visible change for a lot of
  risk; `CLAUDE.md` already says the cycles are fine.
- **Per-IP rate limiting in the Worker.** Three users; the shared limit works
  as a spending cap.
- **`Promise.allSettled` in the service worker install.** Deliberate, per its
  own comment.
- The long tail (feed-parser edge cases, phoneme rules, PDF typesetting,
  Worker timeouts, chat/about/story races): real but minor. Read the review
  before next touching that feature.
- Not verified and left open at v181: late scoring results landing on the next card,
  Back not cancelling a book page that is still loading, the Worker cutting
  long input without saying.

## December 2026 — Codex's follow-up, of v181

A comment on PR #173, run against `bf4cf88`. It reproduced what v181's own
checks had simulated too kindly. Fixed in v182, each pinned by
`tools/checks/review-followup.js` (which fails seven of its fifteen on v181):

| finding | fix |
|---|---|
| Rollback after a quota failure lost the library: it cleared only the keys the snapshot held, so a key the import created (attempts, on a profile with none) kept ~5 MB and the old phrases no longer fitted — while saying "nothing was changed" | every `xerra.*` key is cleared before the copy goes back, and each key is read back; the message says what could not be restored if any |
| A take finished after Next was filed against the next card | `toggleRecording` reads the card (and its question state) before awaiting Stop; `handleRecording` files against that card and touches the screen only if it is still showing |
| Delete removed audio even when the list write was refused | `savePhrases` / `saveAttempts` return whether they saved; audio goes only after both did |
| Two EPUBs with the same title and first page became one book | matched on every page's hash only |
| Back while a book page's gloss loaded was undone when it arrived, and moved the saved position | `openBookPage` acts only for the latest request, from where it was asked |
| A numeric `deck` passed backup validation and broke deck sorting | the string fields of a phrase are checked when present (`notes` is a list and is not) |
| The offline download counted a clip the cache refused | counted only when read back from the cache (`speech.isCached`) |
| What a backup leaves out was said only on import | said under Export too |

Still open: the Worker cutting long input without saying, deck deletion
rewriting the library once per card.

## Standing review on every pull request

From December 2026 a Codex reviewer is set up to comment on new pull
requests against `main`. Check that its review has actually arrived before
merging rather than assuming it did. Its comments are read like any outside
review: a finding is fixed on the branch or declined with a reason in the
pull request, and anything kept is recorded here.
