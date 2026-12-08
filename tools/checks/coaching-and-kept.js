// v159: the spelling cues on a word chip, a NoMatch go not counting while a
// network failure still does, the empty About me log staying hidden, and
// Practise the cards you kept from a message (and back to the message).
const { open, stubWorker, fakeAzure, tally } = require("./lib.js");
const { ok, done } = tally("coaching-and-kept");

(async () => {
  const { browser, page, errors } = await open({
    settings: { azureKey: "k", mixVoices: false },
    init: fakeAzure,
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
  });
  await stubWorker(page, {
    "/converse": { reply: "Bon dia! Què desitges?", replyTranslation: "Good morning! What would you like?", glossary: [], correction: null, hint: null },
    "/message": {
      translation: "Here is the message.",
      register: "Informal",
      glossary: [],
      keep: [{ text: "Quina llicència necessites?", translation: "Which licence do you need?", why: "Useful." }],
    },
  });
  await page.waitForSelector(".tile");
  const home = () => page.evaluate(async () => (await import("/js/app.js")).goHome());
  const inDrill = () => page.waitForFunction(() => /\d+\/\d+/.test(document.querySelector(".topbar")?.textContent || ""), null, { timeout: 15000 });
  const attempts = () => page.evaluate(() => JSON.parse(localStorage.getItem("xerra.attempts") || "[]"));
  const go = async () => {
    await page.waitForTimeout(1200);
    const before = (await attempts()).length;
    await page.click("#record");
    await page.waitForSelector("#record.recording");
    await page.waitForTimeout(700);
    await page.click("#record");
    await page.waitForFunction((n) => JSON.parse(localStorage.getItem("xerra.attempts") || "[]").length > n, before);
    // Wait for scoring to settle (retry included), not just for the filing.
    // (Polled from here: waitForFunction treats an async predicate's Promise as truthy.)
    for (let i = 0; i < 150 && (await page.evaluate(async () => (await import("/js/core.js")).state.scoringNow)); i++) {
      await page.waitForTimeout(100);
    }
    return (await attempts()).at(-1);
  };

  // 1. The empty interview log is there and hidden (the [hidden] rule).
  await page.click("[data-about]");
  await page.waitForSelector("#about-log", { state: "attached" });
  ok(await page.$eval("#about-log", (el) => el.hidden && getComputedStyle(el).display === "none"), "empty #about-log is hidden");
  await home();

  // 2. The spelling cues, on words that used to get the wrong one.
  const cues = await page.evaluate(async () => {
    const { soundHints } = await import("/js/phonemes.js");
    const say = (w) => soundHints(w, [], "ca-ES").hints.join(" | ");
    return Object.fromEntries(["per", "mar", "amor", "parlar", "carrer", "el", "de", "taxi", "caixa", "exemple", "metge", "cantant", "cotxe", "despatx", "clar", "ahir", "color", "valor", "ho", "hi"].map((w) => [w, say(w)]));
  });
  ok(/said here/.test(cues.per) && /said here/.test(cues.mar) && /said here/.test(cues.amor), "final r is said in per, mar, amor");
  ok(!/silent/.test(cues.amor), "and amor is not also told it is silent");
  ok(/silent here/.test(cues.parlar) && /silent here/.test(cues.carrer), "final r is silent in parlar, carrer");
  ok(["clar", "ahir", "color"].every((w) => /silent here/.test(cues[w])) && /said here/.test(cues.valor), "clar, ahir, color silent; valor said (Wiktionary, Central)");
  ok(/little unstressed word/.test(cues.el) && !/pronoun —/.test(cues.el.split("|")[0].replace(/\(.*?\)/g, "")) && /little unstressed/.test(cues.de), "el and de are little unstressed words, not 'weak pronoun'");
  ok(/ho ≈ u/.test(cues.ho) && /ee/.test(cues.hi) && !/'uh'/.test(cues.ho + cues.hi), "ho is u, hi is i — not 'uh'");
  ok(/firm r/.test(cues.mar) && !/tap/.test(cues.mar), "a said final r is firm, not a light tap");
  ok(/'ks'/.test(cues.taxi) && !/'sh'/.test(cues.taxi), "taxi is ks, not sh");
  ok(/caixa/.test(cues.caixa) && !/'ks'/.test(cues.caixa), "caixa is sh");
  ok(/'gz'/.test(cues.exemple), "exemple is gz");
  ok((cues.metge.match(/judge|measure/g) || []).length === 1, "metge gets one cue for tg, not two");
  ok(/dropped/.test(cues.cantant), "cantant drops the final t");
  ok(/church/.test(cues.cotxe) && !/shoe/.test(cues.cotxe) && /church/.test(cues.despatx) && !/shoe/.test(cues.despatx), "cotxe, despatx: tx is ch, with no sh beside it");

  // 3. A scored go, then the word chip shows its cues.
  await page.click('[data-section="phrases"]');
  await page.click('[data-deck-fold="Salutacions"]');
  await page.click("[data-drill] >> nth=0");
  await page.waitForSelector("#record");
  const first = await go();
  ok(first.engine === "Azure" && !first.scoringFailed, "a heard go is scored");
  await page.click("#word-details summary");
  await page.click("#word-details .chip");
  await page.waitForSelector("#phoneme-detail");
  ok(Boolean(await page.$("#phoneme-detail .phoneme-box")), "a word chip opens its sound breakdown");

  // 4. NoMatch: filed, but not a good go. A network failure: filed as Not scored, and counts.
  const goods = () => page.evaluate(async (id) => (await import("/js/store.js")).library.goodAttempts(id), first.phraseID);
  const g1 = await goods();
  await page.evaluate(() => { window.__sdk.once = "nomatch"; });
  const nomatch = await go();
  ok(nomatch.scoringFailed === true && nomatch.engine === "Azure failed", "NoMatch is marked a failed scoring");
  ok((await goods()) === g1, "and is not a good go");
  await page.evaluate(() => { window.__sdk.once = "error"; });
  const offline = await go();
  ok(!offline.scoringFailed && offline.engine === "Not scored", "a network failure is filed as Not scored, not failed");
  ok((await goods()) === g1 + 1, "and counts as a spoken go, as offline always did");
  await page.evaluate(() => { window.__sdk.once = "ok"; });

  // 5. A Review go said offline takes the card off due() — no re-deal tomorrow of the same ten.
  const offReview = await page.evaluate(async () => {
    const { library, settings } = await import("/js/store.js");
    const card = library.drillable(settings.language)[5];
    library.recordAttempt({ id: "old", phraseID: card.id, recordedAt: new Date(Date.now() - 3 * 864e5).toISOString(), duration: 1, mode: "listen", overall: 90, accuracy: 90, words: [], engine: "Fake" });
    const dueBefore = library.due(settings.language).some((p) => p.id === card.id);
    library.recordAttempt({ id: "off", phraseID: card.id, recordedAt: new Date().toISOString(), duration: 1, mode: "listen", review: true, overall: null, words: [], engine: "Not scored" });
    return { dueBefore, dueAfter: library.due(settings.language).some((p) => p.id === card.id) };
  });
  ok(offReview.dueBefore && !offReview.dueAfter, "a Review go said offline clears the card from due()");

  // 6. Message → Keep → Practise → Back returns to the message.
  await home();
  await page.click('[data-section="quick"]');
  await page.fill("#msg-text", "Necessito una llicència.");
  await page.click("#msg-go");
  await page.waitForSelector("#msg-show");
  ok(!(await page.$("#msg-practise-go")), "no Practise button behind the gist gate");
  await page.click("#msg-show");
  await page.waitForSelector("#msg-keep [data-keep]");
  await page.click("#msg-keep [data-keep]");
  await page.waitForSelector("#msg-practise-go");
  await page.click("#msg-practise-go");
  await page.waitForSelector("#record");
  ok(/Quina llicència/.test(await page.textContent(".drill-text").catch(() => "")) || (await page.evaluate(async () => (await import("/js/core.js")).state.queue[0]?.text)) === "Quina llicència necessites?", "the kept card is drilled");
  await page.click("#back");
  await page.waitForSelector("#msg-practise-go");
  ok(true, "Back from the kept cards returns to the message");

  // 7. Chat → Keep a partner line → Practise it → Back returns to the chat.
  await home();
  await page.click('[data-section="xerrada"]');
  await page.click("#chat-go");
  await page.waitForSelector("[data-more]", { timeout: 15000 });
  await page.click("[data-more] >> nth=-1");
  await page.waitForSelector("[data-keep]:not([disabled])");
  await page.click("[data-keep]:not([disabled]) >> nth=-1");
  await page.waitForSelector("#xat-practise-go");
  await page.click("#xat-practise-go");
  await inDrill();
  ok((await page.evaluate(async () => (await import("/js/core.js")).state.queue[0]?.text)) === "Bon dia! Què desitges?", "the kept chat line is drilled");
  await page.click("#back");
  await page.waitForSelector("#xat-practise-go");
  ok(true, "Back from it returns to the chat");

  await done(browser, errors);
})().catch((error) => { console.log("coaching-and-kept: crashed —", error.message.split("\n").slice(0, 3).join(" ")); process.exit(1); });
