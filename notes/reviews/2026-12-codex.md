# fin·o·lingo code review

Reviewed main at `5fc899846db065268422061a86e2d64c24d6048d` (web v180, service worker xerra-v180). Line references refer to that revision. This report is the only change. Start with restore integrity and microphone cleanup. Both can fail without a clear warning.

## High priority

### 1. A malformed backup can prevent startup — reproduced

`docs/js/store.js:1296–1301,1961–1967`, `docs/js/app.js:142–144`

Import checks only the outer phrases array. In an isolated store, importing `{"phrases":[null]}` persisted the null. The next library load threw while reading `phrase.text` during seed migration, before startup completed. Validate every record, required fields, unique IDs and references before replacing any live collection. Test that rejected files leave the previous library usable after reload.

### 2. A failed restore can replace existing data — reproduced

`docs/js/store.js:1152–1157,1961–2000`, `docs/js/settings.js:656–665`

With 601 phrases installed, I simulated a glossary write failure while restoring an empty library. Import rejected, but the persisted phrase list was already empty. Later collections such as streaks were never restored. Even a successful import immediately replaces collections missing from older files with defaults. The file picker gives no preview of what will disappear.

Show replacement counts before committing. Stage the complete restore, including glosses, and switch to it only after successful writes. Test failures at each step and restart between steps to verify recovery.

### 3. Failed saves appear successful — reproduced

`docs/js/store.js:1171–1177,1402–1412,1613–1624`, `docs/js/settings.js:660–662`

A simulated quota error on the phrases key left 600 phrases in memory and 601 on disk. Import resolved, so Settings would say “Imported.” The same helper handles ordinary edits. Deleting audio before saving metadata can also leave surviving history entries pointing at missing recordings. Propagate write failures, preserve recoverable state and report unsaved work. Test quota exhaustion on add, delete and restore.

### 4. Microphone capture can outlive the recording UI — partly reproduced

`docs/js/audio.js:46–71,109–120`, `docs/js/core.js:558–566`, `docs/js/drill.js:1496–1516`, `docs/js/quick.js:305–332`, `docs/js/chat.js:868–882,1114–1131`

With a mock stream and a throwing MediaRecorder.start(), the track's stop method was never called. Navigation also cancels only an already recording instance. If permission arrives after navigation, the old start can still acquire the microphone and install a timer. A second tap can replace the only reference to the first recorder.

Give the recorder a cancellable starting state, reject overlapping starts and release all tracks on failure or late permission. Test permission granted after leaving each recording screen and verify no live tracks or timers remain.

### 5. Different EPUBs can overwrite one another — static finding

`docs/js/books.js:512–532`

Import treats the first page as the identity of the entire book. Two books in the same language with an identical opening chapter can share that page. The second import replaces the first book's pages and hashes under its original ID, title and reading position. Match on the complete ordered content or a file digest. Test two distinct books with a shared opening and a genuine reimport that should preserve progress.

### 6. iOS can file a recording under the wrong phrase — static finding

`Xerra/Views/DrillView.swift:289–295,307–324,338–344`

Start recording A, tap Next, then stop on B. Next stops playback only. The stop handler takes the current phrase ID, so A's audio is saved and scored against B. Capture the phrase ID when requesting recording and cancel or finish before advancing or dismissing. Include delayed microphone permission in the test.

## Medium priority

### 7. App activation removes unrelated offline caches — reproduced

`docs/sw.js:90–98`

Running the activation handler against a mock CacheStorage deleted both xerra-v179 and an unrelated cache named another-app. CacheStorage is shared across paths on the same origin. A sibling Pages app can lose offline resources. Remove only obsolete caches owned by this app. Test activation with current, old, vendor and sibling caches. The normal browser harness blocks service workers (`tools/checks/lib.js:20–26`).

### 8. Late drill results can replace the active comparison — static finding

`docs/js/drill.js:1487–1492,1519–1568`, `Xerra/Views/DrillView.swift:327–335,354–392`

On the web, the phrase is looked up after asynchronous stop. Storage and analysis then update shared state before the later score identity check. On iOS, an earlier scoring task can reassign the displayed attempt after Next or a newer take. Detached analysis also publishes without checking the active card. Capture phrase and attempt IDs before awaiting, save history against those IDs and guard each UI update. Delay A, finish B first and verify B remains visible.

