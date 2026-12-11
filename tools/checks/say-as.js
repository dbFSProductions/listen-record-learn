// v160 Say it as: words the voices get wrong ("Em dic Fin" → "Finlandia"),
// and what they are given instead. Asserts what text reaches the synthesiser
// (a recording fake), never the card's or the scorer's text.
const { open, stubWorker, fakeAzure, tally } = require("./lib.js");
const { ok, done } = tally("say-as");

(async () => {
  const { browser, page, errors } = await open({
    settings: { azureKey: "k", mixVoices: false },
    init: fakeAzure,
  });
  await stubWorker(page);
  await page.waitForSelector(".tile");
  // Record what each voice is asked to say, and answer with a few bytes.
  await page.evaluate(() => {
    window.__said = [];
    window.SpeechSDK.SpeechSynthesizer = function () {
      this.close = () => {};
      this.speakTextAsync = (text, ok) => { window.__said.push(text); setTimeout(() => ok({ reason: 9, audioData: new Uint8Array(64).buffer }), 10); };
    };
    window.__utter = [];
    const Real = window.SpeechSynthesisUtterance;
    window.SpeechSynthesisUtterance = function (text) { window.__utter.push(text); return new Real(text); };
  });
  const said = () => page.evaluate(() => window.__said.slice());

  // 1. The rule itself.
  const unit = await page.evaluate(async () => {
    const { spokenText } = await import("/js/store.js");
    const s = { sayAs: { "ca-ES": [{ word: "Fin", say: "Finn" }, { word: "hac", say: "ac" }], "es-ES": [{ word: "Fin", say: "Fin" }] } };
    return ["Em dic Fin.", "Finestra", "fin", "La HAC", "la hac", "zhac"].map((t) => spokenText(t, "ca-ES", s)).concat(spokenText("el fin", "es-ES", s));
  });
  ok(unit[0] === "Em dic Finn.", `Fin → Finn in a sentence (${unit[0]})`);
  ok(unit[1] === "Finestra", "whole words only: Finestra untouched");
  ok(unit[2] === "fin", "a capitalised entry leaves lower-case fin alone");
  ok(unit[3] === "La ac" && unit[4] === "la ac", "a lower-case entry matches any case");
  ok(unit[5] === "zhac", "not inside another word");
  ok(unit[6] === "el fin", "per language");

  // 1b. Whole card only: the letter "de", not the word de in a sentence.
  const whole = await page.evaluate(async () => {
    const { spokenText, cleanSayAs } = await import("/js/store.js");
    const s = { sayAs: cleanSayAs({ "ca-ES": [{ word: "de", say: "dé", whole: true }] }) };
    return { kept: s.sayAs["ca-ES"][0].whole, card: spokenText("de", "ca-ES", s), dot: spokenText("De.", "ca-ES", s), sentence: spokenText("Sóc de Barcelona.", "ca-ES", s) };
  });
  ok(whole.kept === true, "whole: true survives cleaning");
  ok(whole.card === "dé" && whole.dot === "dé", "a whole-card rule changes the card de (and De.)");
  ok(whole.sentence === "Sóc de Barcelona.", "and leaves de in a sentence alone");

  // 1c. v161: in the alphabet deck the voice is given the letter for each
  // letter name, two-word names included; no other card changes.
  const abc = await page.evaluate(async () => {
    const { spokenFor, ALPHABET_DECK } = await import("/js/store.js");
    const none = { sayAs: {} };
    const own = { sayAs: { "ca-ES": [{ word: "ge", say: "gé", whole: true }] } };
    const card = (text, deck = ALPHABET_DECK, language = "ca-ES") => ({ text, deck, language });
    const names = ["ge", "ics", "e", "la u", "be alta", "ve baixa", "doble ve", "ce trencada", "ela geminada", "i grega", "ema"];
    return {
      out: names.map((t) => spokenFor(card(t), none)),
      elsewhere: spokenFor(card("de", "Paraules · Números 1–10"), none),
      spanish: spokenFor(card("ge", ALPHABET_DECK, "es-ES"), none), own: spokenFor(card("ge"), own),
    };
  });
  ok(JSON.stringify(abc.out) === JSON.stringify(["g", "x", "e", "la u", "b alta", "v", "w", "c trencada", "l geminada", "i grega", "ema"]),
    `alphabet names given as letters (${abc.out.join(", ")})`);
  ok(abc.elsewhere === "de" && abc.spanish === "ge", "only the Catalan alphabet deck");
  ok(abc.own === "gé", "a rule of the user's for the letter wins");
  const heard = await page.evaluate(async () => {
    const { speech } = await import("/js/speech.js");
    const { settings, ALPHABET_DECK } = await import("/js/store.js");
    await speech.modelAudio({ text: "ce trencada", language: "ca-ES", deck: ALPHABET_DECK }, settings);
    return window.__said.at(-1);
  });
  ok(heard === "c trencada", `the synthesiser is given c trencada (${heard})`);
  await page.evaluate(() => { window.__said.length = 0; });

  // 2. Settings: add Fin → Finn from the panel.
  await page.click("#open-settings");
  await page.waitForSelector("#s-sayas-add", { state: "attached" });
  await page.fill("#s-sayas-word", "Fin");
  await page.fill("#s-sayas-say", "Fiin");
  await page.click("#s-sayas-try");
  await page.waitForFunction(() => window.__said.length > 0);
  ok((await said()).at(-1) === "Fiin", "▶ beside the boxes tries the spelling as typed");
  await page.fill("#s-sayas-say", "Finn");
  await page.click("#s-sayas-add");
  await page.waitForSelector(".sayas-row");
  ok(/Fin\s*→\s*Finn/.test(await page.textContent(".sayas-row")), "the row shows Fin → Finn");
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("xerra.settings")).sayAs);
  ok(stored?.["ca-ES"]?.[0]?.say === "Finn", "kept in settings, under ca-ES");
  await page.$eval("#s-sayas", (el) => el.scrollIntoView());
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/say-as.png` });
  const n = (await said()).length;
  await page.click("[data-sayas-hear='0']");
  await page.waitForFunction((k) => window.__said.length > k, n);
  ok((await said()).at(-1) === "Finn", "▶ on the row says the word the way a card will get it");
  ok(/Said by/.test(await page.textContent("#s-sayas-result")), "and names the voice that said it");

  // The whole-card box, through the panel: the toast counts the cards it reaches.
  await page.fill("#s-sayas-word", "te");
  await page.fill("#s-sayas-say", "té");
  await page.check("#s-sayas-whole");
  await page.click("#s-sayas-add");
  await page.waitForSelector(".sayas-row >> nth=1");
  ok(/whole card/.test(await page.textContent(".sayas-row >> nth=1")), "a whole-card row says so");
  ok(/1 card gets fresh audio/.test(await page.textContent("#toast, .toast").catch(() => "")), `the toast counts one card for te (${await page.textContent("#toast, .toast").catch(() => "?")})`);
  await page.click("[data-sayas-remove='1']");

  // 3. A card: the voice is given Finn, the card and its cache follow the rule.
  const card = await page.evaluate(async () => {
    const { speech } = await import("/js/speech.js");
    const { settings } = await import("/js/store.js");
    const phrase = { text: "Em dic Fin.", language: "ca-ES" };
    const a = await speech.modelAudio(phrase, settings);
    const before = window.__said.length;
    await speech.modelAudio(phrase, settings); // cached: no second request
    const cached = window.__said.length === before;
    settings.sayAs = { "ca-ES": [{ word: "Fin", say: "Fiiin" }] };
    await speech.modelAudio(phrase, settings); // changed rule: a fresh clip
    const last = window.__said.at(-1);
    settings.sayAs = { "ca-ES": [{ word: "Fin", say: "Finn" }] };
    settings.save();
    return { got: Boolean(a), cached, last, text: phrase.text };
  });
  ok(card.got && (await said()).includes("Em dic Finn."), "a card with Fin in it is synthesised as Em dic Finn.");
  ok(card.cached, "and the clip is cached");
  ok(card.last === "Em dic Fiiin.", "a changed spelling makes a fresh clip, not the old one");
  ok(card.text === "Em dic Fin.", "the card's own text is untouched");

  // 4. The phone's own voice gets it too.
  const utter = await page.evaluate(async () => {
    const { browserSpeech } = await import("/js/speech.js");
    browserSpeech.speak("Em dic Fin.", "ca-ES");
    return window.__utter.at(-1);
  });
  ok(utter === "Em dic Finn.", `the phone voice is given Finn too (${utter})`);

  // 5. Backup: exported, and an import puts it back.
  const backup = await page.evaluate(async () => {
    const { library, settings } = await import("/js/store.js");
    const json = await library.exportJSON();
    settings.sayAs = {};
    settings.save();
    await library.importJSON(json);
    return { exported: JSON.parse(json).sayAs, restored: settings.sayAs };
  });
  ok(backup.exported?.["ca-ES"]?.[0]?.word === "Fin", "sayAs is in the export");
  ok(backup.restored?.["ca-ES"]?.[0]?.say === "Finn", "and an import restores it");

  // 6. Remove.
  await page.evaluate(async () => (await import("/js/settings.js")).renderSettings());
  await page.waitForSelector("[data-sayas-remove='0']");
  await page.click("[data-sayas-remove='0']");
  ok(!(await page.$(".sayas-row")), "✕ removes the row");

  await done(browser, errors);
})().catch((error) => { console.log("say-as: crashed —", error.message.split("\n").slice(0, 3).join(" ")); process.exit(1); });
