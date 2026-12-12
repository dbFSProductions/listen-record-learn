// Build, the sentence game on its home square (v166): the articles each rule
// takes (Catalan's l', al and a l' included), sentences from the decks (v167),
// one whole round with a wrong tile on the way, the hint, the tally, that a
// round writes no attempt, and the Spanish and Italian sides. Then "Now say
// it" (v167): a take with Chromium's fake microphone, played back without a
// key and scored by a fake Azure with one — and still no attempt filed.
// Set SHOTS to a folder to keep screenshots of the home page and the game.
const { open, stubWorker, tally } = require("./lib.js");
const { ok, done } = tally("sentences");

(async () => {
  const mic = ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"];
  const { browser, page, errors } = await open({ args: mic });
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
      round: m.dealRound("ca-ES").map((s) => (s.phraseId ? "deck" : "frame")),
      pool: m.deckPool("ca-ES").map((p) => p.text),
      deck: (() => {
        const pool = m.deckPool("ca-ES");
        const p = pool.find((x) => x.text === "Bon dia, com estàs?") ?? pool[0];
        const s = m.makeDeckSentence(p, pool);
        return { text: p.text, answer: s.answer, tiles: s.tiles.length, target: s.target, en: s.en, deck: s.deck };
      })(),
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
  ok(made.it === 0 && made.round.length === 6, "no Italian frames; six a round");
  ok(made.round.filter((k) => k === "deck").length === 3, `three of the six from the decks (${made.round.join(", ")})`);
  ok(made.pool.length > 100, `plenty of deck sentences in Catalan (${made.pool.length})`);
  ok(made.pool.every((t) => !/\d/.test(t) && t.split(/\s+/).length <= 9), "no digits, nothing long");
  ok(made.deck.answer.length >= 3 && made.deck.tiles === made.deck.answer.length + 3, `a deck sentence: its words and three decoys (${made.deck.answer.join(" | ")})`);
  ok(made.deck.answer[0] === made.deck.answer[0].toLowerCase() || /^\p{Lu}/u.test(made.deck.text.split(/\s+/)[1] ?? "x"),
    "the first word's capital is off its tile");
  ok(made.deck.answer.every((w) => !/[.,!?¿¡]/.test(w)), "no punctuation on the tiles");
  ok(made.deck.target === made.deck.text.trim() && made.deck.en && made.deck.deck, `the line is the card's own (${made.deck.target} / ${made.deck.en})`);

  // A round, by the tiles on the page.
  await page.click("[data-open-sentences]");
  await page.waitForSelector(".build-tray");
  ok(/Build/.test(await page.textContent(".page-head h1")), "the page head");
  ok(await page.$eval(".view", (v) => v.classList.contains("sec-sentences")), "the page wears Build's colour");
  const current = () => page.evaluate(async () => {
    const { state } = await import("./js/core.js");
    const g = state.sentences;
    const it = g.items[g.index];
    const decoy = Object.keys(it.decoyOf)[0];
    return { answer: it.answer, wrong: it.wrong, article: it.article, deck: it.deck, decoy, index: g.index, n: g.items.length };
  });
  const place = (text) => page.evaluate((text) => {
    const b = [...document.querySelectorAll('.build-tray .build-tile[data-where="tray"]')].find((x) => x.textContent === text);
    if (!b) throw new Error(`no tray tile "${text}"`);
    b.click();
  }, text);
  ok(await page.$eval(".build-tile", (b) => b.lang === "ca-ES"), "tiles carry their language");

  // First sentence: a wrong tile in place of the right one — the wrong
  // article in a frame, another sentence's word in a deck sentence.
  let it = await current();
  ok(it.n === 6, "six sentences");
  const swap = it.article ? [it.article, it.wrong] : [it.answer[it.answer.length - 1], it.decoy];
  for (const t of it.answer) await place(t === swap[0] ? swap[1] : t);
  await page.click("#sb-check");
  await page.waitForSelector(".build-hint:not([hidden])");
  const hint = await page.textContent(".build-hint");
  ok(it.article ? /word/.test(hint) && hint.includes(it.article) : /another sentence/.test(hint), `the hint says why (${hint.trim()})`);
  ok((await page.$$(".build-line .mark-out")).length === 1, "the wrong tile is marked as not belonging");
  ok(/1/.test(await page.textContent("#sb-misses")), "the miss is counted");
  await shot("sentences-hint");
  // Take every tile back and build it right.
  while (await page.$(".build-line .build-tile")) await page.click(".build-line .build-tile");
  for (const t of it.answer) await place(t);
  await page.click("#sb-check");
  await page.waitForSelector(".build-said");
  if (it.article) ok(await page.isVisible(".build-why"), "the why stays after a slip");

  // Now say it, with no key: the mic records, Yours plays it back, nothing is scored.
  ok(await page.isVisible("#sb-listen") && await page.isVisible("#sb-record"), "Listen and the mic under the built line");
  // v176: the same row as the drill's (sayRow) — Listen filled green, Yours
  // the same size filled blue, faded until there is a take.
  ok(await page.evaluate(() => {
    const l = document.querySelector("#sb-listen"), y = document.querySelector("#sb-yours");
    const a = l.getBoundingClientRect(), b = y.getBoundingClientRect();
    return l.classList.contains("btn-primary") && y.classList.contains("btn-you") && y.disabled &&
      Math.abs(a.width - b.width) <= 1 && Math.abs(a.height - b.height) <= 1 && l.closest(".say-box .say-row");
  }), "Build's row is the drill's: Listen green, Yours blue, the same size");
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/sentences-row.png` });
  ok(await page.$eval("#sb-yours", (b) => b.disabled), "Yours waits for a take");
  await page.click("#sb-record");
  await page.waitForSelector("#sb-record.recording");
  ok(await page.$eval("#sb-next", (b) => b.disabled), "Next waits while recording");
  await page.waitForTimeout(800);
  await page.click("#sb-record");
  await page.waitForSelector("#sb-yours:not([disabled])");
  ok(/Play Yours/.test(await page.textContent("#sb-say-note")), "no key: told to play it back");
  await page.click("#sb-yours");
  await shot("sentences-solved");

  let sawDeck = Boolean(it.deck);
  for (let n = 1; n < 6; n++) {
    await page.click("#sb-next");
    await page.waitForSelector(".build-tray");
    it = await current();
    ok(it.index === n, `sentence ${n + 1}`);
    for (const t of it.answer) await place(t);
    await page.click("#sb-check");
    await page.waitForSelector(".build-said");
    ok(await page.$eval("#sb-yours", (b) => b.disabled), "a new sentence starts with no take");
    if (it.deck) {
      ok((await page.textContent(".sb-from")).includes(it.deck), `a deck sentence says its deck (${it.deck})`);
      if (!sawDeck) await shot("sentences-deck");
      sawDeck = true;
    }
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

  // With a key, a take is scored by the (fake) scorer — and still not filed.
  {
    const { fakeAzure } = require("./lib.js");
    const s = await open({ settings: { azureKey: "k", mixVoices: false }, init: fakeAzure, args: mic });
    await stubWorker(s.page);
    await s.page.waitForSelector(".tile");
    await s.page.click("[data-open-sentences]");
    await s.page.waitForSelector(".build-tray");
    const want = await s.page.evaluate(async () => {
      const { state } = await import("./js/core.js");
      return state.sentences.items[0].answer;
    });
    const target = await s.page.evaluate(async () => (await import("./js/core.js")).state.sentences.items[0].target);
    for (const t of want) {
      await s.page.evaluate((text) => {
        [...document.querySelectorAll('.build-tray .build-tile[data-where="tray"]')].find((x) => x.textContent === text).click();
      }, t);
    }
    await s.page.click("#sb-check");
    await s.page.waitForSelector("#sb-record");
    await s.page.waitForTimeout(500);
    await s.page.click("#sb-record");
    await s.page.waitForSelector("#sb-record.recording");
    await s.page.waitForTimeout(800);
    await s.page.click("#sb-record");
    await s.page.waitForSelector("#sb-say-result .dial-value");
    ok((await s.page.textContent("#sb-say-result .dial-value")).trim() === "95", "a take is scored, the weakest word the number");
    ok((await s.page.$$("#sb-say-result .chip")).length === target.split(/\s+/).length, "a chip per word said");
    ok(!(await s.page.$eval("#sb-yours", (b) => b.disabled)), "Yours plays the take back");

    // v168: a chip says its word — the word alone, not the sentence.
    await s.page.evaluate(() => {
      window.__said = [];
      window.SpeechSDK.SpeechSynthesizer = function () {
        this.close = () => {};
        this.speakTextAsync = (t, ok, bad) => { window.__said.push(t); bad("logged"); };
      };
    });
    const chips = await s.page.$$eval("#sb-say-result [data-say-chip]", (els) => els.map((e) => e.dataset.sayChip));
    ok(chips.length && chips.every((w) => w && !/[.,!?¿¡]/.test(w)), `the chips are buttons with a sayable word (${chips.join(" | ")})`);
    const last = chips[chips.length - 1];
    await s.page.click(`#sb-say-result [data-say-chip="${last}"]`);
    await s.page.waitForFunction(() => window.__said.length > 0);
    const said = await s.page.evaluate(() => window.__said);
    ok(said.some((t) => t.includes(last)) && !said.some((t) => t.includes(target)), `tapping a chip asks for that word alone (${said.join(" | ")})`);
    ok(await s.page.isVisible(".say-chip-note"), "the chips say they can be tapped");
    ok((await s.page.evaluate(() => JSON.parse(localStorage.getItem("xerra.attempts") || "[]"))).length === 0, "saying it files no attempt");
    if (process.env.SHOTS) await s.page.screenshot({ path: `${process.env.SHOTS}/sentences-said.png`, fullPage: true });
    errors.push(...s.errors);
    await s.browser.close();
  }

  // The Spanish side deals Spanish; Italian, with no cards, says what it needs.
  for (const [language, expect] of [["es-ES", "es-ES"], ["it-IT", null]]) {
    const s = await open({ settings: { language } });
    await s.page.waitForSelector(".tile");
    if (!expect) ok(/Needs a few cards/.test(await s.page.textContent("[data-open-sentences]")), "the Italian square says it needs cards");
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
