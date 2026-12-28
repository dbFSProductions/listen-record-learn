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

Left open at v182, closed in v183 (`tools/checks/limits-and-decks.js`):

- **The Worker cut long input without saying.** Fixed on the client, not in
  the shared Worker: `WORKER_LIMITS` in `card-assistant.js` mirrors its caps
  (message 2,500, book page 4,000, reply 800, Real life's ask and place
  1,000); `limitField` in `core.js` shows a count under the box from
  four-fifths of the way, red once over, and `overLimit` refuses to send.
  Feeds and Viquipèdia already cap their own text at a paragraph and are
  left alone.
- **Deck deletion rewrote the library once per card.** `library.removeMany`
  does a deck in one pass and one write; a refused write leaves every card in
  place, in memory and on disk, and the deck manager says nothing more
  (writeJSON has toasted). `remove` is `removeMany` of one.

Codex reviewed #176 (v183) and found two more, both fixed before it merged:

- **High — a half-failed delete could still shorten the stored list.** The
  rollback rewrote the *in-memory* lists, which can be larger than what is on
  disk (a card whose own save was refused is in memory only); that write
  could be refused too, leaving the shortened list stored. `removeMany` now
  puts back the exact stored strings. Pinned in `limits-and-decks.js` with a
  quota at exactly the current usage — it fails on the first version (0 of 3
  cards left) and passes now.
- **Low — Real life's count stayed after the ask box was cleared.** Clearing
  `.value` fires no `input`; the success path now dispatches one.

### Codex on the forks' port (Deb-o-lingo #72, Mum-o-lingo #34, Dad-o-lingo #8)

Codex reviewed the three merged ports too. One finding was the family's,
not only theirs:

- **High — a backup from a sister app could replace the library.** Nothing
  in a backup said which app wrote it, and the forks share their fields, so
  Mum's file restored into Dad's app replaced his library. Xerra's own
  backups have `attempts`, which a fork accepted on its own. From v184
  (Xerra), v80 (Deb), v40 (Mum), v12 (Dad) every backup carries `app` (the
  storage prefix) and `format`; another app's file is refused by name, an
  untagged file of another app's shape is refused, a newer format says to
  update first, and an untagged file of the right shape is accepted with a
  line on the sheet saying it can't tell where it came from.
  `tools/checks/backup-tag.js` here, `codex-review.js` in each fork.
- **Medium (forks) — a take finished after Next/Skip filed under the next
  card.** Xerra's v182 fix, ported.
- **Medium (Mum, Dad) — the offline download could still ask ElevenLabs** if
  its ten-minute rest ran out during the batch. The batch is now Azure-only
  by construction (`speech.azureClip`). Xerra's download was Azure-only from
  v181 and never goes through the ElevenLabs path.

Each fork's `codex-review.js` fails on the merged port for every finding
and passes on the fix.

Codex on #177 (v184): a file tagged with this app but with no `format`, or a
string for one, was still accepted, without the untagged warning. Now only a
file with *neither* tag is legacy; one with either must have a known `app`
and a positive integer `format`. Same in the three forks before they merged.

Codex on the forks' v80/v40/v12 PRs: v182's fix checked only that a take's
*card* was still showing, so take A, slow to process, could finish after take
B on the same card and replace it on screen. The same code was here. Each
Record now bumps `takeSeq`; a take is put on screen, and its score shown, only
if no newer take has started. Both are still filed and scored. Pinned in
`tools/checks/take-order.js` (all four apps), which fails on the old code.
Xerra v185, Deb v81, Mum v41, Dad v13.

Codex on #178: with the counter also guarding the *score*, a retake that
failed to start or was too short left the take on screen "scoring" for good.
The counter now decides only whether a new take may be put up; a score goes
to whichever take is on screen (`state.attempt.id`). `take-order.js` holds A's
score back and cancels B: on the first version the screen stayed pending.

## v190 — saved data, from the 28 December 2026 review and `2026-12-v185-antigravity.md`

Fixed from Antigravity's v185 review: #3 (a card with no deck goes to My
phrases, broken lists are refused), #4 (`removeMany` clears every key before
putting any back), #5 (saving is frozen after a failed restore), #7
(`tx.onabort`), the seeded-before-saved half of #10, and the delete and import
order for books, pages and messages. New in ours: the limit on the history, a
restore keeping newer decks, and book pages outside the sixty-message cap. The
reasoning is at the end of `notes/project.md`.
