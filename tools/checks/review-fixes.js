// v181: the fixes taken from the two code reviews of v180 (Codex's and
// Antigravity's). Each block names the finding it pins down.
const { open, stubWorker, fakeAzure, tally } = require("./lib.js");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { ok, done } = tally("review-fixes");

(async () => {
  const { browser, page, errors } = await open({
    settings: { azureKey: "k", mixVoices: true },
    init: fakeAzure,
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
  });
  await stubWorker(page);
  await page.waitForSelector(".tile");
  const home = () => page.evaluate(async () => (await import("/js/app.js")).goHome());

  // --- The PDF writer is not part of boot (it is not in SHELL).
  const loaded = await page.evaluate(() => performance.getEntriesByType("resource").map((e) => e.name));
  ok(!loaded.some((url) => /print-pdf\.js|pdf-fonts\.js/.test(url)), "print-pdf.js and its fonts are not loaded at boot");

  // --- Download for offline: Azure's phrases only, even with Mix voices on.
  const prefetch = await page.evaluate(async () => {
    const { library, settings, voiceFor, voiceProvider } = await import("/js/store.js");
    const { speech } = await import("/js/speech.js");
    const phrases = library.drillable(settings.language);
    const workerCount = phrases.filter((p) => voiceProvider(voiceFor(p, settings)) === "worker").length;
    const real = speech.modelAudio;
    const realCached = speech.isCached;
    speech.isCached = async () => true; // the cache itself: review-followup.js
    const asked = [];
    speech.modelAudio = async (phrase) => (asked.push(phrase), new Blob(["x"]));
    const result = await speech.prefetch(phrases, settings);
    let failing = 0;
    speech.modelAudio = async () => (failing++, null);
    const failed = await speech.prefetch(phrases, settings);
    speech.modelAudio = real;
    speech.isCached = realCached;
    return { result, asked: asked.length, workerCount, all: phrases.length, failing, failed };
  });
  ok(prefetch.workerCount > 0, `the mix deals some cards to ElevenLabs (${prefetch.workerCount})`);
  ok(prefetch.result.skipped > 0 && prefetch.result.skipped <= prefetch.workerCount, `those are skipped (${prefetch.result.skipped})`);
  ok(prefetch.asked === prefetch.result.total && prefetch.result.made === prefetch.result.total, "the rest are all made");
  ok(prefetch.failing === 5 && prefetch.failed.made === 0, "five failures in a row stop the download");

  // --- Restore: a damaged file changes nothing.
  const damaged = await page.evaluate(async () => {
    const { library } = await import("/js/store.js");
    const before = library.phrases.length;
    const tries = ['{"phrases":[null]}', '{"phrases":[{"id":"a","text":"x"},{"id":"a","text":"y"}]}', "not json", '{"phrases":[{"id":"a","text":"x"}],"attempts":[null]}'];
    const messages = [];
    for (const text of tries) {
      try {
        await library.importJSON(text);
        messages.push(null);
      } catch (error) {
        messages.push(error.message);
      }
    }
    return { messages, same: library.phrases.length === before, stored: JSON.parse(localStorage.getItem("xerra.phrases")).length === before };
  });
  ok(damaged.messages.every(Boolean), `every damaged file is refused: ${damaged.messages.join(" / ")}`);
  ok(damaged.same && damaged.stored, "and the library is untouched, in memory and on disk");

  // --- Restore: a write failing part way rolls everything back.
  const rolled = await page.evaluate(async () => {
    const { library, RestoreFailed } = await import("/js/store.js");
    const before = localStorage.getItem("xerra.phrases");
    const real = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "xerra.streak") throw new DOMException("full", "QuotaExceededError");
      return real.call(this, key, value);
    };
    let thrown = null;
    try {
      await library.importJSON(JSON.stringify({ phrases: [{ id: "only", text: "Hola", language: "ca-ES" }], attempts: [] }));
    } catch (error) {
      thrown = error;
    } finally {
      Storage.prototype.setItem = real;
    }
    return { rolledBack: thrown instanceof RestoreFailed, same: localStorage.getItem("xerra.phrases") === before };
  });
  ok(rolled.rolledBack, "a quota error part way throws RestoreFailed");
  ok(rolled.same, "and the stored phrases are as they were");
  // As Settings does: saving is frozen until then (v187).
  await page.reload();
  await page.waitForSelector(".tile");

  // --- A failed save is reported, not swallowed.
  const reported = await page.evaluate(async () => {
    const { library, storageHealth } = await import("/js/store.js");
    const before = storageHealth.failures;
    const real = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
    library.savePhrases();
    Storage.prototype.setItem = real;
    await new Promise((r) => setTimeout(r, 50));
    return { counted: storageHealth.failures === before + 1, toast: document.body.textContent.includes("storage is full") };
  });
  ok(reported.counted, "a refused write is counted");
  ok(reported.toast, "and toasted");
  await page.reload();
  await page.waitForSelector(".tile");

  // --- Settings shows what a restore replaces, and Cancel changes nothing.
  const backup = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "xerra-check-")), "backup.json");
  fs.writeFileSync(backup, JSON.stringify({ phrases: [{ id: "b1", text: "Bon dia", language: "ca-ES" }], attempts: [] }));
  const count = await page.evaluate(async () => (await import("/js/store.js")).library.phrases.length);
  await page.click("#open-settings");
  await page.setInputFiles("#s-import", backup);
  await page.waitForSelector("#import-go");
  const counts = await page.textContent("#import-counts");
  ok(counts.includes(`${count}`) && /→\s*1\b/.test(counts), `the sheet gives the counts: ${counts.replace(/\s+/g, " ").trim()}`);
  await page.screenshot({ path: path.join(os.tmpdir(), "review-fixes-import.png") });
  await page.click("[data-close-sheet]");
  ok((await page.evaluate(async () => (await import("/js/store.js")).library.phrases.length)) === count, "Cancel leaves the library alone");

  // --- A null in the stored phrases no longer stops the app at start.
  await page.evaluate(() => {
    const list = JSON.parse(localStorage.getItem("xerra.phrases"));
    list.push(null);
    localStorage.setItem("xerra.phrases", JSON.stringify(list));
  });
  await page.reload();
  await page.waitForSelector(".tile");
  ok(true, "boots with a null in the stored phrases");

  // --- The microphone: a second tap while the first waits is not a leak.
  const mic = await page.evaluate(async () => {
    const { state, stopEverything } = await import("/js/core.js");
    const { Recorder } = await import("/js/audio.js");
    const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    const streams = [];
    navigator.mediaDevices.getUserMedia = async (c) => {
      const s = await real(c);
      streams.push(s);
      await new Promise((r) => setTimeout(r, 150));
      return s;
    };
    stopEverything();
    state.recorder = new Recorder();
    const first = state.recorder.start().then(() => "started", (e) => e.name);
    await new Promise((r) => setTimeout(r, 20));
    stopEverything(); // what the second tap (and leaving the page) does
    state.recorder = new Recorder();
    const second = state.recorder.start().then(() => "started", (e) => e.name);
    const outcome = [await first, await second];
    const live = () => streams.flatMap((s) => s.getTracks()).filter((t) => t.readyState === "live").length;
    const during = live();
    stopEverything();
    const after = live();
    navigator.mediaDevices.getUserMedia = real;
    return { outcome, during, after };
  });
  ok(mic.outcome[0] === "AbortError" && mic.outcome[1] === "started", `the first start is cancelled, the second records (${mic.outcome})`);
  ok(mic.during === 1, `one live track while recording (${mic.during})`);
  ok(mic.after === 0, "none once stopped");

  // --- Level two: the picture is a hint, and must not name the word.
  const card = await page.evaluate(async () => {
    const { library } = await import("/js/store.js");
    const phrase = library.add({
      text: "la poma", translation: "the apple", deck: "Checks · Pictures", language: "ca-ES",
      picture: "A huge red apple wearing a crown.",
    });
    // Four good goes, days ago: level two.
    library.attempts.push(
      ...[5, 4, 3, 2].map((d, i) => ({
        id: `pic-${i}`, phraseID: phrase.id, recordedAt: new Date(Date.now() - d * 864e5).toISOString(),
        duration: 1, mode: "listen", overall: 95, accuracy: 95, words: [], engine: "Fake",
      }))
    );
    library.saveAttempts();
    return phrase.id;
  });
  const openCard = async () => {
    await home();
    await page.evaluate(async () => (await import("/js/practice.js")).startDeck("Checks · Pictures"));
    await page.waitForSelector("#show-me");
  };
  await openCard();
  await page.click("#picture-hint");
  await page.waitForSelector(".picture-note");
  const note = await page.textContent(".picture-note");
  ok(!note.includes("la poma") && note.includes("the word is feminine"), `the gender line withholds the word: ${note.replace(/\s+/g, " ").trim().slice(-60)}`);
  await page.screenshot({ path: path.join(os.tmpdir(), "review-fixes-picture.png") });

  // --- Quiet mode at level two: Show me ends both questions.
  await page.evaluate(async () => {
    const { settings } = await import("/js/store.js");
    settings.quietMode = true;
    settings.save();
  });
  await openCard();
  await page.click("#show-me");
  await page.waitForTimeout(100);
  ok(!(await page.$("#quiet-show")), "no second Show me after the first");
  ok((await page.textContent("#view")).includes("la poma"), "and the phrase is on the card");
  await page.evaluate(async (id) => {
    const { library, settings } = await import("/js/store.js");
    settings.quietMode = false;
    settings.save();
    await library.remove(id);
  }, card);

  // --- Add a word: two English-only captures are not duplicates.
  const englishOnly = async (english) => {
    await page.evaluate(async () => {
      const { state } = await import("/js/core.js");
      state.tab = "add";
      state.addKind = "word";
      (await import("/js/app.js")).render();
    });
    await page.waitForSelector("#word-save");
    await page.fill("#f-translation", english);
    await page.click("#word-save");
    await page.waitForTimeout(100);
    const err = await page.evaluate(() => { const e = document.getElementById("word-error"); return e && !e.hidden ? e.textContent : ""; });
    if (err) console.log("   word-error:", err);
    return !err;
  };
  ok(await englishOnly("the pear"), "an English-only word is saved");
  ok(await englishOnly("the plum"), "and a second one is not called a duplicate");
  await page.evaluate(async () => {
    const { library } = await import("/js/store.js");
    for (const p of library.phrases.filter((p) => p.text === "")) await library.remove(p.id);
  });

  // --- The streak goes past 400 days.
  const streak = await page.evaluate(async () => {
    const { streak, dayPlus, localDay } = await import("/js/store.js");
    const saved = JSON.stringify({ study: streak.study, best: streak.best });
    streak.study = {};
    streak.best = 0;
    const today = localDay();
    for (let i = 404; i >= 0; i--) streak.addStudy(600, dayPlus(today, -i));
    const run = streak.current(today);
    // A gap, then old days do go.
    const later = dayPlus(today, 2);
    streak.addStudy(600, later);
    const pruned = Object.keys(streak.study).length;
    const back = JSON.parse(saved);
    streak.study = back.study;
    streak.best = back.best;
    streak.save();
    return { days: run.days, best: run.best, pruned };
  });
  ok(streak.days === 405 && streak.best === 405, `405 days in a row count as 405 (${streak.days}, best ${streak.best})`);
  ok(streak.pruned <= 401, `after a gap the old days are let go (${streak.pruned} kept)`);

  await done(browser, errors);
})().catch(async (error) => {
  console.log(`  FAIL ${error.stack}`);
  console.log("review-fixes: crashed");
  process.exitCode = 1;
});
