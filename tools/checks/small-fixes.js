// v188: the "Smaller bugs" of the December 2026 review.
const { open, stubWorker, fakeAzure, tally } = require("./lib.js");
const { ok, done } = tally("small-fixes");

/* A zip of stored (uncompressed) entries: enough of an EPUB for the importer,
   which reads the sizes from the directory and never checks a CRC. */
function zip(files) {
  const parts = [], directory = [];
  let at = 0;
  for (const [name, text] of Object.entries(files)) {
    const n = Buffer.from(name), data = Buffer.from(text);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt32LE(data.length, 18); local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(n.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt32LE(data.length, 20); central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(n.length, 28); central.writeUInt32LE(at, 42);
    parts.push(local, n, data);
    directory.push(central, n);
    at += 30 + n.length + data.length;
  }
  const dir = Buffer.concat(directory), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 8); end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, dir, end]);
}
const encrypted = (entries) =>
  `<encryption xmlns="urn:oasis:names:tc:opendocument:xmlns:container" xmlns:enc="http://www.w3.org/2001/04/xmlenc#">${entries
    .map(([how, what]) => `<enc:EncryptedData><enc:EncryptionMethod Algorithm="${how}"/><enc:CipherData><enc:CipherReference URI="${what}"/></enc:CipherData></enc:EncryptedData>`)
    .join("")}</encryption>`;
const epub = (encryption) => zip({
  "META-INF/container.xml": `<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="b.opf"/></rootfiles></container>`,
  ...(encryption ? { "META-INF/encryption.xml": encryption } : {}),
  "b.opf": `<package xmlns="http://www.idpf.org/2007/opf"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>El far</dc:title></metadata><manifest><item id="a" href="a.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="a"/></spine></package>`,
  "a.xhtml": `<html xmlns="http://www.w3.org/1999/xhtml"><body><p>${"El far era lluny del poble. ".repeat(20)}</p></body></html>`,
});
const IDPF = "http://www.idpf.org/2008/embedding", AES = "http://www.w3.org/2001/04/xmlenc#aes128-cbc";

const READ = { translation: "See you tomorrow.", register: "", glossary: [], keep: [] };

