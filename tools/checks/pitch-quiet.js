// The blue intonation line on a quiet take (v152). A recording is made with
// autoGainControl off, and the pitch tracker used to skip every frame under a
// fixed level, so a quiet take drew no blue line at all. Here the fake
// microphone says a synthetic statement (F0 gliding 110 → 150 → 95 Hz) at a
// speech RMS of 0.01, a take that needs ~16× to reach TARGET_RMS, and Compare
// must draw the "You" colour on the pitch canvas. Also, in the page: the
// tracker reads that phrase the same at every level and finds nothing in
// noise. Set SHOTS to keep a screenshot.
const fs = require("fs"), os = require("os"), path = require("path");
const { open, stubWorker, fakeAzure, tally } = require("./lib.js");
const { ok, done } = tally("pitch-quiet");

/* The same synthetic phrase the page builds below, as a 48 kHz WAV for the
   fake microphone: five syllables of a glottal pulse train through two
   formants, noise bursts for the consonants, scaled to `level` over the
   syllables. Padded with a second of near-silence each side. */
function phrase(sr, level, seed = 1) {
  let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const n = Math.floor(sr * 2), out = new Float32Array(n);
  const syl = [[0.15, 0.35], [0.42, 0.62], [0.7, 0.95], [1.05, 1.3], [1.38, 1.7]];
  const res = (f, bw) => { const r = Math.exp(-Math.PI * bw / sr); return { a1: 2 * r * Math.cos(2 * Math.PI * f / sr), a2: -r * r, y1: 0, y2: 0 }; };
  const formants = [res(700, 120), res(1200, 150)];
  let phase = 0, sum = 0, count = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, f0 = t < 0.8 ? 110 + 50 * t : 150 - 55 * (t - 0.8);
    phase += f0 / sr; let v = 0;
    if (phase >= 1) { phase -= 1; v = 1; }
    const on = syl.find(([a, b]) => t >= a && t < b);
    v *= on ? Math.sin(Math.PI * (t - on[0]) / (on[1] - on[0])) ** 0.6 : 0;
    for (const f of formants) { const y = v + f.a1 * f.y1 + f.a2 * f.y2; f.y2 = f.y1; f.y1 = y; v = y; }
    out[i] = v + (syl.some(([a]) => t >= a - 0.06 && t < a) ? rnd() * 0.3 : 0) + rnd() * 0.002;
    if (on) { sum += out[i] ** 2; count++; }
  }
  const k = level / Math.sqrt(sum / count);
  return out.map((v) => v * k);
}

function wavFile(samples, sr) {
  const pad = new Float32Array(sr), all = [...pad, ...samples, ...pad];
  const b = Buffer.alloc(44 + all.length * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + all.length * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(all.length * 2, 40);
  all.forEach((v, i) => b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v * 32767))), 44 + i * 2));
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "xerra-check-")), "quiet-phrase.wav");
  fs.writeFileSync(file, b);
  return file;
}

(async () => {
  const wav = wavFile(phrase(48000, 0.01), 48000);
  const { browser, page, errors } = await open({
    settings: { azureKey: "k", mixVoices: false },
    init: fakeAzure,
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", `--use-file-for-fake-audio-capture=${wav}`],
  });
  await stubWorker(page);

  // The tracker itself, in the page, on the phrase at three levels and on noise.
  const read = await page.evaluate(async (src) => {
    const { pitchContour } = await import("/js/audio.js");
    const phrase = eval(`(${src})`);
    const voiced = (c) => c.filter((v) => v != null);
    const levels = {};
    for (const level of [0.16, 0.02, 0.008]) {
      const v = voiced(pitchContour(phrase(48000, level), 48000)).sort((a, b) => a - b);
      levels[level] = { n: v.length, median: v[v.length >> 1] };
    }
    let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1;
    const noise = voiced(pitchContour(Float32Array.from({ length: 96000 }, () => rnd() * 0.01), 48000)).length;
    return { levels, noise };
  }, phrase.toString());
  const loud = read.levels["0.16"], mid = read.levels["0.02"], faint = read.levels["0.008"];
  ok(loud.n > 100 && Math.abs(loud.median - 128) < 8, `a loud take reads (${loud.n} frames, ${Math.round(loud.median)} Hz)`);
  ok(faint.n >= loud.n * 0.8, `a take 20× quieter reads nearly as much (${faint.n} against ${loud.n})`);
  ok(mid.n >= loud.n * 0.8 && Math.abs(faint.median - loud.median) < 4, `and at the same pitch (${Math.round(faint.median)} Hz)`);
  ok(read.noise === 0, `noise alone has no pitch (${read.noise} frames)`);

  // Through the drill: a quiet take, then the blue line in Compare.
  await page.click('[data-section="phrases"]');
  await page.click('[data-deck-fold="Salutacions"]');
  await page.click("[data-drill] >> nth=0");
  await page.waitForSelector(".drill-text");
  await page.waitForTimeout(1200);
  await page.click("#record");
  await page.waitForSelector("#record.recording");
  await page.waitForTimeout(2600);
  await page.click("#record");
  await page.waitForSelector("#comparison .dial-value, .say-panel .dial-value");
  await page.click("#compare-details summary");
  await page.waitForTimeout(300);
  const pixels = await page.evaluate(() => {
    const canvas = document.getElementById("pitch");
    const probe = document.createElement("canvas").getContext("2d");
    const rgb = (name) => {
      probe.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      probe.fillRect(0, 0, 1, 1);
      return [...probe.getImageData(0, 0, 1, 1).data].slice(0, 3);
    };
    const you = rgb("--you");
    const data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    const near = (i, c) => Math.abs(data[i] - c[0]) + Math.abs(data[i + 1] - c[1]) + Math.abs(data[i + 2] - c[2]) < 40 && data[i + 3] > 200;
    let y = 0;
    for (let i = 0; i < data.length; i += 4) { if (near(i, you)) y++; }
    return { you: y };
  });
  ok(pixels.you > 200, `the blue "You" line is drawn on a quiet take (${pixels.you} px)`);
  // No green line to look for: the fake Azure's model clip has no pitch in it.
  ok(!/Not enough voiced sound/.test(await page.textContent("#compare-details")), "no 'not enough voiced sound'");
  if (process.env.SHOTS) {
    await page.$eval("#pitch", (c) => c.scrollIntoView({ block: "center" }));
    await page.screenshot({ path: `${process.env.SHOTS}/pitch-quiet.png` });
  }
  await done(browser, errors);
})().catch((e) => { console.error(e); process.exit(1); });
