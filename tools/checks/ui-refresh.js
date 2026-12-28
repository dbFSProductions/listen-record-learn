// Warm Mediterranean & Tactile UI refresh (v186): vendored font pairing,
// elevated light/dark surfaces, no horizontal overflow across core screens,
// START callout clearance on the Practice path, and nested deck hierarchy.
const { open, stubWorker, tally } = require("./lib.js");
const { ok, done } = tally("ui-refresh");

(async () => {
  const { browser, page, errors } = await open();
  await stubWorker(page);
  const home = async () => { await page.goto(page.url().split("#")[0]); await page.waitForSelector(".tile"); };
  const noOverflow = async (label) => {
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    ok(sw <= 390, `${label} does not scroll sideways (${sw}px)`);
  };

  await page.waitForSelector(".tile");
  const loadedFonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...new Set([...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family.replace(/["']/g, "")))];
  });
  ok(loadedFonts.includes("Plus Jakarta Sans"), `Plus Jakarta Sans loaded (${loadedFonts.join(", ")})`);
  ok(loadedFonts.includes("Fraunces"), `Fraunces loaded (${loadedFonts.join(", ")})`);

  // Distinct warm light & dark surfaces.
  const surfacePair = async (scheme) => {
    await page.emulateMedia({ colorScheme: scheme });
    return page.evaluate(() => {
      const s = getComputedStyle(document.documentElement);
      return { bg: s.getPropertyValue("--bg").trim(), surface: s.getPropertyValue("--surface").trim() };
    });
  };
  const light = await surfacePair("light");
  ok(light.bg && light.surface && light.bg !== light.surface, `light bg != surface (${light.bg} / ${light.surface})`);
  const dark = await surfacePair("dark");
  ok(dark.bg && dark.surface && dark.bg !== dark.surface, `dark bg != surface (${dark.bg} / ${dark.surface})`);
  await page.emulateMedia({ colorScheme: "light" });

  await noOverflow("home");

  // Practice path: START callout must clear the unit banner cleanly.
  await page.click('[data-section="decks"]');
  await page.waitForSelector(".unit-banner");
  await noOverflow("practice path");
  const gap = await page.evaluate(() => {
    const callout = document.querySelector(".node-callout");
    const banner = callout?.closest(".unit")?.querySelector(".unit-banner");
    if (!callout || !banner) return null;
    return callout.getBoundingClientRect().top - banner.getBoundingClientRect().bottom;
  });
  ok(gap !== null && gap >= -1, `START callout clears unit banner (${gap?.toFixed(1)}px)`);

  // Drill card.
  await page.click("[data-lesson]");
  await page.waitForSelector(".drill-text");
  await noOverflow("drill");

  // Grammar: nested child decks step down from parent family banner fill.
  await home();
  await page.click('[data-section="grammar"]');
  await page.waitForSelector(".row.filled.nested");
  await noOverflow("grammar");
  const nestedCheck = await page.evaluate(() => {
    const parent = document.querySelector(".family-row.filled");
    const child = document.querySelector(".row.filled.nested");
    if (!parent || !child) return null;
    const pb = getComputedStyle(parent);
    const cb = getComputedStyle(child);
    return { parentBg: pb.backgroundImage, childBg: cb.backgroundImage, childColor: cb.color, parentColor: pb.color };
  });
  ok(
    nestedCheck && nestedCheck.parentBg !== nestedCheck.childBg && nestedCheck.childColor !== nestedCheck.parentColor,
    "nested child deck steps down visually from parent family banner"
  );

  // Match, Build, Real life, Settings.
  await home();
  await page.click("[data-open-match]");
  await page.waitForSelector(".match-grid");
  await noOverflow("match");

  await home();
  await page.click("[data-open-sentences]");
  await page.waitForSelector(".build-card");
  await noOverflow("build");

  await home();
  await page.click('[data-section="quick"]');
  await page.waitForSelector(".page-head");
  await noOverflow("real life");

  await home();
  await page.click("#open-settings");
  await page.waitForSelector("#s-voice");
  await noOverflow("settings");

  // Festive seasonal overlay (default active in Dec 15 – Jan 11 window,
  // query overrides for Three Kings preview and off-season expiry check).
  const baseUrl = page.url().split("#")[0].split("?")[0];
  await page.goto(baseUrl);
  await page.waitForSelector(".tile");
  const festiveState = await page.evaluate(() => ({
    active: document.documentElement.classList.contains("festive"),
    ribbon: Boolean(document.querySelector(".festive-ribbon")),
    wordmark: document.querySelector(".wordmark")?.textContent?.trim(),
  }));
  ok(festiveState.wordmark === "fin·o·lingo", `wordmark intact (${festiveState.wordmark})`);
  ok(festiveState.active && festiveState.ribbon, "festive overlay active with ribbon during Dec 15 – Jan 11");
  await noOverflow("festive home");

  await page.goto(`${baseUrl}?festive=kings`);
  await page.waitForSelector(".festive-ribbon");
  const kingsTitle = await page.$eval(".festive-title", (el) => el.textContent.trim());
  ok(kingsTitle === "Bons Reis!", `kings override shows Bons Reis! (${kingsTitle})`);
  await noOverflow("festive kings home");

  await page.goto(`${baseUrl}?festive=0`);
  await page.waitForSelector(".tile");
  const offState = await page.evaluate(() => ({
    active: document.documentElement.classList.contains("festive"),
    ribbon: Boolean(document.querySelector(".festive-ribbon")),
  }));
  ok(!offState.active && !offState.ribbon, "festive=0 reverts cleanly to Warm Mediterranean base");

  await done(browser, errors);
})().catch((error) => { console.log("ui-refresh: crashed —", error.message.split("\n").slice(0, 3).join(" ")); process.exit(1); });
