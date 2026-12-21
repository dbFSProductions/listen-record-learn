# Codebase Review — `fin·o·lingo` / Xerra (`v185`, `be4e93c`)

*Reviewed 2026-12-21 against commit `be4e93c` (`v185`).*

## Scope & Verification Performed
- Reviewed all client modules under `docs/js/`, `docs/index.html`, `docs/sw.js`, `docs/app.css`, `worker/src/index.js`, `worker/wrangler.toml`, and `tools/gen-content.py`.
- **Executed**:
  - `sh worker/tools/run-tests.sh` — **all 11 suites passed (379 passed, 0 failed)**.
  - Static checks against `docs/sw.js` `SHELL`, `docs/app.css` custom properties / `[hidden]` rules, and `docs/js/content.js` seed keys.
- **Not executed**:
  - `tools/checks/run.sh` (Node `playwright` package was not installed in the review environment).
  - Live iOS Safari, Azure Speech, Gemini, ElevenLabs, and Replicate integration flows.
- **Respecting prior decisions**: Per `notes/reviews/README.md` and `CLAUDE.md`, this review deliberately omits already-fixed `v180`–`v185` items and declined refactors (no-build vanilla ESM, single-file `store.js`/`worker/src/index.js`, ES module cycles, per-IP Worker rate limiting, `Promise.allSettled` in SW install).

---

## High Severity (Data Loss, Crashes, UI Lockups, Broken Flows)

