// The drill's dock (v148; one slim row since v149): Listen, Record and Next pinned to the foot of the
// screen, and the score above them after a go, on a card taller than the
// phone. Not in road or quiet mode. Set SHOTS to keep screenshots.
const { open, stubWorker, fakeAzure, tally } = require("./lib.js");
const { ok, done } = tally("drill-dock");

(async () => {
  const { browser, page, errors } = await open({
    settings: { azureKey: "k", mixVoices: false },
    init: fakeAzure,
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
  });
  await stubWorker(page);
  // An iPhone's home-screen app, less the status bar: shorter than lib's default.
  await page.setViewportSize({ width: 390, height: 700 });
  const shot = async (name) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }); };
  const inView = (sel) => page.$eval(sel, (el) => {
    const r = el.getBoundingClientRect();
    return r.height > 0 && r.top >= 0 && r.bottom <= window.innerHeight;
  }).catch(() => false);
  await page.waitForSelector(".tile");

  // Make the card as tall as the reported one: a long Listen-for note.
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

  for (const sel of ["#dock-score", "#listen", "#record", "#next"]) ok(await inView(sel), `before a go: ${sel} is on screen`);
  ok((await page.textContent("#dock-score .dial-value")).trim() === "", "before a go the score circle is there, empty");
  const boxes = () => page.evaluate(() => ["#dock-score", "#listen", "#record", "#next"].map((sel) => {
    const r = document.querySelector(sel).getBoundingClientRect();
    return [Math.round(r.left), Math.round(r.width)];
  }));
  const same = (a, b) => a.every(([l, w], i) => Math.abs(l - b[i][0]) <= 1 && Math.abs(w - b[i][1]) <= 1);
  const before = await boxes();
  await shot("drill-dock-before");
  await page.emulateMedia({ colorScheme: "dark" });
  await shot("drill-dock-before-dark");
  await page.emulateMedia({ colorScheme: "light" });
  ok(await page.$(".drill-secondary #slow") && (await page.$(".drill-secondary #history")), "Slow and History stay in the page");
  ok(!(await page.$(".record-wrap")), "no second record button in the page");

  ok(await page.$eval("#record-label", (el) => el.textContent === "" && getComputedStyle(el).display === "none"),
    "no hint under Record at rest");
  await page.click("#record");
  await page.waitForSelector("#record.recording");
  await page.waitForTimeout(700);
  ok(/Recording…/.test(await page.textContent("#record-label")) && (await inView("#record-label")), "recording shows its timer above the row");
  await page.click("#record");
  await page.waitForSelector("button#dock-score");
  ok(await page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight * 1.5), "the page is much taller than the screen");
  for (const sel of ["#dock-score", "#listen", "#record", "#next"]) ok(await inView(sel), `after a go: ${sel} is on screen`);
  ok((await page.textContent("#dock-score .dial-value")).trim() === "95", "the dock shows the score");
  ok(same(before, await boxes()), "nothing in the row moves when the score arrives");
  const dockH = await page.$eval(".drill-dock", (el) => el.getBoundingClientRect().height);
  ok(dockH < 700 * 0.15, `the dock is one slim row (${Math.round(dockH)}px)`);
  ok(await page.evaluate(() => (document.body.innerText.match(/Every word landed/g) || []).length === 1), "the verdict is printed once");
  ok(await page.evaluate(() => [...document.querySelectorAll(".drill-dock .btn-primary")].map((b) => b.id).join() === "next"),
    "after a go Next is the one filled button");
  await shot("drill-dock-after");
  await page.emulateMedia({ colorScheme: "dark" });
  await shot("drill-dock-after-dark");
  await page.emulateMedia({ colorScheme: "light" });

  // Scrolled to the very bottom, the last of the page clears the dock.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  ok(await page.evaluate(() => {
    const dock = document.querySelector(".drill-dock").getBoundingClientRect();
    const kids = [...document.querySelector("#view").children].filter((el) => !el.classList.contains("drill-dock") && el.getBoundingClientRect().height > 0);
    return kids.at(-1).getBoundingClientRect().bottom <= dock.top + 1;
  }), "scrolled down, nothing is left under the dock");
  for (const sel of ["#listen", "#record", "#next"]) ok(await inView(sel), `scrolled down: ${sel} still on screen`);

  // Tapping the score goes to its details.
  await page.click("#dock-score");
  await page.waitForTimeout(600);
  ok(await page.$eval("#comparison", (el) => el.getBoundingClientRect().top < window.innerHeight), "the score takes you to the details");

  // Next moves on, and the dock comes with the next card.
  await page.click("#next");
  await page.waitForFunction(() => /2\/15/.test(document.querySelector(".progress-pill")?.textContent ?? ""));
  await page.waitForSelector(".drill-dock #record");
  ok((await page.$("#dock-score.empty")) && (await page.textContent("#dock-score .dial-value")).trim() === "",
    "a new card starts with the circle empty again");
  ok(same(before, await boxes()), "and the row is where it was");

  // A go that cannot be scored (the scorer fails) keeps the empty circle in place.
  await page.waitForTimeout(1200);
  await page.evaluate(async () => {
    const { scoring } = await import("/js/speech.js");
    scoring.score = async () => { scoring.lastError = "Scoring failed in the check."; return null; };
  });
  await page.click("#record");
  await page.waitForSelector("#record.recording");
  await page.waitForTimeout(700);
  await page.click("#record");
  await page.waitForSelector("#comparison .notice.bad");
  ok(await page.$("#dock-score.empty"), "an unscored go keeps the empty circle");
  ok(same(before, await boxes()), "and nothing moves");

  await page.click("#road-toggle");
  ok(!(await page.$(".drill-dock")) && (await page.$(".record-wrap #record")), "road mode keeps its own layout");
  await page.click("#road-toggle");
  await page.click("#quiet-toggle");
  ok(!(await page.$(".drill-dock")), "quiet mode has no dock");

  await done(browser, errors);
})().catch((error) => { console.log("drill-dock: crashed —", error.message.split("\n").slice(0, 3).join(" ")); process.exit(1); });
