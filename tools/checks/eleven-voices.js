// The ElevenLabs Catalan voices (v151): Joan, Martina, Núria, Ona and Roger
// join Guillermo. They are in Settings' drill-voice select with their gender
// and source, Ona is `say:ona-eleven` (not the retired Matxa `say:ona`, whose
// cached clips would otherwise play as her), and choosing one sends that key
// to the Worker's /speak. Set SHOTS to keep a screenshot.
const { open, stubWorker, tally } = require("./lib.js");
const { ok, done } = tally("eleven-voices");

(async () => {
  const { browser, page, errors } = await open({ settings: { azureKey: "k", language: "ca-ES" } });
  const calls = await stubWorker(page, {
    "/speak": { audio: { data: Buffer.from(new Uint8Array(64)).toString("base64"), mimeType: "audio/mpeg" }, model: "eleven_v3" },
  });
  await page.waitForSelector(".tile");
  await page.click("#open-settings");
  await page.waitForSelector("#s-voice");
  const options = await page.$$eval("#s-voice option", (os) => os.map((o) => ({ value: o.value, text: o.textContent.trim() })));
  const want = [
    ["say:joan", /^Joan · Male · ElevenLabs$/],
    ["say:martina", /^Martina · Female · ElevenLabs$/],
    ["say:nuria", /^Núria · Female · ElevenLabs$/],
    ["say:ona-eleven", /^Ona · Female · ElevenLabs$/],
    ["say:roger", /^Roger · Male · ElevenLabs$/],
    ["say:guillermo", /^Guillermo · Male · ElevenLabs$/],
  ];
  for (const [id, label] of want) {
    const o = options.find((x) => x.value === id);
    ok(o && label.test(o.text), `${id} offered as "${o?.text}"`);
  }
  ok(!options.some((o) => o.value === "say:ona"), "the retired Matxa say:ona is not offered");
  ok(options.findIndex((o) => o.value === "say:joan") < options.findIndex((o) => o.value === "say:guillermo"),
    "the Catalan voices come before Guillermo");
  ok(options[0].value.startsWith("ca-ES-"), `Azure still heads the list (${options[0].value})`);

  await page.selectOption("#s-voice", "say:ona-eleven");
  await page.click("#s-voice-test");
  await page.waitForFunction(() => document.getElementById("s-voice-result")?.textContent.trim() || true);
  await page.waitForTimeout(800);
  const speak = calls.filter((c) => c.path === "/speak");
  ok(speak.length && speak.at(-1).body.voice === "ona-eleven" && speak.at(-1).body.language === "ca-ES",
    `Hear it asks the Worker for ona-eleven in Catalan (${JSON.stringify(speak.at(-1)?.body?.voice)})`);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("xerra.settings")).azureVoice);
  ok(saved === "say:ona-eleven", `the choice is kept (${saved})`);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/eleven-voices.png` });

  await done(browser, errors);
})().catch((e) => { console.error(e); process.exit(1); });
