// v159: Weak spots (latest score under 85, weakest first), retiring a card
// from Review only, and the Daily Review size in Settings (5, 10 or 15).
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
  const home = () => page.evaluate(async () => (await import("/js/app.js")).goHome());
  // The drill is open when its topbar counts cards ("1/5"). Not #record: a
  // card behind the grammar gate has no Record until the shape is named.
  const inDrill = () => page.waitForFunction(() => /\d+\/\d+/.test(document.querySelector(".topbar")?.textContent || ""), null, { timeout: 15000 });

  const seeded = await page.evaluate(async () => {
    const { library, settings } = await import("/js/store.js");
    const [weak, weaker, nailed, dueCard] = library.drillable(settings.language);
    const at = (card, daysAgo, score, id) => ({
      id, phraseID: card.id, recordedAt: new Date(Date.now() - daysAgo * 864e5).toISOString(),
      duration: 1, mode: "listen", overall: score, accuracy: score, words: [], engine: "Fake",
    });
    library.attempts = [
      at(weak, 2, 92, "a1"), at(weak, 1, 70, "a2"),
      at(weaker, 1, 40, "a3"),
      at(nailed, 2, 60, "a4"), at(nailed, 1, 91, "a5"),
      at(dueCard, 3, 90, "a6"),
    ];
    library.saveAttempts();
    library.loadAside({});
    return {
      weak: weak.id, weaker: weaker.id, nailed: nailed.id, dueCard: dueCard.id,
      list: library.weakSpots(settings.language).map((p) => p.id),
    };
  });
  ok(seeded.list.includes(seeded.weak) && seeded.list.includes(seeded.weaker), "Weak spots holds both cards under 85");
  ok(!seeded.list.includes(seeded.nailed), "and drops the card whose latest go was 91");
  ok(seeded.list.indexOf(seeded.weaker) < seeded.list.indexOf(seeded.weak), "weakest first");

  // The Weak spots node on the Practice path, and it drills those cards.
  await home();
  await page.click('[data-section="decks"]');
  await page.waitForSelector('[data-deck="weak:spots"]');
  await page.click('[data-deck="weak:spots"]');
  await inDrill();
  const queue = await page.evaluate(async () => (await import("/js/core.js")).state.queue.map((p) => p.id));
  ok(queue.length === 2 && queue[0] === seeded.weaker, "the node drills Weak spots, weakest first");

  // Retire from the phrase sheet: out of Review, still in its deck.
  await home();
  await page.evaluate(async (id) => {
    const { library } = await import("/js/store.js");
    (await import("/js/phrase.js")).showPhrase(library.phrases.find((p) => p.id === id));
  }, seeded.dueCard);
  await page.waitForSelector("#p-retire");
  ok(await page.evaluate(async (id) => (await import("/js/store.js")).library.due("ca-ES").some((p) => p.id === id), seeded.dueCard), "the card is due before");
  await page.click("#p-retire");
  ok(/Bring back to Review/.test(await page.textContent("#p-retire")), "the sheet offers to bring it back");
  const after = await page.evaluate(async (id) => {
    const { library, settings } = await import("/js/store.js");
    const p = library.phrases.find((x) => x.id === id);
    return {
      due: library.due(settings.language).some((x) => x.id === id),
      inDeck: library.inDeck(p.deck, p.language).some((x) => x.id === id),
      exported: JSON.parse(await library.exportJSON()).reviewRetired ?? [],
    };
  }, seeded.dueCard);
  ok(!after.due && after.inDeck, "retired: out of due(), still in its deck");
  ok(after.exported.includes(seeded.dueCard), "and in the export");
  await page.click("#sheet button.link[data-close-sheet]");

  // Daily Review size: the choice is 5, 10 or 15, and it sizes the session.
  await page.click("#open-settings");
  await page.waitForSelector("#s-review-cap", { state: "attached" });
  const options = await page.$$eval("#s-review-cap option", (els) => els.map((e) => e.value));
  ok(options.join() === "5,10,15", `Review size offers 5, 10, 15 (got ${options})`);
  await page.selectOption("#s-review-cap", "5");
  await home();
  await page.waitForSelector("[data-review]");
  await page.click("[data-review]");
  await inDrill();
  const size = await page.evaluate(async () => (await import("/js/core.js")).state.queue.length);
  ok(size === 5, `a Review session is 5 cards (got ${size})`);

  await done(browser, errors);
})().catch((error) => { console.log("weak-and-retire: crashed —", error.message.split("\n").slice(0, 3).join(" ")); process.exit(1); });
