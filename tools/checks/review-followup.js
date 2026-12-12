// v182: Codex's follow-up review of v181. A restore that fills the real
// Chromium storage quota part way, a take finished after Next, a delete whose
// list write is refused, a backup with a numeric deck, and the offline
// download's count.
const { open, stubWorker, fakeAzure, tally } = require("./lib.js");
const { ok, done } = tally("review-followup");

(async () => {
  const { browser, page, errors } = await open({
    settings: { azureKey: "k", mixVoices: false },
    init: fakeAzure,
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
  });
  await stubWorker(page);
  await page.waitForSelector(".tile");
  const home = () => page.evaluate(async () => (await import("/js/app.js")).goHome());

  // --- Restore against the real quota. A fresh phone has no attempts key, so
  // the import creates one; it must not be left holding the room the old
  // phrases need to go back into.
  const quota = await page.evaluate(async () => {
    const { library, RestoreFailed } = await import("/js/store.js");
    const mine = library.add({ text: "Una frase només meva", translation: "Mine", deck: "Checks", language: "ca-ES" });
    const before = localStorage.getItem("xerra.phrases");
    const hadAttempts = localStorage.getItem("xerra.attempts");
    const phrase = { id: "imp-1", text: "Hola", translation: "Hello", language: "ca-ES", deck: "Imported" };
    const filler = "x".repeat(1000);
    const attempts = Array.from({ length: 4800 }, (_, i) => ({ id: `ia-${i}`, phraseID: "imp-1", note: filler }));
    const aboutMe = Array.from({ length: 3000 }, () => ({ role: "learner", text: filler }));
    let thrown = null;
    try {
      await library.importJSON({ phrases: [phrase], attempts, aboutMe });
    } catch (error) {
      thrown = error;
    }
    return {
      mine: mine.id,
      hadAttempts: hadAttempts !== null,
      failed: thrown instanceof RestoreFailed,
      message: thrown?.message,
      same: localStorage.getItem("xerra.phrases") === before,
      attemptsKey: localStorage.getItem("xerra.attempts")?.length ?? null,
    };
  });
  ok(!quota.hadAttempts, "(a fresh profile has no attempts key)");
  ok(quota.failed, `the import overflows the real quota and is rolled back: ${quota.message}`);
  ok(/nothing was changed/.test(quota.message || ""), "and says nothing was changed only because it checked");
  ok(quota.same, "the phrases key is exactly as before");
  ok(quota.attemptsKey === null, `the attempts key the import made is gone (${quota.attemptsKey})`);
  await page.reload();
  await page.waitForSelector(".tile");
  const survived = await page.evaluate(
    async (id) => (await import("/js/store.js")).library.phrases.some((p) => p.id === id),
    quota.mine
  );
  ok(survived, "after a reload the phrase made before the import is still there");

  // --- A numeric deck name is refused at the door.
  const numeric = await page.evaluate(async () => {
    const { backupProblem } = await import("/js/store.js");
    return backupProblem({ phrases: [{ id: "n", text: "Hola", language: "ca-ES", deck: 7 }] });
  });
  ok(/deck/.test(numeric || ""), `a numeric deck is refused: ${numeric}`);
  const notes = await page.evaluate(async () => {
    const { backupProblem } = await import("/js/store.js");
    return backupProblem({ phrases: [{ id: "n", text: "Hola", language: "ca-ES", notes: [{ id: "a", text: "b" }] }] });
  });
  ok(notes === null, "but a phrase's kept notes (a list) are fine");

  // --- Delete: if the list can't be saved, the audio stays.
  const kept = await page.evaluate(async (id) => {
    const { library, audioStore } = await import("/js/store.js");
    const attempt = { id: "del-1", phraseID: id, recordedAt: new Date().toISOString(), duration: 1, overall: 90, words: [] };
    await audioStore.putRecording(attempt.id, new Blob(["take"]));
    library.recordAttempt(attempt);
    const real = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "xerra.attempts") throw new DOMException("full", "QuotaExceededError");
      return real.call(this, key, value);
    };
    await library.removeAttempt(attempt.id);
    Storage.prototype.setItem = real;
    const still = Boolean(await audioStore.getRecording(attempt.id));
    await library.removeAttempt(attempt.id);
    const gone = !(await audioStore.getRecording(attempt.id));
    return { still, gone };
  }, quota.mine);
  ok(kept.still, "a refused attempts write leaves the recording alone");
  ok(kept.gone, "and a delete that saves removes it");

  // --- Offline download: a clip the store refuses is not counted.
  const counted = await page.evaluate(async () => {
    const { library, settings, audioStore } = await import("/js/store.js");
    const { speech } = await import("/js/speech.js");
    const phrases = library.drillable(settings.language).slice(0, 3);
    const realMake = speech.makeAudio;
    const realPut = audioStore.putModel;
    speech.makeAudio = async function (phrase, s, voice, key) {
      await audioStore.putModel(key, new Blob(["clip"])).catch(() => null);
      return new Blob(["clip"]);
    };
    await audioStore.clearModelCache();
    audioStore.putModel = async () => {
      throw new DOMException("full", "QuotaExceededError");
    };
    const refused = await speech.prefetch(phrases, settings);
    audioStore.putModel = realPut;
    const kept = await speech.prefetch(phrases, settings);
    speech.makeAudio = realMake;
    await audioStore.clearModelCache();
    return { refused: refused.made, kept: kept.made, total: kept.total };
  });
  ok(counted.refused === 0, `clips the store refused are not counted (${counted.refused})`);
  ok(counted.kept === counted.total, `clips it kept are (${counted.kept}/${counted.total})`);

  // --- A take finished after Next is card A's, and leaves card B alone.
  await home();
  const ids = await page.evaluate(async () => {
    const { library } = await import("/js/store.js");
    const a = library.add({ text: "Bon dia a tothom", translation: "Good morning all", deck: "Checks · Takes", language: "ca-ES" });
    const b = library.add({ text: "Bona nit a tothom", translation: "Good night all", deck: "Checks · Takes", language: "ca-ES" });
    (await import("/js/practice.js")).startDeck("Checks · Takes", a.id);
    return { a: a.id, b: b.id };
  });
  await page.waitForSelector("#record");
  await page.click("#record");
  await page.waitForFunction(async () => (await import("/js/core.js")).state.recorder.isRecording);
  await page.waitForTimeout(600);
  await page.evaluate(async () => {
    const { state } = await import("/js/core.js");
    const recorder = state.recorder;
    const stop = recorder.stop.bind(recorder);
    recorder.stop = () => stop().then((r) => new Promise((ok) => setTimeout(() => ok(r), 400)));
  });
  await page.click("#record");
  await page.click("#next");
  await page.waitForTimeout(1500);
  const take = await page.evaluate(async (ids) => {
    const { library } = await import("/js/store.js");
    const { state } = await import("/js/core.js");
    return {
      a: library.attemptsFor(ids.a).length,
      b: library.attemptsFor(ids.b).length,
      onB: state.queue[state.index]?.id === ids.b,
      shown: state.attempt?.phraseID ?? null,
    };
  }, ids);
  ok(take.a === 1 && take.b === 0, `the take is filed against card A (A ${take.a}, B ${take.b})`);
  ok(take.onB && take.shown === null, "and card B is on screen with no attempt on it");

  await done(browser, errors);
})().catch(async (error) => {
  console.log(`  FAIL ${error.stack}`);
  console.log("review-followup: crashed");
  process.exitCode = 1;
});
