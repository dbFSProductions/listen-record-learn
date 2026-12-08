// Verifies .chat-log[hidden], failed Azure NoMatch not unlocking Level 2,
// plain-English phoneme cues, and Practise-these-cards across Reading & Chat.
const { open, stubWorker, fakeAzure, tally } = require("./lib.js");
const { ok, done } = tally("coaching-and-kept");

(async () => {
  const { browser, page, errors } = await open({
    settings: { azureKey: "k", mixVoices: false },
    init: fakeAzure,
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
  });
  await stubWorker(page, {
    "/message": {
      translation: "Here is the message.",
      register: "Informal",
      glossary: [{ text: "l·licència", gloss: "licence" }],
      keep: [{ text: "Quina l·licència necessites?", translation: "Which licence do you need?", why: "Useful phrase." }],
    },
    "/converse": {
      reply: "Bon dia! Què desitges?",
      replyTranslation: "Good morning! What would you like?",
      glossary: [],
      correction: null,
      hint: null,
    },
  });

  await page.waitForSelector(".tile");

  // 1. About me empty .chat-log[hidden] must be display: none
  await page.click("[data-about]");
  await page.waitForSelector("#about-log");
  const aboutHidden = await page.$eval("#about-log", (el) => getComputedStyle(el).display === "none");
  ok(aboutHidden, "#about-log[hidden] stays display: none");
  await page.click("#about-back");

  // 2. Phoneme cues on word chip & NoMatch not advancing Level 2
  await page.click('[data-section="phrases"]');
  await page.click('[data-deck-fold="Salutacions"]');
  await page.click("[data-drill]");
  await page.waitForSelector("#record");
  await page.waitForTimeout(1200);
  await page.click("#record");
  await page.waitForSelector("#record.recording");
  await page.waitForTimeout(700);
  await page.click("#record");
  await page.waitForSelector("#comparison .dial-value");
  await page.click("#word-details summary");
  await page.click("#word-details .chip");
  await page.waitForSelector("#phoneme-detail .phoneme-box");
  ok(Boolean(await page.$("#phoneme-detail .phoneme-box")), "word chip renders sound breakdown box");

  // Verify failed Azure attempt sets scoringFailed and doesn't increment goodAttempts
  const noMatchOk = await page.evaluate(async () => {
    const { library, settings } = await import("/js/store.js");
    const p = library.drillable(settings.language)[0];
    const before = library.goodAttempts(p.id);
    library.recordAttempt({
      id: "nm-1", phraseID: p.id, recordedAt: new Date().toISOString(),
      duration: 1, mode: "listen", overall: null, words: [], engine: "Azure failed", scoringFailed: true,
    });
    return library.goodAttempts(p.id) === before;
  });
  ok(noMatchOk, "failed Azure scoring does not increment goodAttempts");

  // 3. Real life message -> Keep card -> Practise the kept card -> Done returns to message
  await page.click("[data-go-home]");
  await page.click('[data-section="quick"]');
  await page.fill("#msg-text", "Necessito una l·licència.");
  await page.click("#msg-go");
  await page.waitForSelector("#msg-show");
  await page.click("#msg-show");
  await page.waitForSelector("#msg-keep [data-keep]");
  await page.click("#msg-keep [data-keep]");
  await page.waitForSelector("#msg-practise-go");
  await page.click("#msg-practise-go");
  await page.waitForSelector("#done");
  await page.click("#done");
  await page.waitForSelector("#msg-practise-go");
  ok(true, "Done from kept-cards session returns back to the message");

  // 4. Chat -> Keep partner line -> Practise the kept card
  await page.click("[data-go-home]");
  await page.click('[data-section="xerrada"]');
  await page.click("#chat-go");
  await page.waitForSelector("[data-more]");
  await page.click("[data-more]");
  await page.waitForSelector("[data-keep]");
  await page.click("[data-keep]");
  await page.waitForSelector("#xat-practise-go");
  ok(true, "Chat displays Practise the card you kept");

  await done(browser, errors);
})().catch((error) => { console.log("coaching-and-kept: crashed —", error.message.split("\n").slice(0, 3).join(" ")); process.exit(1); });
