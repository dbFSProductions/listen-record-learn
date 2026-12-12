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
- Not verified and left open: late scoring results landing on the next card,
  Back not cancelling a book page that is still loading, the Worker cutting
  long input without saying.
