// The drill's "Now say it" panel (v169, replacing the v148 dock): Build's
// layout under the sentence — Listen, the mic, Yours; the score under them;
// Next under that; Listen for and everything else below. Not in road or
// quiet mode. Set SHOTS to keep screenshots.
const { open, stubWorker, fakeAzure, tally } = require("./lib.js");
const { ok, done } = tally("drill-say");

(async () => {
  const { browser, page, errors } = await open({
    settings: { azureKey: "k", mixVoices: false },
    init: fakeAzure,
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
  });
  await stubWorker(page);
  await page.setViewportSize({ width: 390, height: 700 });
  const shot = async (name) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true }); };
  const top = (sel) => page.$eval(sel, (el) => el.getBoundingClientRect().top).catch(() => null);
  const inView = (sel) => page.$eval(sel, (el) => {
    const r = el.getBoundingClientRect();
    return r.height > 0 && r.top >= 0 && r.bottom <= window.innerHeight;
  }).catch(() => false);
  await page.waitForSelector(".tile");

  // A long Listen-for note: it must sit below the panel, not push it off screen.
  await page.evaluate(async () => {
    const { library } = await import("/js/store.js");
    const p = library.phrases.find((x) => x.deck === "Salutacions");
    p.focusNote = "A long note. ".repeat(40);
    library.savePhrases();
  });
  await page.click('[data-section="phrases"]');
  await page.click('[data-deck-fold="Salutacions"]');
  await page.click("[data-drill] >> nth=0");
  await page.waitForSelector(".drill-text");
  await page.waitForTimeout(1200);

  ok(!(await page.$(".drill-dock")), "no dock at the foot any more");
  ok(await page.$(".card .say-panel"), "the panel is inside the card");
  ok((await page.textContent(".say-panel .say-label")).trim() === "Now say it", "headed Now say it");
  const order = await page.evaluate(() => {
    const after = (a, b) => Boolean(document.querySelector(a).compareDocumentPosition(document.querySelector(b)) & Node.DOCUMENT_POSITION_FOLLOWING);
    return after(".drill-translation, #reveal", ".say-panel") && after(".say-panel", "#next") && after("#next", ".focus-note");
  });
  ok(order, "sentence, then the panel, then Next, then Listen for");
  for (const sel of ["#listen", "#record", "#say-yours", "#next"]) ok(await inView(sel), `before a go: ${sel} is on screen`);
  ok(await page.$eval("#say-yours", (b) => b.disabled), "Yours waits for a take");
  // v173: Listen is the filled button in the row, and wider than Yours.
  ok(await page.$eval("#listen", (b) => b.classList.contains("btn-primary")), "Listen is filled");
  // v175: and Yours balances it — the same size, filled in your blue.
  ok(await page.evaluate(() => {
    const a = document.querySelector("#listen").getBoundingClientRect();
    const b = document.querySelector("#say-yours").getBoundingClientRect();
    return Math.abs(a.width - b.width) <= 1 && Math.abs(a.height - b.height) <= 1;
  }), "Listen and Yours are the same size");
  ok(await page.$eval("#say-yours", (b) => b.classList.contains("btn-you")), "Yours is filled blue");
  ok(!(await page.$(".record-wrap")), "no second record button in the page");
  ok((await page.$$("#record")).length === 1 && (await page.$$("#next")).length === 1, "one mic, one Next");
  ok(await page.$(".say-panel #slow") && (await page.$(".say-panel #history")), "Slow and History in the panel");
  await shot("drill-say-before");

  // A low score, so there is a weakest word to name (and not to play twice).
  await page.evaluate(() => { window.__sdk.score = 61; });
  await page.click("#record");
  await page.waitForSelector("#record.recording");
  await page.waitForTimeout(700);
  ok(/Recording…/.test(await page.textContent("#record-label")), "recording shows its timer under the row");
  await page.click("#record");
  await page.waitForSelector(".say-panel .dial-value");
  ok((await page.textContent(".say-panel .dial-value")).trim() === "61", "the score is in the panel");
  ok(await page.$eval(".say-panel .dial circle", (c) => getComputedStyle(c).stroke !== getComputedStyle(c.closest(".say-panel")).backgroundColor),
    "the dial's track shows against the panel");
  ok(/Again\? Tap the mic/.test(await page.textContent("#record-label")), "then: Again? Tap the mic.");
  ok(await page.$eval("#say-yours", (b) => !b.disabled), "Yours plays the take");
  ok((await page.$$(".say-chips .chip")).length > 0, "the words as chips with their scores");
  for (const sel of ["#listen", "#record", ".say-panel .dial-value"]) ok(await inView(sel), `after a go: ${sel} is on screen`);
  ok((await top(".say-panel")) < (await top("#compare-details")), "Compare is below the panel");
  // v173: Compare has the model beside you, to A/B without scrolling up.
  await page.click("#compare-details summary");
  ok(await page.$("#compare-details #compare-listen") && (await page.$("#compare-details #play-you")), "Compare has Model and You side by side");
  ok(await page.evaluate(() => {
    const a = document.querySelector("#compare-listen").getBoundingClientRect();
    const b = document.querySelector("#play-you").getBoundingClientRect();
    return Math.abs(a.top - b.top) < 2;
  }), "on one row");
  await page.click("#compare-listen");
  await page.waitForTimeout(300);
  await shot("drill-say-compare");
  await page.click("#compare-details summary");
  ok(await page.evaluate(() => !document.querySelector("#comparison .score-head")), "the score is not repeated below");
  // v171: a chip says its word as it opens — the word alone, punctuation off.
  await page.evaluate(() => {
    window.__said = [];
    window.SpeechSDK.SpeechSynthesizer = function () {
      this.close = () => {};
      this.speakTextAsync = (t, ok, bad) => { window.__said.push(t); bad("logged"); };
    };
  });
  const lastChip = page.locator(".say-chips .chip").last();
  const word = (await lastChip.textContent()).replace(/\s*\d+\s*$/, "").replace(/[.,!?¿¡]/g, "").trim();
  await lastChip.click();
  await page.waitForFunction(() => window.__said.length > 0);
  const said = await page.evaluate(() => window.__said);
  ok(said.some((t) => t.includes(word)) && !said.some((t) => /[.,!?]/.test(t.replace(/<[^>]+>/g, "").replace(/rate="[^"]*"/g, ""))),
    `tapping a chip says that word (${word})`);
  ok(await page.$("#phoneme-detail .phoneme-box"), "a chip opens its sounds");
  // v174: one way to hear a word — the chip. No ▸ row under the weakest word,
  // no play buttons in the sounds box.
  ok(!(await page.$(".say-panel [data-say-word]")), "no second or third play button for a word");
  ok(await page.isVisible(".say-panel .say-chip-note"), "the chips say they can be tapped");
  await shot("drill-say-after");
  await page.emulateMedia({ colorScheme: "dark" });
  await shot("drill-say-after-dark");
  await page.emulateMedia({ colorScheme: "light" });

  await page.click("#next");
  await page.waitForFunction(() => /2\/15/.test(document.querySelector(".progress-pill")?.textContent ?? ""));
  ok(!(await page.$(".say-panel .dial-value")), "a new card starts with no score");

  // v179: a word heard that is not in the phrase (Azure's Insertion) is not a
  // chip and not scored, the phone's "grade me twice on pa".
  await page.waitForTimeout(1200);
  const card2 = (await page.textContent(".drill-text")).trim().split(/\s+/);
  await page.evaluate((words) => {
    const W = (Word, AccuracyScore, ErrorType = "None") => ({ Word, PronunciationAssessment: { AccuracyScore, ErrorType }, Phonemes: [] });
    window.__sdk.words = [W(words[0], 100), W("pa", 54, "Insertion"), ...words.slice(1).map((w) => W(w, 100))];
  }, card2);
  await page.click("#record");
  await page.waitForSelector("#record.recording");
  await page.waitForTimeout(700);
  await page.click("#record");
  await page.waitForSelector(".say-panel .dial-value");
  ok((await page.$$(".say-chips .chip")).length === card2.length, `one chip per word of the phrase, none for the extra (${card2.length})`);
  ok((await page.textContent(".say-panel .dial-value")).trim() === "100", "the extra word does not set the dial");
  ok(/Also heard, not in the phrase: «pa»/.test(await page.textContent(".say-panel")), "it is named as heard besides");
  const filed = await page.evaluate(() => JSON.parse(localStorage.getItem("xerra.attempts")).at(-1));
  ok(filed.words.every((w) => w.errorType !== "Insertion") && filed.extra?.[0] === "pa", "filed: the phrase's words, the extra apart");
  await shot("drill-say-extra");
  await page.evaluate(async () => {
    window.__sdk.words = undefined;
    const { attemptScore } = await import("/js/store.js");
    window.__old = attemptScore({ words: [
      { word: "una", score: 100, errorType: "None" }, { word: "pa", score: 54, errorType: "Insertion" }, { word: "barra", score: 90, errorType: "None" },
    ] });
  });
  ok((await page.evaluate(() => window.__old)) === 90, "an older attempt with an Insertion filed scores without it");

  // v178: Back, from the second card on — the card before, fresh.
  ok(await page.$(".say-next-row #prev"), "the second card has Back beside Next");
  await shot("drill-say-back");
  await page.click("#prev");
  await page.waitForFunction(() => /1\/15/.test(document.querySelector(".progress-pill")?.textContent ?? ""));
  ok(!(await page.$("#prev")), "Back goes to the card before, which has no Back of its own");
  await page.click("#next");
  await page.waitForFunction(() => /2\/15/.test(document.querySelector(".progress-pill")?.textContent ?? ""));

  // An unscored go shows its error in the panel.
  await page.waitForTimeout(1200);
  await page.evaluate(async () => {
    const { scoring } = await import("/js/speech.js");
    scoring.score = async () => { scoring.lastError = "Scoring failed in the check."; return null; };
  });
  await page.click("#record");
  await page.waitForSelector("#record.recording");
  await page.waitForTimeout(700);
  await page.click("#record");
  await page.waitForSelector(".say-panel .notice.bad");
  ok(true, "a failed score says so in the panel");

  await page.click("#road-toggle");
  ok(!(await page.$(".say-panel")) && (await page.$(".record-wrap #record")), "road mode keeps its own layout");
  ok(await page.$(".drill-next #prev"), "road mode has Back too");
  await page.click("#road-toggle");
  await page.click("#quiet-toggle");
  ok(!(await page.$(".say-panel")), "quiet mode has no panel");

  // v172: with no key the panel says so, before a go and after it — never blank.
  await page.click("#quiet-toggle");
  await page.evaluate(async () => {
    const { settings } = await import("/js/store.js");
    settings.azureKey = "";
    settings.save();
  });
  await page.click("#next");
  await page.waitForSelector(".say-panel #record");
  ok(/Azure key/.test(await page.textContent("#record-label")), "no key: the hint says scoring needs it");
  await page.waitForTimeout(1200);
  await page.click("#record");
  await page.waitForSelector("#record.recording");
  await page.waitForTimeout(700);
  await page.click("#record");
  await page.waitForSelector(".say-panel .notice.bad");
  ok(/no Azure key/.test(await page.textContent(".say-panel .notice.bad")), "no key: a go says it wasn't scored, and why");

  await done(browser, errors);
})().catch((error) => { console.log("drill-say: crashed —", error.message.split("\n").slice(0, 3).join(" ")); process.exit(1); });
