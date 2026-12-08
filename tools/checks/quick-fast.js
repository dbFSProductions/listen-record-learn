// Real life, faster (v156): the phrase comes from /quick-phrase and is on the
// screen at once; the notes come from /quick-notes afterwards and paint into
// the same card; the Listen audio is made as soon as the phrase lands, and a
// tap meanwhile waits for that one request rather than making another. A
// Worker without /quick-phrase (404) is asked the old way. Set SHOTS to keep
// screenshots.
const { open, stubWorker, fakeAzure, WORKER, tally } = require("./lib.js");
const { ok, done } = tally("quick-fast");

/* Azure synthesis that waits for window.__synthGo, and counts its calls. */
function synth() {
  const sdk = window.SpeechSDK;
  window.__synths = 0;
  sdk.SpeechSynthesizer = function () {
    this.close = () => {};
    this.speakTextAsync = (t, good) => {
      window.__synths++;
      const n = 4800, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
      const str = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
      str(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); str(8, "WAVEfmt "); v.setUint32(16, 16, true);
      v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 24000, true); v.setUint32(28, 48000, true);
      v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, "data"); v.setUint32(40, n * 2, true);
      const answer = () => window.__synthGo ? good({ reason: sdk.ResultReason.SynthesizingAudioCompleted, audioData: buf }) : setTimeout(answer, 30);
      answer();
    };
  };
}

const PHRASE = { text: "Té el meu medicament?", translation: "Do you have my medicine?" };
const NOTES = { situation: "At the pharmacy counter.", usageNote: "Polite and neutral.", focusNote: "medicament: the stress is on the last syllable." };

(async () => {
  const shot = async (page, name) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }); };
  const { browser, page, errors } = await open({ settings: { azureKey: "k", mixVoices: false }, init: `(${fakeAzure})(); (${synth})();` });
  const calls = await stubWorker(page, { "/quick-phrase": PHRASE });
  // The notes are held back until the check lets them go.
  let releaseNotes;
  const notesGate = new Promise((r) => (releaseNotes = r));
  await page.route(WORKER + "/quick-notes", async (route) => {
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" } });
    calls.push({ path: "/quick-notes", body: JSON.parse(route.request().postData() || "null") });
    await notesGate;
    route.fulfill({ status: 200, headers: { "access-control-allow-origin": "*" }, contentType: "application/json", body: JSON.stringify(NOTES) });
  });

  await page.waitForSelector(".tile");
  await page.click('[data-section="quick"]');
  await page.fill("#quick-ask", "how do I ask if they have my medicine");
  await page.fill("#quick-where", "the pharmacy");
  await page.click("#quick-go");
  await page.waitForSelector(".quick-phrase");

  const ask = calls.find((c) => c.path === "/quick-phrase")?.body;
  ok(ask?.ask === "how do I ask if they have my medicine" && ask?.situation === "the pharmacy", "the line and the place go to /quick-phrase");
  ok(!calls.some((c) => c.path === "/complete-card"), "the old one-call path is not used");
  ok((await page.textContent(".quick-phrase")).trim() === PHRASE.text, "the phrase is on screen");
  ok(!(await page.$(".quick-card .focus-note")), "before its notes");
  ok(await page.isVisible(".quick-notes-wait"), "with Writing the notes… showing");
  ok(await page.isEnabled("#quick-go"), "and the button is free again");
  ok(await page.$(".quick-listen .quick-warming"), "Listen shows it is still being made");
  await shot(page, "quick-fast-phrase");

  // A tap on Listen now waits for the audio already on its way.
  await page.click(".quick-listen");
  await page.waitForTimeout(150);
  await page.evaluate(() => (window.__synthGo = true));
  await page.waitForFunction(() => !document.querySelector(".quick-listen .quick-warming"));
  await page.waitForTimeout(200);
  ok((await page.evaluate(() => window.__synths)) === 1, `Listen tapped while warming makes no second clip (${await page.evaluate(() => window.__synths)})`);

  const notes = calls.find((c) => c.path === "/quick-notes")?.body;
  ok(notes?.text === PHRASE.text && notes?.where === "the pharmacy" && notes?.ask, "the notes are asked for that phrase, with the place");
  releaseNotes();
  await page.waitForSelector(".quick-card .focus-note");
  ok((await page.textContent(".quick-card .focus-note")).includes("last syllable"), "the pronunciation note paints into the card");
  ok(!(await page.$(".quick-notes-wait")), "and Writing the notes… goes");
  ok((await page.textContent(".quick-phrase")).trim() === PHRASE.text, "the phrase is unchanged");
  const kept = await page.evaluate((t) => JSON.parse(localStorage.getItem("xerra.phrases")).find((p) => p.text === t), PHRASE.text);
  ok(kept?.focusNote === NOTES.focusNote && kept?.usageNote === NOTES.usageNote && kept?.situation === NOTES.situation, "the kept card has its notes");
  await shot(page, "quick-fast-notes");

  // A Worker from before: /quick-phrase is a 404, so the old call is made.
  await page.route(WORKER + "/quick-phrase", (route) => route.request().method() === "OPTIONS"
    ? route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" } })
    : route.fulfill({ status: 404, headers: { "access-control-allow-origin": "*" }, contentType: "application/json", body: '{"error":"Not found."}' }));
  await page.route(WORKER + "/complete-card", (route) => route.request().method() === "OPTIONS"
    ? route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" } })
    : route.fulfill({ status: 200, headers: { "access-control-allow-origin": "*" }, contentType: "application/json",
        body: JSON.stringify({ text: "Un cafè, si us plau.", translation: "A coffee, please.", situation: "", usageNote: "", focusNote: "cafè: stress on the end.", reviewNote: "" }) }));
  await page.fill("#quick-ask", "a coffee please");
  await page.click("#quick-go");
  await page.waitForFunction(() => document.querySelector(".quick-phrase")?.textContent.includes("cafè"));
  ok(await page.$(".quick-card .focus-note"), "an old Worker: one call, the whole card");
  ok(!(await page.$(".quick-notes-wait")), "and no notes left waiting");

  // Any other failure is reported, not retried the old way.
  const before = calls.length;
  await page.unroute(WORKER + "/quick-phrase");
  await page.route(WORKER + "/quick-phrase", (route) => route.request().method() === "OPTIONS"
    ? route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" } })
    : route.fulfill({ status: 502, headers: { "access-control-allow-origin": "*" }, contentType: "application/json", body: '{"error":"Gemini is busy."}' }));
  await page.fill("#quick-ask", "the bill please");
  await page.click("#quick-go");
  await page.waitForSelector("#quick-error:not([hidden])");
  ok(/Gemini is busy/.test(await page.textContent("#quick-error")), "a real failure is shown");

  await done(browser, errors);
})();
