# Antigravity Code Review (`5fc8998`, `v180` / `xerra-v180`)

Independent full-repository review of `listen-record-learn` covering the PWA (`docs/`: 37 source files, 28,027 lines), Cloudflare Worker (`worker/src/index.js`: 3,465 lines, plus `worker/wrangler.toml`), native iOS SwiftUI app (`Xerra/`: 8,399 lines across `.swift` files, plus `Xerra.xcodeproj/project.pbxproj`), and build/test tooling (`tools/gen-content.py`, `tools/checks/`, `worker/tools/`).

Existing checks run against `HEAD` `5fc8998` pass (408 Worker unit checks across 10 suites and 543 Playwright browser checks across 27 scripts), but they run with blocked service workers (`serviceWorkers: "block"`), stubbed APIs, and no iOS build/runtime tests—leaving real bugs in offline precaching, async view lifecycles, Worker security/timeout budgets, EPUB parsing, Swift recording/persistence, and CSS dark-mode legibility.

---

## 1. Bugs

### Critical / High

1. **`[SW]` Boot-graph module `print-pdf.js` missing from `SHELL` precache + eager ~500 KB font boot load**
   - **Locations**: `docs/sw.js:16-59, 95`, `docs/manifest.webmanifest:15`, `docs/js/app.js:18`, `docs/js/deck-manager.js:4`, `docs/js/print-pdf.js:13-17`
   - **Cause**: `deck-manager.js:4` statically imports `./print-pdf.js`, which statically imports `../vendor/fonts/pdf-fonts.js` (`print-pdf.js:17`). Because `app.js` -> `settings.js` -> `deck-manager.js` is static, both files load on every cold boot despite `print-pdf.js:13-15` stating they should load only when Print opens. Meanwhile, `./js/print-pdf.js` (and `./icons/crest-512-maskable.png`) are omitted from `SHELL` (`sw.js:16-59`).
   - **Impact**: After an update `activate`s and deletes the previous `VERSION` cache (`sw.js:95`), `./js/print-pdf.js` is not in the new cache and offline boot fails. On first install before the SW controls the page, `pdf-fonts.js` also misses `VENDOR_CACHE`.
   - **Fix**: Dynamically `import("./print-pdf.js")` inside `deck-manager.js` only when opening Print/PDF (matching the documented design), and/or add `./js/print-pdf.js` and `./icons/crest-512-maskable.png` to `SHELL`.

2. **`[SW]` Broken partial updates (`Promise.allSettled`), shadowed offline navigations, and `206` cache throws**
   - **Locations**: `docs/sw.js:80-99, 111-150`
   - **Cause**:
     - `install` (`85-86`) uses `Promise.allSettled(...)` followed unconditionally by `self.skipWaiting()`, so failed fetches still activate an incomplete offline cache while `activate` (`95`) deletes the working prior cache—plus every cache on the origin `!== VERSION && !== VENDOR_CACHE` (risking sibling apps on the same GitHub Pages origin).
     - `install` stores `./?v=xerra-v180` / `./index.html?v=xerra-v180`, whereas online `navigate` (`122`) puts the un-busted `request`. Offline fallback `caches.match(request, { ignoreSearch: true })` (`127`) returns the older install-time entry first in CacheStorage order.
     - `if (response.ok)` (`120, 144`) allows `206 Partial Content`, where `cache.put` throws `TypeError`; `cache.put` calls are not wrapped in `event.waitUntil(...)`; 5xx `navigate` responses do not fall back to cache; and `/vendor/` matching (`135`) uses `.includes("/vendor/")`.
   - **Fix**: Require `Promise.all` for critical shell assets, cache canonical un-busted request keys consistently, check `response.status === 200` + `event.waitUntil(...)`, fall back on `response.status >= 500` for navigations, and scope cache cleanup/matching to `xerra-*` prefixes and `./vendor/`.

3. **`[Worker]` `HF_TOKEN` forwarded to unvalidated Gradio URLs & `javascript:` XSS via feed `<link>`**
   - **Locations**: `worker/src/index.js:2283, 2288, 2310, 2315, 2959-2967`; `docs/js/message.js:376, 402`; `docs/js/reader.js:453`
   - **Cause**:
     - `speakWithMatxa` (`2963-2966`) sends `Authorization: Bearer ${token}` (`HF_TOKEN`) to whatever `url` the Gradio SSE stream returns, without checking protocol or hostname against `host`.
     - `parseFeed` slices RSS `<link>` (`2288`) and Atom `<link href>` (`2310, 2315`) with no scheme check (unlike `<enclosure>` at `2283`), and `message.js:402` renders `<a href="${esc(item.source.link)}">`. `esc()` only escapes HTML characters, not URL schemes (same lack of `https?://` validation on audio `src` at `message.js:376` and `reader.js:453`, including from imported JSON backups).
   - **Fix**: Validate `https:` and expected hostname before attaching `Authorization` in `speakWithMatxa`. Enforce `/^https?:\/\//i` in `parseFeed` and via a client-side `safeHttpUrl()` helper in `message.js`/`reader.js`.

