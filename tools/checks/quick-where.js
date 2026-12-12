// Real life: two boxes for a phrase — what you want to say, and where you are.
// The place goes to /quick-phrase (v156; /complete-card before) as `situation`, stays in its box after an
// answer, and (since v157) is cleared on leaving the page.
const { open, stubWorker, tally } = require("./lib");

const CARD = {
  text: "Quina és la manera més ràpida d'enviar això al Regne Unit?",
  translation: "What's the quickest way to send this to the UK?",
  situation: "", usageNote: "Neutral.", focusNote: "Regne: the gn is one sound.", reviewNote: "",
};

(async () => {
  const { ok, done } = tally("quick-where");
  const { browser, page, errors } = await open();
  const calls = await stubWorker(page, { "/quick-phrase": { text: CARD.text, translation: CARD.translation }, "/quick-notes": { situation: "", usageNote: "Neutral.", focusNote: CARD.focusNote } });
  await page.click('[data-section="quick"]');
  await page.waitForSelector("#quick-where");
  ok(await page.evaluate(() => {
    const y = (id) => document.getElementById(id).getBoundingClientRect().top;
    return y("quick-where") < y("quick-ask") && y("quick-ask") < y("quick-go");
  }), "where (v177), then what to say, then Get the phrase");
  ok(await page.$eval("#quick-ask", (e) => !e.placeholder) && await page.$eval("#quick-where", (e) => !e.placeholder), "no example text in the boxes");

  await page.fill("#quick-ask", "what is the quickest way to get this to the uk");
  await page.fill("#quick-where", "the post office");
  await page.click("#quick-go");
  await page.waitForSelector(".quick-phrase");
  const body = calls.find((c) => c.path === "/quick-phrase")?.body;
  ok(body?.ask === "what is the quickest way to get this to the uk", "the line goes as ask");
  ok(body?.situation === "the post office", "the place goes as situation");
  ok((await page.inputValue("#quick-ask")) === "", "the line is cleared");
  ok((await page.inputValue("#quick-where")) === "the post office", "the place stays");
  const kept = await page.evaluate(() => {
    const raw = Object.keys(localStorage).filter((k) => k.startsWith("xerra.")).map((k) => localStorage.getItem(k)).join("");
    return raw.includes("the post office");
  });
  ok(kept, "the card's situation falls back to the place when none comes back");

  await page.click("#quick-home");
  await page.click('[data-section="quick"]');
  await page.waitForSelector("#quick-where");
  // v157: leaving Real life ends the visit, and the place with it (quick-send.js has the rest).
  ok((await page.inputValue("#quick-where")) === "", "going home and back clears the place (v157)");

  // Empty place: as before, no situation.
  await page.fill("#quick-where", "");
  await page.fill("#quick-ask", "a coffee please");
  await page.click("#quick-go");
  await page.waitForFunction(() => document.querySelector("#quick-go") && !document.querySelector("#quick-go").disabled);
  ok(calls.filter((c) => c.path === "/quick-phrase").pop()?.body?.situation === "", "an empty place sends an empty situation");

  await page.screenshot({ path: process.env.SHOT || require("os").tmpdir() + "/quick-where.png" });
  await done(browser, errors);
})();