### 9. Back does not cancel opening a book page — static finding

`docs/js/books.js:321–323,546–595,654–679`

While a gloss is loading, Back clears bookId but leaves the user in the reader. The response still passes inReader(), updates position and installs the old page. Two page buttons can also complete in reverse order. Cache paid results independently, but only let the latest active request change navigation or position. Test Back and switching books during a slow response.

### 10. Long input silently loses its ending — static finding

`docs/js/quick.js:114–128,234–235,338–368`, `docs/js/message.js:1067–1069,1138–1157`, `worker/src/index.js:183,442,1459–1477,3322,3370`

The Worker truncates pasted messages at 2,500 characters, reply drafts at 800 and Quick requests at 1,000. The client can retain the complete original alongside an answer generated from a prefix. The transcription warning does not cover ordinary pasted input. Surface the limits before submission and return an explicit over-limit response. Test each boundary and one character beyond it, with the key instruction at the end.

### 11. iOS silently treats unreadable data as empty — static finding

`Xerra/Models/Library.swift:21–41,103–131`

A decoding error in one row discards the entire decoded array. A later add or recording can then overwrite the original file with only new entries. Write errors are ignored too. Distinguish first launch from failed reads, preserve the original file and surface recovery options. Test an incompatible record and an interrupted save.

### 12. iOS promises on-device scoring when it may be unavailable — static finding

`Xerra/Views/SettingsView.swift:73–74`, `Xerra/Scoring/AppleSpeechScorer.swift:26–42`

Settings promises on-device recognition without a key. The scorer requires local recognition only when the recognizer supports it. Otherwise recognition may use Apple's service or fail offline. Make the fallback explicit or enforce local recognition and show an unavailable state. Check unsupported locales with and without connectivity.

### 13. iOS audio controls can report success or restart after Stop — static finding

`Xerra/Audio/Recorder.swift:49–58`, `Xerra/Audio/Player.swift:24–35,41–57`

The AVFoundation start methods return Boolean results that are ignored. Returning false without throwing can leave a running meter or playing indicator. During the 350 ms comparison gap, Stop also cannot cancel the already scheduled attempt, which can interrupt a new clip. Check return values and cancel pending playback on stop or replacement. Test failed starts and Next during the gap.

## Lower priority and refactoring

### 14. Long streaks stop growing at 401 days — reproduced

`docs/js/store.js:2460,2520–2558`

Feeding 405 consecutive days of 600 seconds into addStudy returned 401 for both current and best. Pruning removes the beginning of the run before counting it. Persist a carry-forward count for a continuous run crossing the retention boundary. Test a gap, reload and backup round trip after day 401.

### 15. Deck deletion repeatedly rewrites the library — static finding

`docs/js/store.js:1466–1475,1613–1629`

Each card deletion rescans attempts, sorts matches, filters both arrays and serializes both collections synchronously. A large deck repeats this work for every card and can be partially removed on failure. Build one set of doomed IDs, partition once and persist one consistent change. Measure write counts and verify unrelated cards survive an interrupted deletion.

### 16. Backup wording overstates what can be recovered — static finding

`docs/js/settings.js:303–314,646–653`, `docs/js/store.js:1928–1955`

Settings calls the attempt count “recordings” and advises exporting anything important. The JSON deliberately omits audio, drawings and EPUB text. Restoring to a fresh device can show recordings that cannot play. Distinguish attempt history from available audio, list exclusions before export and explain how to restore book text. Test the wording and playback state after a fresh-device restore.

## Verification and limits

- All 27 browser scripts passed with 543 assertions using system Chromium and a temporary Playwright launcher override. The standard harness disables service workers.
- All 10 Worker test scripts passed with stubbed providers. The optional card prompt comparison against a previous version was skipped because no comparison file was supplied.
- Regenerated 601 phrases in a temporary directory. The output matched docs/js/content.js byte for byte.
- Additional isolated Node checks used in-memory storage, mocked browser APIs and synthetic dates. No user library or live provider was used.
- Review covered the web app, offline worker, backend Worker, Swift app, content generation and checks. It was a manual review of selected paths across those components, not a line-by-line audit. Third-party bundles were excluded. Linux lacked Xcode, so iOS findings are based on source inspection. Physical microphone behavior, Safari and live provider responses remain unverified.
