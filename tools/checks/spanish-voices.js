// The five Spanish ElevenLabs voices (v154): Monserrat, Alfonso, Borja,
// Amparo and Immaculada, after Elvira and Álvaro in Settings when the
// language is Spanish, none of them among the Catalan voices, and choosing
// one sends its key to /speak in Spanish with no `account` (this app pays
// with the main key; only Mum's and Dad's apps send `account: "family"`).
const { open, stubWorker, tally } = require("./lib.js");
const { ok, done } = tally("spanish-voices");

const SPANISH = [
  ["say:monserrat", /^Monserrat · Female · ElevenLabs$/],
  ["say:alfonso", /^Alfonso · Male · ElevenLabs$/],
  ["say:borja", /^Borja · Male · ElevenLabs$/],
  ["say:amparo", /^Amparo · Female · ElevenLabs$/],
  ["say:immaculada", /^Immaculada · Female · ElevenLabs$/],
];

(async () => {
  const { browser, page, errors } = await open({ settings: { azureKey: "k", language: "es-ES" } });
  const calls = await stubWorker(page, {
    "/speak": { audio: { data: Buffer.from(new Uint8Array(64)).toString("base64"), mimeType: "audio/mpeg" }, model: "eleven_v3" },
  });
  await page.waitForSelector(".tile");
  await page.click("#open-settings");
  await page.waitForSelector("#s-voice");
  const options = await page.$$eval("#s-voice option", (os) => os.map((o) => ({ value: o.value, text: o.textContent.trim() })));
  for (const [id, label] of SPANISH) {
    const o = options.find((x) => x.value === id);
    ok(o && label.test(o.text), `${id} offered as "${o?.text}"`);
  }
  ok(options[0]?.value === "es-ES-ElviraNeural" && options[1]?.value === "es-ES-AlvaroNeural",
    `Elvira and Álvaro still head the list (${options.slice(0, 2).map((o) => o.value)})`);
  ok(!options.some((o) => o.value === "say:joan"), "no Catalan voice is offered for Spanish");

  await page.selectOption("#s-voice", "say:amparo");
  await page.click("#s-voice-test");
  await page.waitForTimeout(800);
  const speak = calls.filter((c) => c.path === "/speak").at(-1)?.body;
  ok(speak?.voice === "amparo" && speak?.language === "es-ES" && !("account" in speak),
    `Hear it asks for amparo in Spanish on the main key (${JSON.stringify(speak)})`);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/spanish-voices.png` });
  await browser.close();

  // And the Catalan list has none of them.
  const ca = await open({ settings: { azureKey: "k", language: "ca-ES" } });
  await ca.page.waitForSelector(".tile");
  await ca.page.click("#open-settings");
  await ca.page.waitForSelector("#s-voice");
  const caOptions = await ca.page.$$eval("#s-voice option", (os) => os.map((o) => o.value));
  ok(!SPANISH.some(([id]) => caOptions.includes(id)), "none of them is offered for Catalan");
  await done(ca.browser, [...errors, ...ca.errors]);
})().catch((e) => { console.error(e); process.exit(1); });