### 1. Stale scoring completion re-renders over an active recording
- **Where**: `docs/js/drill.js:1590-1609` (`handleRecording`)
- **What happens**: If the user taps **Record** for take B while take A is still being scored by Azure, `state.attempt` is still take A while `state.recorder.isRecording` is `true`. When take A's `scoring.score()` resolves, line 1605 only checks `if (!here() || state.attempt?.id !== attempt.id) return;` and calls `render()` — wiping `view.innerHTML` and replacing `#record` (dropping `.recording`), `#ring`, and `#record-label`. Meanwhile, `state.recorder` keeps recording in the background and `state.levelTimer` writes to detached DOM nodes.
- **Contrast**: `loadPhrase` (`docs/js/drill.js:387`) explicitly guards `!state.recorder.isRecording`.
- **Fix**: Guard `state.recorder.isRecording || state.recorder.isStarting` before calling `render()` in `handleRecording` (still setting `state.scoringNow = false` and `state.attempt = attempt` so the score isn't lost if take B is cancelled or too short).

### 2. Dead-end drill screen with no Back/Home navigation (reachable via English-only words)
- **Where**: `docs/js/add.js:612-658` (`saveWord`) and `docs/js/drill.js:402-407` (`renderDrill`)
- **What happens**: `saveWord` permits saving an English-only word (`text: ""`, `translation: "..."`). Clicking **Save and practise now** calls `startDeck(deck, saved.id)`. Because `queueFor` filters via `library.drillable` (`docs/js/store.js:1512-1514`, `p.text.trim()`), the newly saved word is excluded. If that deck has no other drillable cards, `state.queue` is `[]`, `state.deck` stays set, and `renderDrill` renders `<div class="empty"><p>Nothing to drill.</p></div>` with **no topbar, no Back button, and no Home link** — trapping an iOS standalone PWA user until force-quit. (If other cards exist in the deck, it silently drills a different card than the one just saved.)
- **Fix**:
  1. In `renderDrill` (`docs/js/drill.js:404-407`), always include a Back/Home bar (or clear `state.deck` and return to Practice with a toast).
  2. In `saveWord` (`docs/js/add.js:655-658`), don't call `startDeck(deck, saved.id)` when `!saved.text.trim()` (fall back to saving and telling the user to fill in the word before practising).

### 3. `backupProblem` and `library.load` accept phrases without a string `deck`, crashing boot/render
- **Where**: `docs/js/store.js:1240-1261` (`backupProblem`), `docs/js/store.js:1283-1291` (`attemptScore`), `docs/js/store.js:1373-1378` (`library.load`), `docs/js/store.js:1525-1529` (`library.decks`)
- **What happens**:
  - `backupProblem` (`docs/js/store.js:1250-1251`) checks `phrase?.[key] != null && typeof phrase[key] !== "string"` for `deck`, so a missing or `null` `deck` passes validation. `library.load` (`docs/js/store.js:1373-1375`) also omits `typeof p.deck === "string"`.
  - Immediately on render, `library.decks` (`docs/js/store.js:1528`, `a.localeCompare(b, "ca")`) and `deckFamily` (`docs/js/store.js:867-870`, `deck.indexOf(SUBDECK)`) throw `TypeError`.
  - Similarly, `backupProblem` (`docs/js/store.js:1257-1261`) does not verify that `attempt.words` (when present) is an array, or `phrase.notes`/`phrase.replies` are arrays; a non-array `attempt.words` crashes `attemptScore` (`docs/js/store.js:1285`).
- **Fix**: Require `typeof phrase.deck === "string" && phrase.deck` (or coerce missing `deck` to `MY_PHRASES` in `library.load`), validate optional array fields (`words`, `notes`, `replies`), and guard `Array.isArray(attempt?.words)` in `attemptScore`.

### 4. `library.removeMany` rollback restores keys one-at-a-time instead of clearing both first
- **Where**: `docs/js/store.js:1721-1746` (`library.removeMany`)
- **What happens**: Line 1732 runs both writes via bitwise `&` (`!(this.savePhrases() & this.saveAttempts())`). If `savePhrases()` fails while `saveAttempts()` succeeds with a *larger* payload (e.g., prior unsaved attempts were in memory), the rollback loop (lines 1735–1744) removes `xerra.phrases` and tries `localStorage.setItem(KEYS.phrases, storedPhrases)` *before* `xerra.attempts` has been shrunk back. That can hit `QuotaExceededError` again, leaving `xerra.phrases` deleted from `localStorage`. This is the exact bug class already fixed in `importJSON` (`docs/js/store.js:2140-2154`) by removing all target keys first.
- **Fix**: Remove both `KEYS.phrases` and `KEYS.attempts` before calling `setItem` for either, or abort early if `savePhrases()` fails before attempting `saveAttempts()`.

### 5. Failed backup restore leaves mutated in-memory state live for 2.5 seconds before reload
- **Where**: `docs/js/store.js:2119-2161` (`library.importJSON`) and `docs/js/settings.js:714`
- **What happens**: `applyBackup` (`docs/js/store.js:2163-2170`) mutates every in-memory store (`library`, `messages`, `chats`, `books`, `streak`, `settings`, etc.). When a quota failure triggers rollback, `localStorage` is restored, `RestoreFailed` is thrown, and `settings.js:714` waits 2,500 ms before `location.reload()`. Any write during that window (a tap on any toggle, navigation, or `streak.js:50-67`'s timer) persists the **failed backup's in-memory state** over the rolled-back `localStorage`.
- **Fix**: Re-load all stores from the rolled-back `localStorage` immediately inside `importJSON` (or freeze writes via a `restoringFailed` flag in `writeJSON` until reload completes).

### 6. Unhandled IndexedDB failure in `handleRecording` drops the attempt and freezes the Record label
- **Where**: `docs/js/drill.js:1567-1568` (`handleRecording`)
- **What happens**: `await audioStore.putRecording(attempt.id, blob)` is not wrapped in `try/catch` (unlike `docs/js/speech.js:132-134` for `putModel`). If IndexedDB rejects (iOS storage pressure, blocked DB, private browsing), `handleRecording` rejects before `library.recordAttempt(attempt)` and `render()`, losing the take and leaving `#record-label` stuck on `"Working on it…"`.
- **Fix**: Wrap `putRecording` in `try/catch` (toast a storage warning if it fails) so the attempt is still scored, recorded in `localStorage`, and rendered.

### 7. IndexedDB write helpers omit `tx.onabort`, risking permanently hung promises on iOS Safari
- **Where**: `docs/js/store.js:1050-1058` (`idbPut`), `docs/js/store.js:1070-1078` (`idbDelete`), `docs/js/store.js:1090-1098` (`idbClear`)
- **What happens**: Write transactions only attach `tx.oncomplete` and `tx.onerror`. On WebKit/iOS Safari, backgrounding the PWA or hitting quota can abort a transaction via `tx.onabort` without firing `onerror`, leaving awaited promises (`putRecording`, `putPages`, `putGlosses`, `removeMany`) unresolved forever.
- **Fix**: Attach `tx.onabort = () => reject(tx.error || new DOMException("Transaction aborted", "AbortError"));` to all three write helpers.

---

## Medium Severity (Logic Bugs, Race Conditions, Data Inconsistency)

### 8. `NoMatch` (`scoringFailed`) attempts still count toward Daily Review cap and clear `first` queue
- **Where**: `docs/js/store.js:1992-2004` (`library.reviewedToday`), `docs/js/store.js:2030-2041` (`library.recordAttempt`), and `docs/js/drill.js:1568-1601` (`handleRecording`)
- **What happens**: `reviewedToday` (`docs/js/store.js:1998`) counts any attempt with `a.review` without checking `!attemptScoringFailed(a)`. Thus an Azure `NoMatch` go (which `CLAUDE.md` specifies must not count as spoken) still consumes one of the day's 10 review slots, and `recordAttempt` (`docs/js/store.js:2035-2038`) has already popped the card from `library.first` before Azure scoring finishes.
- **Fix**: Exclude `attemptScoringFailed(a)` in `reviewedToday`, and either defer removing from `this.first` until after scoring succeeds or restore it if `scoringFailed` is set.

### 9. `attempt.review` is read from live `state.deck` *after* `await state.recorder.stop()`
- **Where**: `docs/js/drill.js:1499` (`toggleRecording`) and `docs/js/drill.js:1557` (`handleRecording`)
- **What happens**: `toggleRecording` snapshots `{ phrase, asked, peeked, seq }` before awaiting `state.recorder.stop()`, but omits `review: state.deck === REVIEW_DECK`. If the user taps Done/Back while `stop()` resolves, `state.deck` becomes `null` and the take is saved without `review: true`.
- **Fix**: Snapshot `review: state.deck === REVIEW_DECK` in `take` on line 1499 and use `take.review` on line 1557.

### 10. Seed deduplication keys on `p.text` alone and marks `xerra.seeded` before `savePhrases()` succeeds
- **Where**: `docs/js/store.js:1411-1499` (`library.installNewSeedContent`) and `docs/js/content.js`
- **What happens**:
  1. `SEED_PHRASES` already contains two identical Catalan texts across two decks with distinct notes: `"Estrenyeu!"` and `"Aguanteu!"` (both in `Castells · Segon` and `Castells · Ordres`). Because `existing` (line 1451), `seeded` (line 1453), and `seedByText` (line 1424) key solely on `p.text`, users who had `Castells · Segon` before `Castells · Ordres` shipped never receive the `Castells · Ordres` copies, and `seedByText` overwrites the first entry with the second.
  2. Any future Spanish/Italian seed card sharing spelling with a Catalan seed card will be silently skipped by `existing.has(p.text) || seeded.has(p.text)` (and `SEED_RETIRED` / `SEED_REVIEW_FIRST` match across languages).
  3. Line 1496 writes `KEYS.seeded` *before* line 1498 calls `this.savePhrases()` (whose return value is ignored). If `savePhrases()` fails on a full phone, all newcomers are permanently recorded in `xerra.seeded` and never offered again.
- **Fix**: Only update `KEYS.seeded` after `this.savePhrases()` returns `true`; scope seed identity/backfills by `(language, deck, text)` (maintaining backwards compatibility with legacy plain-text entries already in `xerra.seeded`).

### 11. Duplicate `isCached` method in `speech` silently shadows the first definition
- **Where**: `docs/js/speech.js:152-168` vs `docs/js/speech.js:215-222`
- **What happens**: The `export const speech = { ... }` object literal defines `async isCached(phrase, settings)` twice. The second definition (line 215) silently overwrites the first (line 152) and drops the `if (!canSay(voice, settings)) return false;` guard.
- **Fix**: Remove the duplicate method and keep one canonical implementation.

### 12. Unchecked storage writes / wrong delete ordering in `removeAttempt`, `books.remove`, `msg-forget`, and `importEpubFile`
- **Where**:
  - `docs/js/store.js:2050-2055` (`library.removeAttempt`) and callers in `docs/js/phrase.js:70-76, 316-322`
  - `docs/js/store.js:2568-2572` (`books.remove`)
  - `docs/js/message.js:526-530` (`msg-forget`)
  - `docs/js/books.js:525-535` (`importEpubFile`)
- **What happens**:
  - `library.removeAttempt` mutates `this.attempts` in memory and returns `undefined` if `saveAttempts()` fails (so UI hides the attempt until reload); also, deleting the attempt currently displayed in the drill (`state.attempt`) leaves `state.attempt` on screen behind the sheet.
  - `books.remove` deletes IDB pages even if `this.save()` fails.
  - `msg-forget` calls `dropNoteAudio(item)` *before* `messages.remove(item.id)` and does not check whether saving succeeded.
  - `importEpubFile` persists the book record via `books.add()` *before* `await bookStore.putPages(...)` — if IDB fails, a ghost book with no pages remains in `books`.
- **Fix**: Check `save()` return values and revert in-memory arrays on failure before deleting IDB blobs; write EPUB pages to IDB before `books.add()` (or remove the book record in `catch`); clear `state.attempt` in `phrase.js` when its id is deleted.

### 13. Audio playback cancellation gaps (`sayAloud`, Chat `autoplay`, and `browserSpeech.speak` `onSilent` timer)
- **Where**:
  - `docs/js/voices.js:14-38` (`sayAloud`)
  - `docs/js/chat.js:1070-1078` (`autoplay`) and `docs/js/chat.js:1033`
  - `docs/js/speech.js:353-389` (`browserSpeech.speak` / `stop`)
- **What happens**:
  - `sayAloud` and Chat's `autoplay` have no generation/cancellation token across `await speech.modelAudio(...)`. Tapping a slow ElevenLabs/Azure button and then navigating away (`stopEverything()`) or tapping a second clip lets the first clip resolve later and play over the new page or clip.
  - `docs/js/chat.js:1033` autoplays the learner's corrected line (`last.correction.fixed`) via `autoplay(...)`, which hardcodes `partnerVoiceOf(item)` instead of `settings.azureVoice` (inconsistent with the learner's own Listen button at `docs/js/chat.js:751`).
  - `browserSpeech.speak` (`docs/js/speech.js:378-383`) sets an 800 ms `onSilent` timeout that is **not cleared** by `browserSpeech.stop()` (`docs/js/speech.js:387-389`). Stopping speech or navigating away before `onstart` fires triggers a spurious `"No sound came out"` toast 800 ms later.
- **Fix**: Track a monotonic play token incremented by `stopEverything()` and each new `sayAloud`/`autoplay`; pass `voice` into `autoplay`; store and `clearTimeout` the `onSilent` timer inside `browserSpeech.stop()` (and on `onstart`/`onerror`).

### 14. Async language-switch misfiling and missing request-sequence guards in Reader & About me
- **Where**:
  - `docs/js/about.js:191-193, 237-260, 279-322` (`aboutMe.clear`, `nextQuestion`, `makeCards`)
  - `docs/js/reader.js:464-504, 508-554, 731-781` (`readItem`, `writeStory`, `openWiki`)
  - `docs/js/quick.js:344-372` (`readMessage`), `docs/js/books.js:293-313` (`readBookPage`), `docs/js/books.js:524-533` (`importEpubFile`)
- **What happens**:
  - None of those async callers pass the pre-await `language` into `library.add(...)`, `messages.add(...)`, or `books.add(...)` (which default to current `settings.language`). Switching language while a request is in flight files the result under the wrong language.
  - `readItem`, `writeStory`, and `openWiki` lack a sequence guard (unlike `openBookPage`'s `openSeq` at `docs/js/books.js:555`). Opening two items or opening an EPUB while a feed/Wikipedia article loads lets the slower response overwrite `state.message` and yank the user off the current page.
  - Tapping "Start the conversation again" (`docs/js/about.js:191`) while `nextQuestion()` is in flight lets the stale reply append to the newly cleared `aboutMe` transcript.
- **Fix**: Capture `const language = settings.language` before each `await` and pass it into `add()`; add a sequence counter to `reader.js` and `about.js`.

### 15. EPUB importer rejects DRM-free books with obfuscated fonts and uses non-namespace-safe `querySelector("rootfile")`
- **Where**: `docs/js/epub.js:288-297` (`parseEpub`)
- **What happens**:
  1. Line 290 rejects any archive containing `META-INF/encryption.xml` as DRM-protected. Many DRM-free EPUBs (InDesign, Apple Pages, Calibre, publishers with embedded fonts) include `encryption.xml` solely for IDPF/Adobe font obfuscation on `.ttf`/`.otf`/`.woff` files; HTML content documents are unencrypted and parse fine.
  2. Line 296 calls `parseXML(containerText).querySelector("rootfile")` instead of the file's own namespace-safe `byTag(doc, "rootfile")[0]`, which fails if `container.xml` uses a namespace prefix (e.g. `<ocf:rootfile>`).
- **Fix**: Inspect `encryption.xml` and only reject if a non-font resource (or an algorithm other than IDPF `http://www.idpf.org/2008/embedding` / Adobe `http://ns.adobe.com/pdf/enc#RC`) is encrypted; replace `querySelector("rootfile")` with `byTag(..., "rootfile")[0]`.

### 16. Home screen "Listen & read" tile count omits imported EPUB books
- **Where**: `docs/js/practice.js:522-530` (`readerCount`)
- **What happens**: `readerCount()` counts `bookList(settings.language).length` (pasted-page books stored in `messages`) and `messages`, but forgets `books.forLanguage(settings.language).length` (imported EPUBs). A learner who only imports EPUBs sees no book count on the Home tile.
- **Fix**: Add `books.forLanguage(settings.language).length` to the book total in `readerCount`.

---

## Low Severity (Worker Hardening, UX Polish, Consistency, Cleanup)

### Worker (`worker/src/index.js`)
1. **Prototype property lookup on dictionary objects**: `fetchFeed` (`worker/src/index.js:2221`, `FEEDS[source]`), `speakLine` (`worker/src/index.js:2782-2783`, `ELEVEN_VOICES[request.voice]`, `MATXA_VOICES[request.voice]`), and `validatePicture` (`worker/src/index.js:3289`, `GENDER_COLOURS[card.gender]`) index plain objects without `Object.hasOwn` (unlike `ELEVEN_ACCOUNTS` at line 2758). A key like `"constructor"` or `"toString"` is truthy and produces a 502/bad prompt instead of a clean 404/drop. Use `Object.hasOwn(...)` or `Object.create(null)`.
2. **Malformed JSON returns 502/500 instead of 400**: `/feed` (`worker/src/index.js:976`), `/speak` (`worker/src/index.js:1001`), and AI routes (`worker/src/index.js:1039`) call `JSON.parse(raw)` directly; `SyntaxError` is not a `PublicError`, so malformed JSON reports 502 or 500 instead of 400.

### Client UX & Consistency
3. **Blank toast pill when `sayAloud` fails with `failed = ""`**: `docs/js/voices.js:33` calls `toast(failed)` unconditionally, and `docs/js/core.js:231-236` unhides `#toast` even for an empty string — triggered by callers passing `""` (`docs/js/match.js:175`, `docs/js/build.js:265`, `docs/js/sentences.js:822`). Guard `if (!message) return;` in `toast()`.
4. **Inconsistent one-tap destructive deletes**: Phrase sheet (`p-delete`) and pasted books (`book-forget`) require two taps, but the drill/editor delete button (`docs/js/phrase.js:406`, `f-delete`) and imported EPUB delete (`docs/js/books.js:708-714`, `ibook-forget`) delete immediately on one tap.
5. **Podcast `<audio>` not paused on navigation & unchecked URL scheme**: `stopEverything` (`docs/js/core.js:587-595`) doesn't pause `#reader-audio` (or inline message `<audio>` elements), and `docs/js/reader.js:447-453` doesn't check `/^https?:\/\//i` on `item.audio` (unlike `docs/js/message.js:374`).
6. **Non-Catalan "Stories" heading rendered with empty body**: `docs/js/reader.js:161-165` prints the Stories section header and blurb even for Spanish/Italian where `storiesFold()` returns `""`.
7. **Other minor items**:
   - **Stale UI copy**: `docs/js/settings.js:359-360` still says ElevenLabs voices "only appear for Català" (Spanish has 5); `docs/js/message.js:415-416` still refers to retired Matxa ("Catalan ones are a CPU model"); `docs/js/quick.js:273-275` voice-note notice still says text past 2500 chars "won't be glossed" even though `v183` refuses to send >2500 chars.
   - **Missing `limitField`/`overLimit` on other Worker-capped inputs**: `ask.js`, `chat.js`, `about.js`, `add.js`, and `reader.js` (`story-topic`) don't share the `limitField` counter added to Real life / book paste in `v183`.
   - **Settings counts stale after deleting a deck**: `docs/js/deck-manager.js:322-342` refreshes the deck list (`onDone()`) but not the parent Settings fold subtitle or Your data counts.
   - **Export button unhandled rejection**: `docs/js/settings.js:661-669` awaits `library.exportJSON()` without `try/catch` (can fail if IDB `allGlosses()` fails).
   - **Minor code hygiene**: `docs/js/settings.js:493` has a dead expression `event.target.previousElementSibling;`; `docs/js/audio.js:424-429` `Player.playBackToBack` is dead code (never called anywhere); `docs/js/message.js:253` increments `kept++` before `await putRecording` succeeds; `docs/js/replies.js:28, 84` omit `language` when calling `replyKept`; `docs/js/build.js:94` `KIND_ORDER.indexOf` sorts unknown kinds first (`-1`) instead of last; `docs/js/books.js:413` calls `messages.remove` in a per-page loop (one full `localStorage` write per page); `README.md` is substantially outdated ("two builds", "159 phrases", "v0.1").

---

## Strengths Worth Preserving
- **Disciplined XSS & HTML safety**: Consistent use of `escapeHtml`, plain-text rendering of untrusted RSS/Wikipedia/EPUB/LLM output, and strict `https?://` checks on user-clickable links.
- **Solid Worker design & test coverage**: Clean schema validation, sensible timeout budgets nested inside the client's 70s abort window, constant-time passcode comparison via SHA-256, safe `Xerra` / sister-app backwards compatibility, and 379 passing automated tests.
- **Careful iOS Safari PWA engineering**: Explicit handling of Safari SW redirect responses, `AudioContext` / `MediaRecorder` lifecycle, global `[hidden] { display: none !important; }` in `docs/app.css:128`, and exceptionally clear "why" comments capturing field-tested lessons.
