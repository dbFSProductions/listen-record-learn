// Build, the sentence game on its home square (v166): the articles each rule
// takes (Catalan's l', al and a l' included), one whole round with a wrong
// article on the way, the hint and the why, the tally, that a round writes no
// attempt, and the Spanish and Italian sides. No Azure key, so nothing is said.
// Set SHOTS to a folder to keep screenshots of the home page and the game.
const { open, stubWorker, tally } = require("./lib.js");
const { ok, done } = tally("sentences");

(async () => {
  const { browser, page, errors } = await open();
  await stubWorker(page);
  const stored = (key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "null"), `xerra.${key}`);
  const shot = async (name) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true }); };

  await page.waitForSelector(".tile");
  const titles = await page.$$eval(".tile .tile-title", (els) => els.map((e) => e.textContent.trim()));
  ok(titles.length === 10, `ten tiles (${titles.length})`);
  ok(titles[6] === "Match" && titles[7] === "Build", `Match and Build side by side in the fourth row (${titles.join(", ")})`);
  ok(titles[8] === "About me" && titles[9] === "All Phrases", "About me and All Phrases still close the grid");
  ok(/Six a round/.test(await page.textContent("[data-open-sentences]")), "the Build square before any round");
  await shot("sentences-home");

  // The sentence each rule makes, read off the module the page loaded.
  const made = await page.evaluate(async () => {
    const m = await import("./js/sentences.js");
    const frame = (lang, id) => m.framesFor(lang).find((f) => f.id === id);
    const noun = (lang, id, text) => frame(lang, id).nouns.find((n) => n[0] === text);
    const make = (lang, id, text) => {
      const s = m.makeSentence(lang, frame(lang, id), noun(lang, id, text));
      return { answer: s.answer, wrong: s.wrong, target: s.target, en: s.en, tiles: s.tiles.length };
    };
    return {
      estacio: make("ca-ES", "ca-on", "l'estació"),
      hotel: make("ca-ES", "ca-vaig", "l'hotel"),
      metge: make("ca-ES", "ca-vaig", "el metge"),
      platja: make("ca-ES", "ca-vaig", "la platja"),
      entrepa: make("ca-ES", "ca-posa", "l'entrepà"),
      cap: make("ca-ES", "ca-mal", "el cap"),
      ampolla: make("ca-ES", "ca-posa", "l'ampolla d'aigua"),
      hotelEs: make("es-ES", "es-donde", "el hotel"),
      manoEs: make("es-ES", "es-duele", "la mano"),
      it: m.framesFor("it-IT").length,
      round: m.dealRound("ca-ES").length,
    };
  });
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  ok(same(made.estacio.answer, ["on és", "l'", "estació"]) && made.estacio.wrong === "la" && made.estacio.target === "On és l'estació?",
    `l' before a vowel, la the decoy (${made.estacio.target})`);
  ok(same(made.hotel.answer, ["vaig", "a l'", "hotel"]) && made.hotel.wrong === "al" && made.hotel.target === "Vaig a l'hotel.",
    `a l' before a vowel, al the decoy (${made.hotel.target})`);
  ok(same(made.metge.answer, ["vaig", "al", "metge"]) && made.metge.wrong === "a la" && made.metge.en === "I'm going to the doctor's.",
    `a + el is al (${made.metge.target} / ${made.metge.en})`);
  ok(made.platja.target === "Vaig a la platja." && made.platja.wrong === "al", "a la for a la word");
  ok(same(made.entrepa.answer, ["em posa", "un", "entrepà", "si us plau"]) && made.entrepa.target === "Em posa un entrepà, si us plau?" &&
    made.entrepa.en === "Could I have a sandwich, please?", `un does not elide (${made.entrepa.target})`);
  ok(made.cap.target === "Em fa mal el cap." && made.cap.en === "My head hurts.", "the {noun} English");
  ok(made.ampolla.target === "Em posa una ampolla d'aigua, si us plau?" && made.ampolla.en === "Could I have a bottle of water, please?",
    "a two-word noun");
  ok(made.estacio.tiles === 6 && made.entrepa.tiles === 7, "three decoys in every tray");
  ok(made.hotelEs.target === "¿Dónde está el hotel?" && made.hotelEs.wrong === "la", `Spanish: no elision (${made.hotelEs.target})`);
  ok(made.manoEs.target === "Me duele la mano." && made.manoEs.wrong === "el", "Spanish: la mano");
  ok(made.it === 0 && made.round === 6, "no Italian frames; six a round");

  // A round, by the tiles on the page.
  await page.click("[data-open-sentences]");
  await page.waitForSelector(".build-tray");
  ok(/Build/.test(await page.textContent(".page-head h1")), "the page head");
  ok(await page.$eval(".view", (v) => v.classList.contains("sec-sentences")), "the page wears Build's colour");
  const current = () => page.evaluate(async () => {
    const { state } = await import("./js/core.js");
    const g = state.sentences;
    const it = g.items[g.index];
    return { answer: it.answer, wrong: it.wrong, article: it.article, index: g.index, n: g.items.length };
  });
  const place = (text) => page.evaluate((text) => {
    const b = [...document.querySelectorAll('.build-tray .build-tile[data-where="tray"]')].find((x) => x.textContent === text);
    if (!b) throw new Error(`no tray tile "${text}"`);
    b.click();
  }, text);
  ok(await page.$eval(".build-tile", (b) => b.lang === "ca-ES"), "tiles carry their language");

  // First sentence: the wrong article in place of the right one.
  let it = await current();
  ok(it.n === 6, "six sentences");
  for (const t of it.answer) await place(t === it.article ? it.wrong : t);
  await page.click("#sb-check");
  await page.waitForSelector(".build-hint:not([hidden])");
  const hint = await page.textContent(".build-hint");
  ok(/word/.test(hint) && hint.includes(it.article), `the hint gives the article's why (${hint.trim()})`);
  ok((await page.$$(".build-line .mark-out")).length === 1, "the wrong article is marked as not belonging");
  ok(/1/.test(await page.textContent("#sb-misses")), "the miss is counted");
  await shot("sentences-hint");
  // Take every tile back and build it right.
  while (await page.$(".build-line .build-tile")) await page.click(".build-line .build-tile");
  for (const t of it.answer) await place(t);
  await page.click("#sb-check");
  await page.waitForSelector(".build-said");
  ok(await page.isVisible(".build-why"), "the why stays after a slip");
  await shot("sentences-solved");

  for (let n = 1; n < 6; n++) {
    await page.click("#sb-next");
    await page.waitForSelector(".build-tray");
    it = await current();
    ok(it.index === n, `sentence ${n + 1}`);
    for (const t of it.answer) await place(t);
    await page.click("#sb-check");
    await page.waitForSelector(".build-said");
  }
  await page.click("#sb-next");
  await page.waitForSelector("#sb-again");
  ok(/1 miss\./.test(await page.textContent(".match-result")), "the result reports the miss");
  const saved = await stored("sentences");
  ok(saved.total === 6 && saved.rounds === 1 && saved.perfect === 0, `the tally (${JSON.stringify(saved)})`);
  ok(((await stored("attempts")) || []).length === 0, "a round writes no attempt");

  await page.click(".match-result [data-go-home]");
  await page.waitForSelector(".tile");
  ok(/6 sentences built/.test(await page.textContent("[data-open-sentences]")), "the square shows the total");
  ok(!(await page.$(".match-strip")), "no Match strip");
  await browser.close();

  // The Spanish side deals Spanish; Italian says it has none yet.
  for (const [language, expect] of [["es-ES", "es-ES"], ["it-IT", null]]) {
    const s = await open({ settings: { language } });
    await s.page.waitForSelector(".tile");
    if (!expect) ok(/Catalan and Spanish/.test(await s.page.textContent("[data-open-sentences]")), "the Italian square says which languages");
    await s.page.click("[data-open-sentences]");
    if (expect) {
      await s.page.waitForSelector(".build-tray");
      ok(await s.page.$eval(".build-tile", (b, l) => b.lang === l, expect), `the ${language} round is in ${expect}`);
    } else {
      await s.page.waitForSelector("#sb-card .card");
      ok(/No sentences in Italian/.test(await s.page.textContent("#sb-card")), "Italian: no sentences yet, said plainly");
    }
    errors.push(...s.errors);
    await s.browser.close();
  }

  await done(browser, errors);
})().catch((error) => { console.log("sentences: crashed —", error.message.split("\n").slice(0, 3).join(" ")); process.exit(1); });
