// Real life (v157): "Where are you?" lasts as long as the visit — kept after
// an answer and across Practise it and back, cleared by going home and by
// the app being put away a while — and Send to Spanish asks the same
// question in Spanish, keeps that card on the Spanish side, and shows it
// under the Catalan one. Set SHOTS to keep screenshots.
const { open, stubWorker, tally } = require("./lib.js");
const { ok, done } = tally("quick-send");

const CA = { text: "On és la farmàcia?", translation: "Where is the pharmacy?" };
const ES = { text: "¿Dónde está la farmacia?", translation: "Where is the pharmacy?" };

(async () => {
  const shot = async (page, name) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }); };
  const { browser, page, errors } = await open({ settings: { language: "ca-ES" } });
  const calls = await stubWorker(page, {
    "/quick-phrase": (body) => (body.languageCode === "es-ES" ? ES : CA),
    "/quick-notes": (body) => ({ situation: "In the street.", usageNote: "Neutral.", focusNote: body.languageCode === "es-ES" ? "farmacia: stress on ma." : "farmàcia: stress on ma." }),
  });
  await page.waitForSelector(".tile");
  const where = () => page.inputValue("#quick-where");
  const toQuick = async () => { await page.click('[data-section="quick"]'); await page.waitForSelector("#quick-where"); };

  // The place: kept after an answer, and across Practise it and back.
  await toQuick();
  await page.fill("#quick-where", "the high street");
  await page.fill("#quick-ask", "where is the pharmacy");
  await page.click("#quick-go");
  await page.waitForSelector(".quick-card .focus-note");
  ok((await where()) === "the high street", "the place stays after an answer");
  await page.click("[data-quick-drill]");
  await page.waitForSelector(".progress-pill");
  ok((await page.textContent("#back")).includes("Real life"), "the drill's back says Real life");
  await page.click("#back");
  await page.waitForSelector("#quick-where");
  ok((await where()) === "the high street", "and across Practise it and back");

  // Home clears it.
  await page.click("#quick-home");
  await toQuick();
  ok((await where()) === "", "going home clears it");

  // Put away a while clears it; a quick look away does not.
  await page.fill("#quick-where", "the market");
  await page.evaluate(() => {
    const fake = (hidden) => { Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden }); document.dispatchEvent(new Event("visibilitychange")); };
    fake(true); fake(false);
  });
  ok((await where()) === "the market", "a quick look away keeps it");
  await page.evaluate(() => {
    const real = Date.now;
    const fake = (hidden) => { Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden }); document.dispatchEvent(new Event("visibilitychange")); };
    fake(true);
    Date.now = () => real() + 16 * 60 * 1000;
    fake(false);
    Date.now = real;
  });
  ok((await where()) === "", "a quarter of an hour away clears it");

  // Send to Spanish.
  await page.fill("#quick-where", "the high street");
  await page.fill("#quick-ask", "where is the pharmacy");
  await page.click("#quick-go");
  await page.waitForSelector("[data-quick-send]");
  ok((await page.textContent("[data-quick-send]")).trim() === "Send to Spanish", "the button says Send to Spanish");
  await shot(page, "quick-send-before");
  await page.click("[data-quick-send]");
  await page.waitForSelector(".quick-other-phrase");
  const sent = calls.filter((c) => c.path === "/quick-phrase").pop()?.body;
  ok(sent?.languageCode === "es-ES" && sent?.ask === "where is the pharmacy" && sent?.situation === "the high street",
    "Spanish is asked the same question, with the place");
  ok((await page.textContent(".quick-other-phrase")).trim() === ES.text, "the Spanish phrase shows under the Catalan one");
  ok((await page.textContent(".quick-phrase")).trim() === CA.text, "the Catalan card is still the answer");
  ok(!(await page.$("[data-quick-send]")), "and the button is gone, so it is sent once");
  await page.waitForFunction(() => !document.querySelector(".quick-other .quick-warming"));
  await page.waitForTimeout(200);
  const kept = await page.evaluate((t) => JSON.parse(localStorage.getItem("xerra.phrases")).find((p) => p.text === t), ES.text);
  ok(kept?.language === "es-ES" && kept?.deck === "Quick", "kept as a Spanish card in Quick");
  ok(kept?.focusNote === "farmacia: stress on ma.", "with its own notes");
  ok(calls.some((c) => c.path === "/quick-notes" && c.body.languageCode === "es-ES" && c.body.text === ES.text), "the Spanish notes are asked for the Spanish phrase");
  await shot(page, "quick-send-after");

  const sides = await page.evaluate(async (t) => {
    const { library } = await import("/js/store.js");
    return {
      ca: library.inDeck("Quick", "ca-ES").map((p) => p.text),
      es: library.inDeck("Quick", "es-ES").map((p) => p.text),
    };
  }, ES.text);
  ok(sides.es.includes(ES.text) && !sides.ca.includes(ES.text), "on the Spanish side, not the Catalan one");

  await done(browser, errors);
})();
