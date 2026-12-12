// A take that finishes after a newer take on the same card has started is
// filed and scored, but does not replace the newer one on screen (Codex, on
// the forks' port of v182; the same code was here).
const { open, stubWorker, fakeAzure, tally } = require("./lib.js");
const { ok, done } = tally("take-order");

(async () => {
  const { browser, page, errors } = await open({
    settings: { azureKey: "k" },
    init: fakeAzure,
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
  });
  await stubWorker(page);
  await page.waitForSelector(".tile");
  const card = await page.evaluate(async () => {
    const { library } = await import("/js/store.js");
    const a = library.add({ text: "Bon dia a tothom", translation: "Good morning all", deck: "Checks · Order", language: "ca-ES" });
    (await import("/js/practice.js")).startDeck("Checks · Order", a.id);
    return a.id;
  });
  await page.waitForSelector("#record");
  await page.waitForTimeout(800);
  // Take A: its processing is held back two seconds.
  await page.click("#record");
  await page.waitForFunction(async () => (await import("/js/core.js")).state.recorder.isRecording);
  await page.waitForTimeout(700);
  await page.evaluate(async () => {
    const { state } = await import("/js/core.js");
    const recorder = state.recorder;
    const stop = recorder.stop.bind(recorder);
    recorder.stop = () => stop().then((r) => new Promise((done) => setTimeout(() => done(r), 2500)));
  });
  await page.click("#record");
  // Take B, on the same card, while A is still working.
  await page.waitForTimeout(200);
  await page.click("#record");
  await page.waitForFunction(async () => (await import("/js/core.js")).state.recorder.isRecording);
  await page.waitForTimeout(700);
  await page.click("#record");
  // B is on screen: poll for it (an async predicate is truthy at once).
  const shownB = await page.evaluate(async () => {
    const { state } = await import("/js/core.js");
    for (let i = 0; i < 80 && !state.attempt; i++) await new Promise((r) => setTimeout(r, 100));
    return state.attempt?.id ?? null;
  });
  ok(shownB, "take B reaches the screen while A is still working");
  await page.waitForTimeout(3500); // A finishes
  const after = await page.evaluate(async (id) => {
    const { state } = await import("/js/core.js");
    const { library } = await import("/js/store.js");
    return { shown: state.attempt?.id, filed: library.attemptsFor(id).length };
  }, card);
  ok(after.filed === 2, `both takes are filed against the card (${after.filed})`);
  ok(after.shown === shownB, "the newer take stays on screen after the older one finishes");

  // --- A retake that comes to nothing leaves the shown take's score coming
  // (Codex, #178): A on screen, scoring held back; B started and cancelled.
  await page.evaluate(async () => {
    const { scoring } = await import("/js/speech.js");
    const real = scoring.score.bind(scoring);
    scoring.score = (...args) => new Promise((done) => setTimeout(() => done(real(...args)), 3000));
  });
  // Deb-o-lingo gives a prize for the first takes; its overlay covers Record.
  await page.evaluate(() => document.getElementById("prize-overlay")?.remove());
  await page.click("#record");
  await page.waitForTimeout(900);
  await page.click("#record");
  const pending = await page.evaluate(async (before) => {
    const { state } = await import("/js/core.js");
    for (let i = 0; i < 60 && !(state.attempt && state.attempt.id !== before && state.scoringNow); i++) {
      await new Promise((r) => setTimeout(r, 50));
    }
    return { id: state.attempt?.id, scoring: state.scoringNow };
  }, shownB);
  ok(pending.id && pending.id !== shownB && pending.scoring, "take A is on screen, its score pending");
  await page.click("#record"); // B is asked for...
  await page.click("#record"); // ...and cancelled before the mic opens
  await page.waitForTimeout(4000);
  const settled = await page.evaluate(async () => {
    const { state } = await import("/js/core.js");
    return { id: state.attempt?.id, scoring: state.scoringNow, overall: state.attempt?.overall ?? null };
  });
  ok(settled.id === pending.id, "B never reached the screen");
  ok(settled.id === pending.id && !settled.scoring && settled.overall != null, `A's score still reaches the screen (${JSON.stringify(settled)})`);

  await done(browser, errors);
})().catch(async (error) => {
  console.log(`  FAIL ${error.stack}`);
  console.log("take-order: crashed");
  process.exit(1);
});