4. **`[Worker]` TTS edge cache key ignores tuning/format env vars while hashing unused `speed`**
   - **Locations**: `worker/src/index.js:2690-2710, 2744-2752, 2780-2787, 2863-2871, 3072-3082`
   - **Cause**: `speakLine` (`2708`) hashes `{ model, ...withoutAccount(request) }`, omitting `ELEVEN_INPUT.output_format`, `MATXA_INPUT` (`temperature`, `length_scale`), and `REPLICATE_VOICE_INPUT`. Changing those env vars in `worker/wrangler.toml` serves stale 30-day cached clips (contradicting lines `2690-2692`). Conversely, `speakLine` hashes `request.speed`, yet `speakWithEleven` (`2780`) ignores `request.speed`, causing cache misses for identical audio when `speed !== 1`. Also `JSON.parse(env.*_INPUT)` (`2505, 2747, 2866, 3075`) does not reject arrays or primitives.
   - **Fix**: Include validated serialized tuning/format inputs in the cache hash, pass/omit `speed` consistently per provider, and validate parsed JSON env vars are plain objects.

5. **`[PWA]` `settings.prefetch()` fires paid ElevenLabs Worker requests when `mixVoices` is enabled**
   - **Locations**: `docs/js/settings.js:614-636`, `docs/js/speech.js:177-193`, `docs/js/store.js:2739, 2944-2967`
   - **Cause**: `settings.js:622` only checks `voiceProvider(settings.azureVoice) === "worker"` before calling `speech.prefetch(phrases, settings, ...)`. Because `mixVoices` defaults to `true`, `modelAudio` uses `voiceFor(phrase, settings)` and routes ~2/3 of phrases to ElevenLabs Worker voices whenever `hasAssistant` is true—violating the explicit contract in `speech.js:179-185` and `settings.js:616-621`. `#s-prefetch` also lacks a double-click lock, `isConnected` guard, early abort on auth/network errors, and error reporting (prints `"Done — those phrases now work offline."` even if all fetches return `null`).
   - **Fix**: Force Azure-only voice selection inside `prefetch`, disable `#s-prefetch` while running, check `isConnected`, and abort/report fatal auth or network failures.

6. **`[PWA]` Silent `localStorage` write failures, non-atomic/under-validated `importJSON`, and IDB abort/order bugs**
   - **Locations**: `docs/js/store.js:1050-1098, 1143-1157, 1171-1177, 1613-1624, 1916-1920, 1961-2001`
   - **Cause**:
     - `writeJSON` (`1171-1177`) swallows `QuotaExceededError` / storage failures with `console.warn`, letting memory state diverge silently from `localStorage`.
     - `library.importJSON` (`1961-2001`) validates only `Array.isArray(parsed.phrases)` (not item shape; malformed elements crash `drillable()`/`deckFamily()`), overwrites in-memory singletons and 15+ `localStorage` keys *before* `await bookStore.putGlosses(parsed.bookGlosses)` (`1981`), leaving partial state if quota fails or IDB rejects.
     - `idbPut`/`idbGet`/`idbDelete`/`idbKeys`/`idbClear` (`1050-1098`) lack `tx.onabort` handlers (promises hang if Safari aborts on quota/`versionchange`); `idbGet` resolves `request.result || null` (dropping falsy values); `bookStore.allGlosses`/`putGlosses` (`1143-1157`) open N+1 / N separate transactions.
     - `library.remove` (`1613-1624`) and `removeAttempt` (`1916-1920`) `await` IDB deletes before saving `localStorage` (blocking UI deletion if IDB errors), and `library.remove` leaks deleted IDs in `this.aside` and `this.first`.
   - **Fix**: Propagate storage errors from `writeJSON`; validate and snapshot before mutating in `importJSON` (batching IDB writes in one transaction); wire `tx.onabort` across all IDB helpers; update `localStorage` before best-effort IDB cleanup in `remove`/`removeAttempt` and prune `aside`/`first`.

7. **`[PWA]` Recording, playback, and read-aloud lifecycle races (`Recorder`, `Player`, `voices.js`, `drill.js`, `quick.js`, `chat.js`, `sentences.js`)**
   - **Locations**: `docs/js/audio.js:46-120, 352-405`; `docs/js/core.js:558-566`; `docs/js/voices.js:14-38, 71-133`; `docs/js/drill.js:755-820, 1478-1584`; `docs/js/quick.js:290-332`; `docs/js/chat.js:842-886, 1082-1134`; `docs/js/sentences.js:754-809`
   - **Cause**:
     - `Recorder.start()` (`audio.js:46-72`) has no `cancelled`/`starting` lock while awaiting `getUserMedia`, `stopEverything()` (`core.js:561`) skips `cancel()` if `!isRecording`, and `teardown()` (`audio.js:114-120`) never disconnects `createMediaStreamSource` nodes. Calling `cancel()` while `stop()` awaits `onstop` sets `this.mediaRecorder = null`, causing `this.mediaRecorder.mimeType` (`100`) to throw `TypeError` and hang `stop()`'s Promise.
     - Every recording caller (`drill.js`, `quick.js`, `chat.js`, `sentences.js`) lacks double-tap locks during `start()`/`stop()` and post-`await` view checks. In `drill.js:1548-1583`, leaving or switching cards during `putRecording`, `analyse`, or `scoring.score` leaves `state.attempt` non-null (not cleared by `#back`, `#done`, `finishLesson`, or `goHome()`), so `state.attempt?.id === attempt.id` still passes and overwrites the new screen or regenerates `renderComplete()`/`announceLevelUp()`.
     - `Player.unlock()` (`audio.js:360-361`) calls `audio.pause()` when `SILENCE` settles without checking `audio.src === SILENCE`, which can pause a cached clip started on the first tap. `Player.playBackToBack` (`384-389`) creates an uncancellable `setTimeout`.
     - `sayAloud` (`voices.js:14-38`) lacks a cancellation token after `await modelAudio`, shows an empty toast when `failed = ""` (`match.js`, `build.js`, `sentences.js`), and neither `sayAloud` nor `stopEverything()` calls `readAloudControls.halt()` (`voices.js:71-133`) or pauses active `<audio>` elements (`#reader-audio`, `#msg-note audio`, `.msg-audio audio`), leaving `"■ Stop"` stuck and permitting overlapping audio.
   - **Fix**: Make `Recorder` handle `cancelled` during `getUserMedia` and `cancel()` during `stop()`, disconnect audio nodes in `teardown()`, and always call `cancel()` in `stopEverything()`. Extract a shared cancellable recording controller, check `playToken`/`audio.src === SILENCE` in `Player.unlock()`, track/clear `playBackToBack` timers, and centralize playback cancellation across `sayAloud`, `readAloudControls`, and `<audio>` tags.

