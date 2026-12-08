// Real life (v158): "Send to practice list" moves the answer — and the
// Spanish card sent from it — out of Quick into My phrases, which the
// Practice list shows on that card's own language side. Set SHOTS to keep
// screenshots.
const { open, stubWorker, tally } = require("./lib.js");
const { ok, done } = tally("quick-practice");

const CA = { text: "On és la farmàcia?", translation: "Where is the pharmacy?" };
const ES = { text: "¿Dónde está la farmacia?", translation: "Where is the pharmacy?" };

(async () => {
  const shot = async (page, name) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true }); };
  const { browser, page, errors } = await open({ settings: { language: "ca-ES" } });
  await stubWorker(page, {
    "/quick-phrase": (b) => (b.languageCode === "es-ES" ? ES : CA),
    "/quick-notes": { situation: "In the street.", usageNote: "Neutral.", focusNote: "stress on ma." },
  });
  const deckOf = (text) => page.evaluate((t) => JSON.parse(localStorage.getItem("xerra.phrases")).find((p) => p.text === t)?.deck, text);
  await page.waitForSelector(".tile");
  await page.click('[data-section="quick"]');
  await page.fill("#quick-ask", "where is the pharmacy");
  await page.click("#quick-go");
  await page.waitForSelector("[data-quick-practice]");
  ok((await page.textContent("[data-quick-practice]")).trim() === "Send to practice list", "the answer has Send to practice list");
  await page.click("[data-quick-send]");
  await page.waitForSelector("[data-quick-practice-other]");
  ok(true, "and so does the Spanish card under it");
  await shot(page, "quick-practice-before");

  await page.click("[data-quick-practice]");
  await page.waitForFunction(() => !document.querySelector("[data-quick-practice]"));
  ok((await deckOf(CA.text)) === "My phrases", "the Catalan card moves to My phrases");
  ok(/In your Practice list, in My phrases/.test(await page.textContent(".quick-card")), "and the card says so");
  ok((await deckOf(ES.text)) === "Quick", "the Spanish one is left where it was");

  await page.click("[data-quick-practice-other]");
  await page.waitForFunction(() => !document.querySelector("[data-quick-practice-other]"));
  ok((await deckOf(ES.text)) === "My phrases", "then the Spanish card moves too");
  ok(/My phrases on the Spanish side/.test(await page.textContent(".quick-other")), "and says it is on the Spanish side");
  await shot(page, "quick-practice-after");

  // Practise it follows the card to its new deck.
  await page.click("[data-quick-drill]");
  await page.waitForSelector(".progress-pill");
  ok((await page.textContent("#view")).includes(CA.text), "Practise it drills the card in its new deck");

  // The Practice list, on each side.
  const practice = async () => {
    if (await page.$("#back")) await page.click("#back");
    if (await page.$("[data-go-home]")) await page.click("[data-go-home]");
    await page.waitForSelector(".tile");
    await page.click('[data-section="decks"]');
    await page.waitForTimeout(300);
    return (await page.textContent("#view")).replace(/\s+/g, " ");
  };
  ok((await practice()).includes("My phrases"), "Practice on the Catalan side lists My phrases");
  await page.evaluate(async () => { const { settings } = await import("/js/store.js"); settings.language = "es-ES"; settings.save?.(); });
  await page.reload();
  const es = await page.evaluate(async () => {
    const { library } = await import("/js/store.js");
    return { mine: library.inDeck("My phrases", "es-ES").map((p) => p.text), quick: library.inDeck("Quick", "es-ES").map((p) => p.text) };
  });
  ok(es.mine.includes(ES.text) && !es.quick.includes(ES.text), "the Spanish card is in My phrases on the Spanish side");
  ok((await practice()).includes("My phrases"), "and Practice on the Spanish side lists it");
  await shot(page, "quick-practice-es");

  await done(browser, errors);
})();
