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

  // Festive seasonal overlay: pin browser clock so checks never fail after Jan 11.
  const baseUrl = page.url().split("#")[0].split("?")[0];
  await page.clock.install({ time: new Date("2026-12-28T12:00:00") });
  await page.goto(baseUrl);
  await page.waitForSelector(".tile");
  const festiveState = await page.evaluate(() => ({
    active: document.documentElement.classList.contains("festive"),
    ribbon: Boolean(document.querySelector(".festive-ribbon")),
    title: document.querySelector(".festive-title")?.textContent?.trim(),
    wordmark: document.querySelector(".wordmark")?.textContent?.trim(),
  }));
  ok(festiveState.wordmark === "fin·o·lingo", `wordmark intact (${festiveState.wordmark})`);
  ok(festiveState.active && festiveState.ribbon && festiveState.title === "Bones Festes!", `festive active on Dec 28 (${festiveState.title})`);
  await noOverflow("festive home");

  // Confirm festive :active press-lip rules override the 4px resting lip down to 1px.
  const pressRules = await page.evaluate(() => {
    const cssText = [...document.styleSheets]
      .flatMap((s) => { try { return [...s.cssRules]; } catch { return []; } })
      .map((r) => r.cssText || "");
    const hasOnePxLip = (sel) =>
      cssText.some((t) => t.startsWith(sel) && /\b0(?:px)?\s+1px\s+0(?:px)?\b/.test(t));
    return {
      tileActive: hasOnePxLip("html.festive .tile:active"),
      dueActive: hasOnePxLip("html.festive .due-strip:not(.done):active"),
    };
  });
  ok(pressRules.tileActive && pressRules.dueActive, `festive :active press lip shrinks to 1px (${JSON.stringify(pressRules)})`);

  // Dec 14 -> Dec 15 midnight and Jan 11 -> Jan 12 midnight with the app left open.
  await page.clock.setFixedTime(new Date("2027-01-11T23:55:00"));
  await page.goto(baseUrl);
  await page.waitForSelector(".festive-ribbon");
  const jan11 = await page.evaluate(() => ({
    active: document.documentElement.classList.contains("festive"),
    title: document.querySelector(".festive-title")?.textContent?.trim(),
  }));
  ok(jan11.active && jan11.title === "Bon Any Nou!", `festive active on Jan 11 (${jan11.title})`);

  // Leave the app open past midnight to Jan 12, then navigate home without reloading.
  await page.click("#open-settings");
  await page.waitForSelector("#s-voice");
  await page.clock.setFixedTime(new Date("2027-01-12T00:05:00"));
  await page.click("[data-go-home]");
  await page.waitForSelector(".tile");
  const jan12SameSession = await page.evaluate(() => ({
    active: document.documentElement.classList.contains("festive"),
    ribbon: Boolean(document.querySelector(".festive-ribbon")),
  }));
  ok(!jan12SameSession.active && !jan12SameSession.ribbon, "app left open past midnight Jan 11 -> Jan 12 drops both theme and ribbon");

  // Fresh load on Jan 12 stays cleanly on Warm Mediterranean base.
  await page.goto(baseUrl);
  await page.waitForSelector(".tile");
  const jan12Fresh = await page.evaluate(() => ({
    active: document.documentElement.classList.contains("festive"),
    ribbon: Boolean(document.querySelector(".festive-ribbon")),
  }));
  ok(!jan12Fresh.active && !jan12Fresh.ribbon, "fresh load on Jan 12 reverts cleanly to Warm Mediterranean base");

  // Query overrides still work in either direction.
  await page.clock.setFixedTime(new Date("2026-12-28T12:00:00"));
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

  // Dark mode readability for story quiz, quiet-mode misses, and red ink tokens.
  await page.emulateMedia({ colorScheme: "dark" });
  const ink = await page.evaluate(() => {
    const s = getComputedStyle(document.documentElement);
    const parse = (hex) => {
      const m = hex.trim().match(/^#([0-9a-f]{6})$/i);
      if (!m) return null;
      return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
    };
    const lum = (rgb) => {
      const c = rgb.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    const ratio = (a, b) => {
      const la = lum(a), lb = lum(b);
      return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    };
    const surface = parse(s.getPropertyValue("--surface"));
    const practiseInk = parse(s.getPropertyValue("--practise-ink"));
    const redInk = parse(s.getPropertyValue("--red-ink"));
    return {
      practiseRatio: surface && practiseInk ? ratio(practiseInk, surface) : 0,
      redRatio: surface && redInk ? ratio(redInk, surface) : 0,
      redInk: s.getPropertyValue("--red-ink").trim(),
    };
  });
  ok(ink.practiseRatio >= 4.5, `dark --practise-ink contrast >= 4.5 (${ink.practiseRatio.toFixed(2)}:1)`);
  ok(ink.redRatio >= 4.5, `dark --red-ink contrast >= 4.5 (${ink.redRatio.toFixed(2)}:1, ${ink.redInk})`);

  // Chat mic recording rules: orange lip at rest (no leftover green-dark), stop square + halo while recording.
  const cssCheck = await page.evaluate(() => {
    const rules = [...document.styleSheets]
      .flatMap((s) => { try { return [...s.cssRules]; } catch { return []; } })
      .map((r) => r.cssText || "");
    return {
      practiceOrange: rules.some((t) => t.startsWith(".xat-practice-record {") && t.includes("var(--orange-dark)") && !t.includes("var(--green-dark)")),
      stopSquare: rules.some((t) => t.includes(".xat-record.recording::after") && t.includes(".xat-practice-record.recording::after")),
      haloRing: rules.some((t) => t.includes(".xat-record.recording::before") && t.includes(".xat-practice-record.recording::before")),
      storyRight: rules.some((t) => t.startsWith(".story-opt.is-right") && t.includes("var(--practise-ink)")),
      storyWrong: rules.some((t) => t.startsWith(".story-opt.is-wrong") && t.includes("var(--red-ink)")),
      danger: [".btn-danger {", ".link.btn-danger {"].every((sel) => rules.some((t) => t.startsWith(sel) && t.includes("var(--red-ink)"))),
      typedMiss: rules.some((t) => t.startsWith(".typed-word.miss") && t.includes("var(--red-ink)")),
    };
  });
  ok(cssCheck.storyRight && cssCheck.storyWrong && cssCheck.typedMiss, `story & quiet rules use readable inks (${JSON.stringify(cssCheck)})`);
  ok(cssCheck.danger, "Delete and Forget lettering uses --red-ink");
  ok(cssCheck.practiceOrange && cssCheck.stopSquare && cssCheck.haloRing, `chat mic orange lip, stop square and halo (${JSON.stringify(cssCheck)})`);

  await done(browser, errors);
})().catch((error) => { console.log("ui-refresh: crashed —", error.message.split("\n").slice(0, 3).join(" ")); process.exit(1); });
