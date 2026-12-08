// The alphabet (v155): one Paraules deck of letter names behind Vocab, and
// ten of its cards queued to open Review on a phone that already had seed
// content. Set SHOTS to keep a screenshot of the Vocab page and the drill.
const { open, stubWorker, tally } = require("./lib.js");
const { ok, done } = tally("alphabet");

const DECK = "Paraules · L'alfabet";

(async () => {
  const { browser, page, errors } = await open({ settings: { mixVoices: false } });
  await stubWorker(page);
  const shot = async (name) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true }); };
  await page.waitForSelector(".tile");

  // A phone from v154: everything but the alphabet installed.
  await page.evaluate((deck) => {
    const phrases = JSON.parse(localStorage.getItem("xerra.phrases")).filter((p) => p.deck !== deck);
    localStorage.setItem("xerra.phrases", JSON.stringify(phrases));
    localStorage.setItem("xerra.seeded", JSON.stringify(phrases.map((p) => p.text)));
    localStorage.removeItem("xerra.reviewFirst");
  }, DECK);
  await page.reload();
  await page.waitForSelector("[data-review]");

  const g = await page.evaluate(async (deck) => {
    const { library, settings, sectionOf, genderOf } = await import("/js/store.js");
    const cards = library.drillable(settings.language).filter((p) => p.deck === deck);
    return {
      texts: cards.map((p) => p.text),
      section: [...new Set(cards.map((p) => sectionOf(p.deck)))],
      notes: cards.every((p) => p.focusNote && p.translation && !p.picture),
      genders: cards.filter((p) => genderOf(p)).map((p) => p.text),
      first: library.firstCards(settings.language).map((p) => p.text),
    };
  }, DECK);
  ok(g.texts.length === 28, `28 cards (${g.texts.length})`);
  ok(g.texts[0] === "a" && g.texts.includes("la u") && g.texts.includes("zeta") && g.texts.includes("ce trencada") && g.texts.includes("ela geminada"),
    "a to zeta, then ç and l·l");
  ok(g.section.length === 1 && g.section[0] === "vocab", `behind Vocab (${g.section})`);
  ok(g.notes, "every card has a focusNote and a translation, and no picture");
  ok(g.genders.join() === "la u", `only la u has a gender cue (${g.genders})`);
  ok(g.first.length === 10 && g.first.includes("hac") && g.first.includes("ela geminada"), `ten queued for Review (${g.first.join(", ")})`);

  await page.click('[data-section="vocab"]');
  await page.waitForSelector("[data-fold], [data-deck]");
  const fold = await page.$('[data-fold="Paraules"]');
  if (fold && (await fold.getAttribute("aria-expanded")) !== "true") await fold.click();
  ok((await page.textContent("#view")).includes("L'alfabet"), "the Vocab page lists L'alfabet");
  await shot("alphabet-vocab");

  await page.click(`[data-deck="${DECK}"]`);
  await page.waitForSelector(".progress-pill");
  ok(/the letter/.test(await page.textContent("#view")), "L'alfabet drills");
  await shot("alphabet-drill");

  await done(browser, errors);
})();