8. **`[Worker]` Shared global rate limiter across users/sister apps, unrate-limited `/health` & `/feed`, and unguarded `fetch()` limiters**
   - **Locations**: `worker/src/index.js:949-984, 994, 1033, 1038`; `worker/wrangler.toml:118-124`
   - **Cause**: `env.AI_RATE_LIMITER.limit({ key: "speak" })` and `{ key: "card-assistant" }` use static global keys (`20 req / 60s`), allowing one user's session or batch flow to exhaust capacity for every other user and sister app (`deb-o-lingo`, `mum-o-lingo`). Both calls also sit outside `try/catch`, throwing without CORS headers if `AI_RATE_LIMITER` is missing/throws. Meanwhile `/health` (billed Gemini call, `949-967`) and `/feed` (`973-984`, also missing the 24,000-byte body cap) are unrate-limited.
   - **Fix**: Key rate limiters by `CF-Connecting-IP` (plus endpoint group), rate-limit `/health` and `/feed`, cap `/feed` body size, and guard `env.AI_RATE_LIMITER?.limit(...)` inside `try/catch`.

9. **`[Worker]` Gemini fallback starvation, raw `JSON.parse` 500s, HTTP `408` mishandling, and unshared multi-fetch deadlines**
   - **Locations**: `worker/src/index.js:1089, 1125-1146, 1189-1232, 1352..., 2143-2238, 2579-2592, 2828-2834, 2963-2972, 3159-3169`; `docs/js/card-assistant.js:36`
   - **Cause**:
     - With `BATCH_TIMEOUT_MS = 40_000` inside `TOTAL_BUDGET_MS = 60_000`, two primary attempts or a slow timeout leave `< 5s` (`1143`) and skip the fallback model altogether.
     - `callModel` treats HTTP `408` under `response.status < 500` (`1223`) as a non-transient error; swallows invalid 200 JSON as `{}` (`1196`); and all 11 LLM handlers run raw `JSON.parse(outputText)` outside `try/catch` without fence stripping (returning 500 instead of retrying/falling back). `modelChain` (`1089`) crashes if `GEMINI_FALLBACK_MODEL` is `null`.
     - Multi-step fetches (`drawWithReplicate`, `speakWithMatxa`, `speakWithReplicate`) start independent timeouts per step totaling up to 165s (exceeding `card-assistant.js:36`'s 70s client timeout), read `.arrayBuffer()` outside `try/catch`, buffer unbounded bodies before size checks (none at all in `fetchFeed`), pass through `application/octet-stream` MIME types, and do not verify `response.url` hostname after redirects in `fetchFeed`/`discoverFeed`.
   - **Fix**: Cap primary model time so fallback always has budget, treat `408` and malformed LLM JSON as transient/fallback-eligible, wrap `.arrayBuffer()` reads with streaming byte caps + shared deadline, validate redirected feed hostnames, and normalize MIME defaults (`image/jpeg`, `audio/mpeg`).

10. **`[Swift]` Recording/scoring `phraseID` mismatch in `DrillView`, destructive `Library` fallback on decode errors, and force-unwrap URL crash**
    - **Locations**: `Xerra/Views/DrillView.swift:77-81, 316-392`; `Xerra/Models/Library.swift:21-41, 79-83, 104-131`; `Xerra/Scoring/AzurePronunciationScorer.swift:30-40`; `Xerra/Speech/AzureTTSProvider.swift:24`
    - **Cause**:
      - `DrillView.advance()` (`338-352`) stops `player` but leaves `recorder` and scoring/analysis `Task`s running, and `DrillView` has no `.onDisappear` cleanup. Tapping Next while recording and stopping on the next card saves Card A's recording under Card B's `phrase.id`; stale analysis/scoring `Task`s mutate the next card's comparison state. `.onAppear` (`78-81`) also resets `index` and `showTranslation` without a one-time guard.
      - `Library.load()` (`104-119`) silently leaves `phrases = []` on any decode error (`try?`), after which `init()` (`23`) runs `installNewSeedContent()` and calls `savePhrases()` (`39`), permanently overwriting `phrases.json` and wiping all user phrases. `Library.delete(_ phrase:)` (`81`) rewrites `attempts.json` N times inside a loop, and `installNewSeedContent` (`27`) deduplicates across languages by `text` alone.
      - `AzurePronunciationScorer` (`30-40`) and `AzureTTSProvider` (`24`) force-unwrap `URLComponents(string:)!` / `URL(string:)!`, crashing if `azureRegion` contains spaces or invalid URL characters.
    - **Fix**: Cancel `recorder` and active analysis/scoring tasks on `advance()` and `.onDisappear`; isolate bad JSON backups instead of overwriting `phrases.json`; batch attempt deletes; validate/build Azure URLs via safe `guard let url`.

---

### Medium

11. **`[PWA]` Quiet + Level 2 `#show-me` double-question state bug** (`docs/js/drill.js:446, 783-788, 1385-1400`): In Quiet mode on a Level 2 card, clicking `#show-me` sets `revealed = true; peeked = true;` without `state.typed = { shown: true }`. `typing` stays `true`, keeping `phrase.text` hidden while revealing `Listen`/`Slow` and rendering a second `"Show me"` (`#quiet-show`) below the textarea.
12. **`[PWA]` Answer leaks in withheld drill cards** (`docs/js/drill.js:438-457, 743, 1042-1083, 1227-1234, 1360-1373`; `docs/js/pictures.js:42-51`; `docs/js/phrase.js:22`):
    - Tapping `#picture-hint` while `questioned` (`asking`, `typing`, `echoing`) renders `genderCue(phrase)` (`pictures.js:47-50`), printing `<b>${esc(phrase.text)}</b>` (and `phrase.translation`) verbatim.
    - `drillContext` (`drill.js:1360-1365`) shows `phrase.situation` during `echoing` and `answering`; `aspectGateBody` (`1042`) prints `phrase.translation` before `echo`/`answer`; `History` (`743`) opens `showHistory(phrase)` with `phrase.text` as the sheet title.
13. **`[PWA]` `add.js` empty-text duplicate collision & cross-screen `#f-*` / `completeCard` / `askForReplies` races** (`docs/js/add.js:173, 312, 531, 560, 629-635`; `docs/js/pictures.js:476`):
    - `saveWord` (`632-635`) runs `normaliseSentence(phrase.text) === normaliseSentence(text)` even when `text === ""`, rejecting any second English-only capture (`"That word is already in the library."`).
    - `completeCard` (`173`) checks `state.tab !== "add"` (crashes if switching to `Add a word` mid-request); `askForReplies` (`312`) doesn't guard against form reset (`"Save and add another"`); `wireWordFill` (`add.js:531, 560`) and `wirePictureAI` (`pictures.js:476`) look up global `#f-text`/`#f-picture` IDs shared with `editPhrase` (`phrase.js`).
14. **`[PWA]` EPUB parser drops `<div>` prose/XHTML chapters, crashes on `%`, and collides book hashes** (`docs/js/epub.js:58-99, 105, 113-129, 144-165, 296`; `docs/js/books.js:518-529, 546-596, 688-694`):
    - `documentText` (`epub.js:145-163`): parsing XHTML via `"text/html"` leaves `<script/>`/`<svg/>` unclosed so `.remove()` eats following content; mixing `<h1>` + `<div>` prose drops all `<div>`s; the no-blocks fallback runs `tidy()` (collapsing `\n` to `" "`) before `.split("\n")`; nested `<li>`/`<blockquote>` duplicate paragraphs. `resolvePath` (`114`) calls unguarded `decodeURIComponent` (`URIError` on literal `%`); `readDirectory`/`readEntry` (`58-99`) omit bounds and Zip64 EOCD `count`/`at` checks; `readText` (`105`) hardcodes UTF-8; `readEpub` (`296`) fails on namespaced `<ocf:rootfile>`.
    - `importEpubFile` (`books.js:518-528`) deduplicates books solely by `hashes[0]` and writes `books.add` before `bookStore.putPages`; `openBookPage` (`546`, pager at `message.js:586`) only disables the clicked button; `ibook-forget` (`books.js:688-694`) deletes books in one unconfirmed tap with no `try/catch`.
15. **`[PWA]` Navigation/tab leaks, stale `inReader()`/`state.section`, `chat.js` / `about.js` / `story-page.js` / `streak.js` bugs**
    - `goHome()` (`docs/js/app.js:36-55`) leaves `state.celebration`, `state.lesson`, `state.print.showing`, `state.attempt`, and open sheets (`closeSheet()` also omits `player.stop()`/`browserSpeech.stop()`, `core.js:458`). Switching from Real life (`quick`) to Settings/Add (`app.js:72-87`) keeps `state.section === "quick"`, causing `quick.ask()` / `readMessage()` (`quick.js:355-374, 661-675`) to throw or set `state.message` off-tab, and letting `streak.studying()` (`streak.js:47`) tick study time on Home/other tabs (`return Boolean(state.message || state.bookPage)` without checking section).
    - `books.js:321-323` `inReader()` passes across all Reader sub-views, letting `openBookPage`/`readBookPage`/`readItem`/`writeStory`/`openWiki` hijack sibling Reader screens and read post-`await` `settings.language` instead of a captured language. `quick.sendOver` (`quick.js:554`) becomes a dead button if the target card was deleted, or orphans a second-language card if `"Don't keep it"` is tapped mid-request.
    - `chat.js`: `autoplay(last.correction.fixed)` (`1031`) speaks in partner voice instead of learner voice and lacks `log.isConnected` check; `setMode` during `hearing` leaves `#xat-send` stuck disabled (`1103`); `resend()` (`903`) truncates `item.turns` before `turn()` succeeds (Talk mode loses the line on failure); `"Scoring…"` (`858`) is erased on line `859` by `paintLog()`.
    - `about.js`: resetting (`180-193`) during `nextQuestion()` duplicates opening questions; empty `result.reply` (`250`) silently stalls; `makeCards` (`314`) writes to live `settings.language`.
    - `story-page.js`: quiz completion (`319-326`) never flips `session.english = true`, contradicting `"The English is under the story now"` (`307`).
    - `practice.js` / `drill.js` / `phrase.js`: `startDeck` (`practice.js:968`) omits `stopEverything()` and empty-queue guard; `!phrase` (`drill.js:405`) traps the user with no back button; `showHistory`/`showPhrase` (`phrase.js:70-76, 316-322`) reopen closed sheets after deletion and leave deleted `state.attempt` on screen.
    - `message.js`: `keepNoteAudio` (`253`) increments `kept++` before `putRecording`; `reveal()` (`645`) omits `paintBuildOffer()`; `noteUrls` (`272-276`) aren't revoked on exit.
16. **`[PWA]` `drill.js` `loadPhrase` / `pictures.js` / `score.js` / `replies.js` / `build.js` / `sentences.js` / `deck-manager.js` / `settings.js` / `print-pdf.js` guards**
    - `drill.js:363, 375, 387-397`: `loadPhrase` clears `state.loadingModel = false` before checking `loadSeq`; post-attempt model arrival fails to refresh `#comparison` or `#listen` `phone-voice-tag`. `#drill-get-replies` (`972-999`) overwrites replies after `#drill-edit` changes `phrase.text`.
    - `pictures.js:206, 303-321`: `draw()` overlapping `reimagine()` calls `releasePicture(phrase.id)` on the live image and fails to paint; `reimagine()` writes to `library` without checking `slot.isConnected`.
    - `score.js:305, 443`: `renderScore` omits `Omission -> 0` mapping on chips (and lacks `attempt.words ?? []` guard); `wireComparison` & `sentences.js:745` flip `lastChipSlow` even when `busy === "1"`.
    - `replies.js:28, 84`: `repliesBlock` & `keepReply` call `replyKept(reply)` without `language`.
    - `build.js:53, 56, 93, 119, 127`: `decoyOf = {}` collides with `Object.prototype` keys (`"constructor"`); whitespace decoys pass `if (!key)`; `bookBuildItems` lacks `it.english` filter and 4000-char cap.
    - `sentences.js:869, 874`: `solve()` uses `{ fast: true }` instead of `item.voice`/`deck`; `next()` omits `stopEverything()` on round end.
    - `settings.js:610, 638-666` & `card-assistant.js:47`: `s-voice-test` shows stale `speech.lastError`; `s-clear`/`s-export` omit `try/catch`; `s-import` doesn't clear `event.target.value`; `card-assistant.js:47` turns non-JSON 200 responses (HTML proxies) into `{}` so `/health` falsely passes.
    - `deck-manager.js:310-330, 378` & `print-pdf.js:80, 140, 155, 296`: `confirmDeleteDeck` lacks `try/catch` and leaves Cancel/backdrop enabled; `renderPrint` allows exporting a 0-card PDF; `print-pdf.js` skips `.normalize("NFC")` (splitting decomposed accents between `Nunito` and `DejaVu`), leaves orphan headings at top of columns, overflows deck `count`, and leaks `<script>` on load failure.
17. **`[PWA]` `speech.js`, `store.js`, and `phonemes.js` domain logic bugs**
    - `speech.js:102-116, 224-228, 349-354`: `making` Map race when concurrent `modelAudio` callers join a failing `warmAzureNext` and delete a newer entry in `finally`; `browserSpeech.speak` leaks its 800ms `onSilent` timer across `stop()` and fires `onSilent` twice on real `onerror`.
    - `store.js:1357, 1681, 1785, 2097, 2505, 3061-3112`: `spokenFor` (`3107`) skips `ALPHABET_DECK` letter substitution if a partial `sayAs` rule matched, and `spokenText` (`3071`) strips only trailing punctuation on `whole` rules (leaving leading `¿`/`¡`); `reviewSession` (`1785`) drops phrases whose only attempts failed with `NoMatch`; `installNewSeedContent` (`1357`) keys `existing` only on `text` across languages; `streak.replace` (`2505`) accepts impossible calendar dates and `Infinity`; `aboutMe.replace` (`2097`) omits `Array.isArray`.
    - `phonemes.js:87, 96-98, 115, 119, 141, 173`: leading elided clitics (`l'amor`, `l'hora`, `l'exemple`) evade `R_SAID` and `^`-anchored Catalan rules (marking final `-r` silent); `CATALAN_SPELLING` `[^àáéíóú](a|e|es)$` skips `família`; `ITALIAN_SPELLING` `/(?<![gns])g(?=[eéiì])/i` suppresses `oggi`, `formaggio`, `mangiare`.
18. **`[Swift]` `Recorder`, `Player`, `AudioSessionManager`, `Keychain`, `AppSettings`, `AppleSpeechScorer`, `AppleTTSProvider`, and `AudioAnalysis` bugs**
    - **Locations**: `Xerra/Audio/Recorder.swift:21-64, 100-115`; `Xerra/Audio/Player.swift:18-65`; `Xerra/Audio/AudioSessionManager.swift:7-18`; `Xerra/Support/Keychain.swift:6-44`; `Xerra/Support/AppSettings.swift:30-42`; `Xerra/Models/Language.swift:9-10`; `Xerra/Models/Attempt.swift:74`; `Xerra/Scoring/AppleSpeechScorer.swift:38-97`; `Xerra/Speech/AppleTTSProvider.swift:14, 49-88`; `Xerra/Audio/AudioAnalysis.swift:17, 247-266`
    - **Cause**: `Recorder` ignores `prepareToRecord()`/`record()` `Bool` results, lacks a double-start lock during permission, leaks `meterTimer` on repeat starts, and has no interruption/delegate handling. `Player.play()` ignores `Bool` return, and `playBackToBack` uses uncancellable `asyncAfter`. `AudioSessionManager` swallows errors with `try?` and leaves `.allowBluetooth` HFP active during model playback. `Keychain` ignores errors/status and omits `kSecAttrService`; `AppSettings.azureKey` triggers Keychain IPC on every view access without `@Observable` change notifications. `AppleSpeechScorer`/`AppleTTSProvider` discard recognition task handles, synchronize continuations with unsynchronized booleans, share a single `AVSpeechSynthesizer`, and silently fall back to server recognition while labelling results `"Apple on-device"`. `AudioAnalysis.fundamental` divides lag-window dot products by full-frame `zeroLagEnergy` (attenuating low pitches ~40% at 60 Hz / 48 kHz), and `monoSamples` casts `Int64` `file.length` directly to `UInt32`.

---

### Low

19. **`[PWA/CSS]` Undefined CSS variable `--muted`, `.msg-note` collision, and dark-mode contrast defects** (`docs/app.css:453, 494, 1075, 2246, 2327, 2494, 2514, 2519, 2561-2562, 2583-2585`; `docs/js/message.js:381, 1080`):
    - `.msg-pager-at` (`2494`) references undefined `var(--muted)`.
    - `.msg-note` (`453`) collides between `<div class="card msg-note ..." id="msg-note">` and reply note `<p class="msg-note">`.
    - Multiple text classes on `--surface` (`#202f36` in dark mode) use button-underside `--*-dark` colors (`--red-dark`, `--green-dark`, `--teal-dark`) instead of dark-mode-safe `-ink` tokens.
20. **`[PWA]` Minor DOM/utility/matching defects** (`docs/js/core.js:537-556, 697, 756`; `docs/js/app.js:160, 167`; `docs/js/match.js:60, 85, 142, 228`; `docs/js/reader.js:631-667`; `docs/js/books.js:62`; `docs/js/settings.js:583`):
    - `foldId`/`foldSubId` (`core.js:538-543`) collapse non-ASCII/punctuation keys to `_` (ID collisions); `pageHead` and `normaliseSentence` lack null/fallback guards; `app.js:160` attaches an empty `voiceschanged` listener and `app.js:167` omits a `document.readyState === "complete"` check.
    - `match.js` mixes `Math.floor` (`#match-clock`, `142`) with `Math.round` (`finishMatch`, `228`), and checks `canListen` (`85`) without `startMatch`'s `pairs.every(canSpeak)` (`60`).
    - `reader.js` `wikiSearch` (`631-667`) lacks a sequence token and decodes few entities; `books.js:62` passes unguarded `book.language` to `.toLocaleLowerCase()`.
21. **`[Worker]` Request parsing, validation, RSS, and WAV edge cases** (`worker/src/index.js:318, 343, 976, 1001, 1039, 1416, 1981-1988, 2074, 2239-2394, 3004-3054`; `worker/README.md:7`; `worker/wrangler.toml:90-92`):
    - Malformed client JSON returns `500`/`502` instead of `400`.
    - `narrowWav` (`3018-3027`) skips `fmt ` chunk size/bounds and PCM `audioFormat === 1` checks.
    - `cleanQuizQuestion` (`1981-1985`) slices `options` to `200` chars without slicing `wanted`; `tileText` (`2074`) keeps internal punctuation; schema/prompt mismatch (`2` decoys vs `BUILD_DECOYS = 3`); `quickNotes` accepts all-empty strings as HTTP 200; prompt builders interpolate unescaped user text beside `"""`.
    - `parseFeed`/`discoverFeed` regexes break on apostrophes in double-quoted attributes, ignore `rel="alternate"`/`charset` parameters, risk matching `<image><title>`/`<item><title>`, strip `<script>`/`<style>` tags while leaving body text, decode entities after tag stripping (`&lt;p&gt;` leaks), and omit `&euro;`/`&iexcl;`/`&iquest;`/`&ordm;`/`&ordf;`.
    - Docs drift: `worker/README.md:7` still lists 8 endpoints and `worker/wrangler.toml:90-92` claims only Catalan has `/speak` voices.
22. **`[Swift]` Minor UI & scoring defects** (`Xerra/Views/SettingsView.swift:55, 76, 126, 130-133, 151-155`, `Xerra/Views/HistoryView.swift:108`, `Xerra/Scoring/AzurePronunciationScorer.swift:68-77`, `Xerra/Scoring/AppleSpeechScorer.swift:66-118`):
    - `SettingsView` hardcodes `"Catalan neural voices"` (`76`) and `"v0.1"` (`126`), mislabels whitespace keys, and doesn't refresh `diskUsage`/`keyField` on revisit; `HistoryView` chart dots clip at 0/100; `AzurePronunciationScorer` preserves `Insertion` words inside `Attempt.words`; `AppleSpeechScorer.compare` skips earlier mispronounced words when duplicated later in the phrase.
23. **`[Tooling]` Generator & Playwright harness blind spots** (`tools/gen-content.py:33-44, 57, 89-110`; `tools/checks/run.sh:9-18`; `tools/checks/lib.js:21, 29, 57-60, 134-156`; `tools/checks/match-listen.js:81-93`; `tools/checks/voice-note.js:16-23`; `tools/checks/drill-say.js:158-161`):
    - `gen-content.py` requires trailing commas `\n ),`, accepts up to 380 dropped phrases before failing `< 220`, unescapes only `\"`/`\\`, and silently drops `indicative`/`standsFor` if `aspect` is omitted.
    - `lib.js:29` ignores all `"Failed to load resource"` errors; `stubWorker` logs `OPTIONS` preflights in `calls`; `match-listen.js:93` overwrites `process.exitCode` via a second `tally.done()`; `voice-note.js:16-23` discards `errors`; `drill-say.js:158-161` leaves `scoring.score` monkey-patched; temp WAV dirs leak; `run.sh` uses fixed `sleep 1`; zero Playwright coverage for `sw.js`, Add card/word, EPUB import, `/picture`, `/feed`, `/story`, `/quiz`, `/interview`, `/about-cards`, `/chat`, `/replies`.

---

## 2. Refactoring Needed

All PWA splits must preserve the zero-build-step ES module architecture (`CLAUDE.md` rule 1: register new modules in `docs/sw.js` `SHELL` and bump both `VERSION` files), and Worker refactors must keep wire contracts and existing prompt outputs (`worker/tools/card-test.mjs` `BEFORE` check) backwards-compatible for sister apps (`deb-o-lingo`, `mum-o-lingo`).

### 2.1 Decompose Monolithic Modules
1. **`docs/js/store.js` (3,279 lines)** -> split into `storage.js` (IDB + error-propagating JSON helpers), `store-factory.js` (replacing 12 repeated `localStorage` store implementations: `customDecks`, `aiLog`, `aboutMe`, `messages`, `chats`, `feeds`, `books`, `stories`, `streak`, `matchTally`, `sentenceTally`, `progress`), `grammar.js` (`ASPECTS`, `GENDERS`), `taxonomy.js` (deck prefixes/sections), `voice-config.js` (`LANGUAGES`, voice routing, `spokenFor`), `migrations.js`, and focused `library.js`.
2. **`worker/src/index.js` (3,465 lines)** -> split into `http.js`, `gemini.js` (`callGeminiJSON`), `feeds.js`, `speak.js`, `picture.js`, `validate.js`, `prompts/`, and `handlers/`, preserving named exports used by `worker/tools/*.mjs` and exact prompt output for shared endpoints.
3. **Oversized page/controller modules**:
   - `docs/js/drill.js` (1,592 lines) -> split `drill-typing.js`, `drill-aspect.js`, `card-check.js` (shared with `phrase.js`), and slim down `renderDrill`.
   - `docs/js/message.js` (1,225 lines), `docs/js/chat.js` (1,135 lines), `docs/js/practice.js` (999 lines), `docs/js/add.js` (687 lines), `docs/js/quick.js` (678 lines), `docs/js/sentences.js` (905 lines; extract static `FRAMES` tables).
   - `Xerra/Content/SeedContent.swift` (5,066 lines) -> split per language/deck domain extension.

### 2.2 Extract Duplicated Logic & UI Flows
1. **Sentence-building game engine (`docs/js/build.js` + `docs/js/sentences.js`)**: Deduplicate `marksFor`, tile placement/shake logic, `sayTile`, `hintFor`, `solve`, `show`, `next`, and completion views into a single parameterized builder component.
2. **Pronunciation scorecard, weakest-word summary, and word-chip playback (`docs/js/score.js`, `docs/js/drill.js`, `docs/js/sentences.js`, `docs/js/chat.js`)**: Extract one `summariseAttempt()` (uniform `Omission -> 0`, `Insertion` exclusion, tie handling) and shared word-chip tap/double-tap-slow handler.
3. **Audio recording & read-aloud controllers (`docs/js/drill.js`, `docs/js/quick.js`, `docs/js/chat.js`, `docs/js/sentences.js`, `docs/js/message.js`, `docs/js/story-page.js`)**: Replace 5 copy-pasted `Recorder` state machines with one cancellable `recordClip()` helper; extract a shared `readerAudioSection()` helper for voice picker + `readAloudControls`.
4. **"Keep as a card", "Practise kept cards", and `/message` glossing pipelines (`docs/js/replies.js`, `docs/js/message.js`, `docs/js/books.js`, `docs/js/chat.js`, `docs/js/quick.js`, `docs/js/reader.js`, `docs/js/build.js`)**: Consolidate duplicate kept-card helpers, 5 copies of `readMessage` gloss-and-save, 2 copies of word-gloss chip markup/tapping, 2 copies of `putGloss`/`messages.update`, and 5 copies of folded recent lists (`foldCard`).
5. **Scoped form controls (`docs/js/add.js` & `docs/js/phrase.js`)**: Stop relying on global `#f-text`/`#f-picture` IDs shared between `Add a word` and `Edit phrase`; scope queries to form containers.
6. **Worker routing, JSON handlers, validators, and provider helpers (`worker/src/index.js`)**: Replace the 14-branch ternary router (`1046-1073`), 11 repeated `callGemini` + `outputTextOf` + `JSON.parse` blocks, 12 `validate*` functions, 4 `parseEnvConfig` parsers, and `drawWithReplicate`/`speakWithReplicate` polling loops with table-driven helpers.
7. **Swift Azure HTTP layer & Playwright runner (`Xerra/Speech/AzureTTSProvider.swift`, `Xerra/Scoring/AzurePronunciationScorer.swift`, `tools/checks/lib.js`)**: Share one safe Azure URL builder/HTTP client; wrap Playwright checks in a common `runCheck` helper handling browser cleanup, console errors, and temp files.

### 2.3 State Architecture, Circular Imports, Concurrency & Performance
1. **Unify navigation, drill state machine, and async cancellation (`docs/js/core.js`, `docs/js/app.js`, `docs/js/drill.js`, `docs/js/speech.js`)**:
   - Group ~35 flat `state.*` flags into `state.nav`, `state.drill`, `state.games` with a central `navigate()` helper running `stopEverything()`, `closeSheet()`, and view resets.
   - Replace Drill's overlapping booleans with an explicit `stage` enum (`aspect-gate | ask-memory | ask-echo | ask-answer | ask-type | open`).
   - Replace mutable singleton error flags (`speech.lastError`, `scoring.lastError`, `scoring.lastNoMatch`) with structured `{ value, error, noMatch }` return objects, and enforce `viewToken` + `el.isConnected` + captured `language` across all async handlers.
2. **Break circular ES module imports**: Eliminate the 27 mutual 2-module import cycles across `docs/js/`—both the `app.js` dispatcher cycle (16 page modules import `render`/`goHome` back from `app.js`) and 11 feature-to-feature cycles (`drill <-> score`, `drill <-> phrase`, `drill <-> practice`, `practice <-> match`, `practice <-> sentences`, `books <-> reader`, `books <-> message`, `books <-> practice`, `message <-> reader`, `message <-> practice`, `reader <-> story-page`)—by moving `render`/`goHome` registration or router hooks plus `shuffle`, `notesBlock`, `cardCheckBlock`, and deletion helpers into leaf modules.
3. **Performance**:
   - Index `library.attempts` by `phraseID` once instead of $O(\text{phrases} \times \text{attempts})$ array scans per render (`store.js`, `practice.js`).
   - Memoize `deckPalette(language)` once per `practice.js` render instead of recomputing inside `deckColour` per row/card.
   - Cache decoded PCM samples once in `Xerra/Audio/AudioAnalysis.swift` (`DrillView.swift:367-391` currently decodes/scans files 2–3×).
   - Offload `audio.js:resampleTo` (Blackman-windowed sinc kernel with `SINC_ZEROS = 24` / `SINC_ROLLOFF = 0.9` in `docs/js/audio.js:768-818`, reaching 161 taps per output sample at 48 kHz -> 16 kHz) or chunk/downsample more cheaply off the critical tap path.
4. **Swift 6 concurrency & ViewModel boundary (`Xerra.xcodeproj/project.pbxproj:151, 175`)**: Enable `SWIFT_STRICT_CONCURRENCY = complete`, isolate `@Observable` models (`Library`, `AppSettings`, `Player`, `Recorder`, `SpeechService`, `ScoringService`) on `@MainActor`, and move `DrillView` async orchestration into a `@MainActor` ViewModel.
5. **CSS cleanup (`docs/app.css`, 2,700 lines)**: Merge duplicate `.node svg` (`1148, 2249`), `.xat-tools` (`2114, 2343`), and `.msg-listen-row` (`2432, 2470`) selectors; remove 8 redundant `[hidden]` rules already superseded by `[hidden] { display: none !important; }` (`128`) plus obsolete `input[list]` rules (`1287-1288`); add dark-mode-safe `--red-ink`/`--green-ink` variables; and split by feature/layer.

---

## 3. Verification & Limits

Commands executed against clean `HEAD` `5fc8998` before writing this review:

- **Worker tests (`sh worker/tools/run-tests.sh`)** — all 10 suites passed (**408** assertions passed, **0** failed; stubbed upstream fetches; `BEFORE` prompt check skipped cleanly):
  - `book-build-test`: 26 passed, 0 failed
  - `card-test`: 16 passed, 0 failed
  - `converse-test`: 42 passed, 0 failed
  - `feed-test`: 55 passed, 0 failed
  - `message-test`: 37 passed, 0 failed
  - `picture-test`: 34 passed, 0 failed
  - `quick-test`: 21 passed, 0 failed
  - `quiz-test`: 25 passed, 0 failed
  - `speak-test`: 132 passed, 0 failed
  - `story-test`: 20 passed, 0 failed
- **Playwright checks (`bash tools/checks/run.sh`)** — all 27 check scripts passed across 28 tallied sections (**543** checks passed, **0** failed; run with `serviceWorkers: "block"`, stubbed Worker & fake Azure SDK, outside sandbox to bind `127.0.0.1`):
  - `alphabet: 20/0`, `app-icon: 22/0`, `book-build: 28/0`, `coaching-and-kept: 27/0`, `drill-say: 47/0`, `drill: 17/0`, `eleven-voices: 12/0`, `match-listen: 11/0` + `match-listen (no Azure): 3/0`, `match: 15/0`, `phone-voice: 10/0`, `pitch-quiet: 7/0`, `quant: 19/0`, `quick-fast: 17/0`, `quick-practice: 12/0`, `quick-send: 16/0`, `quick-where: 10/0`, `review-first: 18/0`, `review-fresh: 22/0`, `review-ladder: 16/0`, `review-tasks: 26/0`, `say-as: 29/0`, `sentences: 64/0`, `smoke: 11/0`, `spanish-voices: 10/0`, `vocab-basics: 15/0`, `voice-note: 28/0`, `weak-and-retire: 11/0`.
- **Not executed**: `xcodebuild` / iOS runtime checks (`Xerra/` audio, Keychain, `SFSpeechRecognizer`), live upstream Gemini/Azure/ElevenLabs/Matxa/Replicate calls, `docs/sw.js` live offline install/upgrade tests, and `tools/gen-content.py` regeneration.
