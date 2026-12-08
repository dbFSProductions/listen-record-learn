// Weak spots smart deck (latest scored attempt < 85 or resting), retiring
// cards from Review only, and configurable Daily Review session size.
const { open, stubWorker, fakeAzure, tally } = require("./lib.js");
const { ok, done } = tally("weak-and-retire");

(async () => {
  const { browser, page, errors } = await open({
    settings: { azureKey: "k", mixVoices: false },
    init: fakeAzure,
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
  });
  await stubWorker(page);

  await page.waitForSelector(".tile");

  // 1. Seed one weak card (< 85 latest score) and one nailed card (60 then 91).
  const seeded = await page.evaluate(async () => {
    const { library, settings } = await import("/js/store.js");
    const [weakCard, nailedCard, dueCard] = library.drillable(settings.language);
    const day = 86400000;
    const at = (card, daysAgo, score, id) => ({
      id, phraseID: card.id,
      recordedAt: new Date(Date.now() - daysAgo * day).toISOString(),
      duration: 1, mode: "listen", overall: score, words: [], engine: "Fake",
    });
    library.attempts = [
      at(weakCard, 2, 92, "a1"),
      at(weakCard, 1, 62, "a2"),
      at(nailedCard, 2, 60, "a3"),
      at(nailedCard, 1, 91, "a4"),
      at(dueCard, 3, 90, "a5"),
    ];
    library.saveAttempts();
    library.loadAside({});
    (await import("/js/app.js")).render();
    return { weakId: weakCard.id, nailedId: nailedCard.id, dueId: dueCard.id };
  });

  await page.click('[data-section="phrases"]');
  await page.waitForSelector('[data-deck="weak:spots"]');
  await page.click('[data-deck-fold="weak:spots"]');
  const weakRows = await page.$$eval('[data-drill-deck="weak:spots"]', (els) => els.map((e) => e.dataset.drill));
  ok(weakRows.includes(seeded.weakId) && !weakRows.includes(seeded.nailedId), "Weak spots keeps <85 card and drops nailed card");

  // 2. Drill the weak card, score 95, and confirm it leaves Weak spots.
  await page.click('[data-deck="weak:spots"]');
  await page.waitForSelector("#record");
  await page.waitForTimeout(1200);
  await page.evaluate(() => { window.__sdk.score = 95; });
  await page.click("#record");
  await page.waitForSelector("#record.recording");
  await page.waitForTimeout(700);
  await page.click("#record");
  await page.waitForSelector("#comparison .dial-value");
  await page.click("#back");
  await page.waitForSelector('[data-section="phrases"]');
  ok(!(await page.$('[data-deck="weak:spots"]')), "Weak spots disappears once the card clears 85");

  // 3. Retire dueCard from Review; confirm it leaves due() but remains in its deck.
  await page.click('[data-section="phrases"]');
  await page.click('[data-deck-fold="Salutacions"]');
  await page.click(`[data-drill="${seeded.dueId}"]`);
  await page.waitForSelector("#record");
  await page.click("#back");
  const phraseText = await page.evaluate(async (id) => {
    const { library } = await import("/js/store.js");
    return library.phrases.find((p) => p.id === id)?.text || "";
  }, seeded.dueId);
  await page.fill("#search", phraseText);
  await page.waitForSelector(`[data-phrase="${seeded.dueId}"]`);
  await page.click(`[data-phrase="${seeded.dueId}"]`);
  await page.waitForSelector("#p-retire");
  await page.click("#p-retire");
  ok(/Bring back to Review/.test(await page.textContent("#p-retire")), "phrase sheet toggles retire label");
  await page.click("#sheet button.link[data-close-sheet]");
  const stillDue = await page.evaluate(async (id) => {
    const { library, settings } = await import("/js/store.js");
    return library.due(settings.language).some((p) => p.id === id);
  }, seeded.dueId);
  ok(!stillDue, "retired card is excluded from due()");

  // 4. Daily Review size in Settings changes reviewToday() session size.
  await page.click("[data-go-home]");
  await page.click("#open-settings");
  await page.waitForSelector("#s-review-cap");
  await page.selectOption("#s-review-cap", "5");
  await page.click("[data-go-home]");
  await page.waitForSelector("[data-review]");
  await page.click("[data-review]");
  const queueLen = await page.evaluate(async () => (await import("/js/core.js")).state.queue.length);
  ok(queueLen === 5, `configurable Daily Review size sets queue length to 5 (got ${queueLen})`);

  await done(browser, errors);
})().catch((error) => { console.log("weak-and-retire: crashed —", error.message.split("\n").slice(0, 3).join(" ")); process.exit(1); });
