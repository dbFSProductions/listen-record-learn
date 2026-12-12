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

  await done(browser, errors);
})().catch(async (error) => {
  console.log(`  FAIL ${error.stack}`);
  console.log("take-order: crashed");
  process.exit(1);
});