(async () => {
  const { browser, page, errors } = await open({
    settings: { azureKey: "k", mixVoices: false, chatTalk: true },
    init: fakeAzure,
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
  });
  await stubWorker(page, { "/message": READ, "/feed": { items: [{ title: "Un episodi", link: "https://x.invalid/1", summary: "Avui parlem.", audio: "" }] } });
  await page.waitForSelector(".tile");
  const home = () => page.evaluate(async () => (await import("/js/app.js")).goHome());
  const go = (patch) =>
    page.evaluate(async (patch) => {
      const { state } = await import("/js/core.js");
      const { goHome, render } = await import("/js/app.js");
      goHome();
      Object.assign(state, patch);
      render();
    }, patch);
  const language = (code) =>
    page.evaluate(async (code) => {
      const { settings } = await import("/js/store.js");
      settings.language = code;
      settings.save();
    }, code);
  const toastText = () => page.$eval("#toast", (e) => e.textContent);

  // --- Add a word, English only, Save and practise.
  await go({ tab: "add", addKind: "word" });
  await page.fill("#f-translation", "lighthouse");
  await page.click("#word-practise");
  await page.waitForTimeout(200);
  ok((await page.inputValue("#f-translation")) === "lighthouse", "English only: you stay on Add a word, with what you typed");
  ok(/to practise it/.test(await page.textContent("#word-error")), "and are told what is missing");
  const halves = () => page.evaluate(async () => (await import("/js/store.js")).library.phrases.filter((p) => p.translation === "lighthouse").map((p) => p.text));
  ok((await halves()).length === 0, "nothing half-made is saved behind your back");
  await page.click("#word-save");
  await page.waitForTimeout(200);
  ok((await halves()).join() === "", "Save and add another keeps the English on its own");
  ok((await halves()).length === 1, "once");
  await page.evaluate(async () => {
    const { state } = await import("/js/core.js");
    state.tab = "practise"; state.section = "vocab"; state.addKind = null;
    (await import("/js/practice.js")).startDeck("Nothing in here");
  });
  await page.waitForSelector(".empty");
  await page.click("#back");
  ok(!(await page.$(".empty #back")) && (await page.evaluate(async () => (await import("/js/core.js")).state.deck === null)), "an empty drill has a way back");

  // --- Sound follows you: Listen, then leave before the clip arrives.
  await page.evaluate(async () => {
    const { speech } = await import("/js/speech.js");
    const { player } = await import("/js/core.js");
    window.__played = [];
    window.__land = [];
    window.__model = speech.modelAudio;
    window.__play = player.play;
    speech.modelAudio = ({ text }) => new Promise((done) => window.__land.push(() => done(new Blob([text]))));
    player.play = async function (blob) { this.playToken++; window.__played.push(await blob.text()); };
    const { library } = await import("/js/store.js");
    library.add({ text: "On és el far?", translation: "Where is the lighthouse?", deck: "Quick", language: "ca-ES" });
  });
  const land = () => page.evaluate(async () => { window.__land.splice(0).forEach((f) => f()); await new Promise((r) => setTimeout(r, 80)); return window.__played.splice(0); });
  const listenRow = async () => {
    await go({ section: "quick" });
    await page.evaluate(() => { const b = document.querySelector('[data-fold-card="quick:asked"]'); if (b.getAttribute("aria-expanded") !== "true") b.click(); });
    await page.click("[data-quick-play]");
  };
  await listenRow();
  ok((await land()).join() === "On és el far?", "Listen plays when you stay");
  await listenRow();
  await home();
  ok((await land()).length === 0, "Listen then Home: nothing plays");
  await listenRow();
  await page.evaluate(async () => { // a way out that stops nothing itself
    const { state } = await import("/js/core.js");
    state.section = "grammar";
    (await import("/js/app.js")).render();
  });
  ok((await land()).length === 0, "nor on any other page");
  await listenRow();
  await page.click("[data-quick-play]");
  ok((await land()).length === 1, "a second tap while it loads still plays it, once");
  await page.evaluate(async () => {
    const { speech } = await import("/js/speech.js");
    const { player } = await import("/js/core.js");
    speech.modelAudio = window.__model;
    player.play = window.__play;
  });

  // --- Leaving Real life while a message is read; and a change of language.
  await page.unroute("https://assistant.invalid/**");
  let release;
  const held = new Promise((r) => (release = r));
  await page.route("https://assistant.invalid/**", async (route) => {
    const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    await held;
    return route.fulfill({ status: 200, headers, contentType: "application/json", body: JSON.stringify(READ) });
  });
  await go({ section: "quick" });
  await page.fill("#msg-text", "Fins demà!");
  await page.click("#msg-go");
  await page.waitForTimeout(100);
  await home();
  await language("es-ES");
  release();
  await page.waitForFunction(() => /ready/.test(document.getElementById("toast").textContent));
  const saved = await page.evaluate(async () => {
    const { messages } = await import("/js/store.js");
    const { state } = await import("/js/core.js");
    return { item: messages.items.at(-1), open: state.message };
  });
  ok(saved.item?.text === "Fins demà!" && saved.item.read.translation === READ.translation, "the message is kept");
  ok(saved.item?.language === "ca-ES", "in the language it was asked in");
  ok(saved.open === null, "and does not pull you back to it");
  // Left, and back on Real life before the answer: it joins the list you see.
  await language("ca-ES");
  let release2;
  const held2 = new Promise((r) => (release2 = r));
  await page.unroute("https://assistant.invalid/**");
  await page.route("https://assistant.invalid/**", async (route) => {
    const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    await held2;
    return route.fulfill({ status: 200, headers, contentType: "application/json", body: JSON.stringify(READ) });
  });
  await go({ section: "quick" });
  await page.fill("#msg-text", "Fins dijous!");
  await page.click("#msg-go");
  await page.waitForTimeout(100);
  await home();
  await go({ section: "quick" });
  await page.evaluate(() => (document.getElementById("toast").textContent = ""));
  release2();
  await page.waitForFunction(() => /ready/.test(document.getElementById("toast").textContent));
  ok(/Fins dijous!/.test(await page.textContent("#quick-messages")), "back on the page by then, the list has it");
  await language("ca-ES");
  await go({ section: "quick" });
  await page.fill("#msg-text", "Fins després!");
  await page.click("#msg-go");
  await page.waitForSelector("#msg-forget");
  ok(true, "staying opens it as before");

  // --- Listen & read on the Spanish side offers no Catalan feeds.
  await go({ section: "reader" });
  ok(await page.$("#feed-sapiens"), "the Catalan side has its feeds");
  await language("es-ES");
  await go({ section: "reader" });
  const labels = await page.$$eval(".section-label", (els) => els.map((e) => e.textContent));
  ok(!(await page.$(".reader-feed")), "the Spanish side has none");
  ok(!labels.includes("Listen") && !labels.includes("Stories") && labels.includes("Read") && labels.includes("Books"), `and no empty headings (${labels.join(", ")})`);
  await language("ca-ES");

  // --- EPUBs: fonts scrambled is fine, text locked is not.
  const importing = async (encryption) => {
    await go({ section: "reader" });
    await page.setInputFiles("#epub-pick", { name: "far.epub", mimeType: "application/epub+zip", buffer: epub(encryption) });
    await page.waitForFunction(() => document.getElementById("ibook-forget") || !document.getElementById("epub-error")?.hidden);
    return page.evaluate(() => document.getElementById("epub-error")?.textContent ?? "opened");
  };
  ok(/DRM/.test(await importing(encrypted([[IDPF, "f.otf"], [AES, "a.xhtml"]]))), "a book with its text locked is refused");
  ok(/DRM/.test(await importing("<broken")), "and one whose lock file can't be read");
  ok((await importing(encrypted([[IDPF, "f.otf"], ["http://ns.adobe.com/pdf/enc#RC", "g.ttf"]]))) === "opened", "one with only its fonts locked opens");

  // --- Home counts it; forgetting it takes two taps.
  await home();
  ok(/1 book/.test(await page.$eval('[data-section="reader"]', (e) => e.textContent)), "the home tile counts an imported book");
  await page.evaluate(async () => {
    const { state } = await import("/js/core.js");
    const { books } = await import("/js/store.js");
    state.section = "reader"; state.bookId = books.items[0].id;
    (await import("/js/app.js")).render();
  });
  const books = () => page.evaluate(async () => (await import("/js/store.js")).books.items.length);
  await page.click("#ibook-forget");
  ok((await books()) === 1 && /Tap again/.test(await page.$eval("#ibook-forget", (e) => e.textContent)), "one tap asks");
  await page.click("#ibook-forget");
  await page.waitForTimeout(300);
  ok((await books()) === 0, "the second forgets it");

  // --- Delete in the editor takes two taps too.
  const has = () => page.evaluate(async () => (await import("/js/store.js")).library.phrases.some((p) => p.text === "On és el far?"));
  await page.evaluate(async () => {
    const { library } = await import("/js/store.js");
    (await import("/js/phrase.js")).editPhrase(library.phrases.find((p) => p.text === "On és el far?"));
  });
  await page.click("#f-delete");
  ok((await has()) && /Tap again/.test(await page.$eval("#f-delete", (e) => e.textContent)), "one tap on Delete phrase asks");
  await page.click("#f-delete");
  await page.waitForTimeout(300);
  ok(!(await has()), "the second deletes");

  // --- Chat: two microphones, two jobs.
  await page.unroute("https://assistant.invalid/**");
  const calls = await stubWorker(page, { "/converse": { reply: "Molt bé.", replyTranslation: "Very good." } });
  await page.evaluate(async () => {
    const { chats } = await import("/js/store.js");
    const { state } = await import("/js/core.js");
    const item = chats.add({ scene: { key: "x", title: "Al bar", blurb: "b", brief: "b" } });
    item.turns.push({ role: "partner", text: "Hola, què tal?", translation: "Hi", glossary: [] });
    state.section = "xerrada"; state.chat = item.id;
    (await import("/js/app.js")).render();
    const { transcription, scoring } = await import("/js/speech.js");
    window.__heard = []; window.__scored = 0;
    transcription.transcribe = async () => (window.__heard.push(1), "Hola, bé");
    const real = scoring.score.bind(scoring);
    scoring.score = (...a) => (window.__scored++, real(...a));
  });
  const recording = () => page.waitForFunction(() => document.querySelector(".xat .recording"));
  await page.click("[data-more]");
  await page.click("[data-practise]");
  await page.click("#xat-practice-say");
  await recording();
  await page.waitForTimeout(400);
  await page.click("#xat-record");
  await page.waitForFunction(() => document.querySelector("#xat-record.recording"));
  const swapped = await page.evaluate(() => ({ heard: window.__heard.length, practice: document.getElementById("xat-practice-say").classList.contains("recording") }));
  ok(swapped.heard === 0 && !swapped.practice, "the main mic during Say it back starts your own line, and sends nothing");
  await page.waitForTimeout(400);
  await page.click("#xat-practice-say");
  await page.waitForFunction(() => document.querySelector("#xat-practice-say.recording"));
  const other = await page.evaluate(() => ({ scored: window.__scored, main: document.getElementById("xat-record").classList.contains("recording"), note: document.getElementById("xat-note").textContent }));
  ok(other.scored === 0 && !other.main && /^Tap/.test(other.note), "and the other way round");
  await page.waitForTimeout(400);
  await page.click("#xat-practice-say");
  await page.waitForFunction(() => document.querySelector(".xat-result"));
  ok((await page.evaluate(() => window.__scored)) === 1, "saying it back is scored as before");
  await page.click("#xat-record");
  await page.waitForFunction(() => document.querySelector("#xat-record.recording"));
  await page.waitForTimeout(400);
  await page.click("#xat-record");
  await page.waitForFunction(() => document.querySelectorAll(".chat-msg.assistant").length === 2);
  ok(calls.filter((c) => c.path === "/converse").length === 1, "and your own line is sent as before");

  // --- Build praises in the language of the page.
  const praised = await page.evaluate(async () => {
    const { praise } = await import("/js/core.js");
    const { state } = await import("/js/core.js");
    const out = {};
    for (const code of ["ca-ES", "es-ES", "it-IT"]) out[code] = [praise(code, false), praise(code, true)].join(" ");
    return out;
  });
  ok(/Perfecte/.test(praised["ca-ES"]) && /¡Perfecto/.test(praised["es-ES"]) && /Perfetto/.test(praised["it-IT"]), `praise per language (${JSON.stringify(praised)})`);

  // --- The two Castells cards that are in two decks.
  const castells = await page.evaluate(async () => {
    const { library } = await import("/js/store.js");
    const { SEED_PHRASES } = await import("/js/content.js");
    const TWICE = ["Estrenyeu!", "Aguanteu!"];
    const decks = () => TWICE.map((t) => library.phrases.filter((p) => p.text === t).map((p) => p.deck).sort().join(" + "));
    const boot = (phrases, seeded) => {
      localStorage.setItem("xerra.phrases", JSON.stringify(phrases));
      localStorage.setItem("xerra.seeded", JSON.stringify(seeded));
      library.load();
      return decks();
    };
    const all = library.phrases.slice();
    const oldSeeded = [...new Set(SEED_PHRASES.map((p) => p.text))];
    const out = { fresh: decks(), total: all.length };
    out.old = boot(all.filter((p) => !(TWICE.includes(p.text) && p.deck === "Castells · Ordres")), oldSeeded);
    out.oldTotal = library.phrases.length;
    library.load();
    out.again = library.phrases.length;
    const second = library.phrases.find((p) => p.text === TWICE[0] && p.deck === "Castells · Ordres");
    out.deleted = boot(library.phrases.filter((p) => p !== second), JSON.parse(localStorage.getItem("xerra.seeded")));
    out.gone = boot(all.filter((p) => !TWICE.includes(p.text)), oldSeeded);
    out.both = boot(all, oldSeeded);
    return out;
  });
  const BOTH = "Castells · Ordres + Castells · Segon";
  ok(castells.fresh.every((d) => d === BOTH), "a new phone has both");
  ok(castells.old.every((d) => d === BOTH) && castells.oldTotal === castells.total && castells.again === castells.total, "an old phone gets the missing ones, once");
  ok(castells.deleted[0] === "Castells · Segon", "one you delete stays deleted");
  ok(castells.gone.every((d) => d === ""), "and so do both");
  ok(castells.both.every((d) => d === BOTH), "a phone with both gets no third");

  await done(browser, errors);
})().catch((error) => {
  console.log(`  FAIL ${error.stack}`);
  console.log("small-fixes: crashed");
  process.exit(1);
});
