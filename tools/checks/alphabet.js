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

  ok(errors.length === 0, `no console errors in the drill: ${errors.join(" | ")}`);
  await browser.close();

  /* v162: the alphabet is said by Azure. The bare letters it is given went
     wrong in the ElevenLabs voices the mix dealt d, h, j, l and m to. */
  {
    const { browser, page, errors } = await open({ settings: { azureKey: "k", azureRegion: "westeurope" } });
    await page.waitForSelector(".tile");
    const v = await page.evaluate(async (deck) => {
      const { library, settings, voiceFor, voiceProvider } = await import("/js/store.js");
      const cards = library.drillable("ca-ES");
      const letters = cards.filter((p) => p.deck === deck);
      const mixed = letters.map((p) => [p.text, voiceFor(p, settings)]);
      const others = cards.filter((p) => p.deck !== deck).map((p) => voiceFor(p, settings));
      const pinned = letters.map((p) => voiceFor(p, { ...settings, mixVoices: false, azureVoice: "say:roger", hasAzure: true }));
      const keyless = letters.map((p) => voiceFor(p, { ...settings, mixVoices: false, azureVoice: "say:roger", hasAzure: false }));
      const chosen = letters.map((p) => voiceFor(p, { ...settings, mixVoices: false, azureVoice: "ca-ES-JoanaNeural", hasAzure: true }));
      return {
        mixed,
        azureOnly: mixed.every(([, id]) => voiceProvider(id) === "azure"),
        threeAzure: new Set(mixed.map(([, id]) => id)).size,
        othersEleven: others.some((id) => voiceProvider(id) === "worker"),
        pinned: [...new Set(pinned)],
        keyless: [...new Set(keyless)],
        chosen: [...new Set(chosen)],
      };
    }, DECK);
    ok(v.azureOnly, `with the mix, every letter is an Azure voice (${v.mixed.filter(([t]) => /^(de|hac|jota|ela|ema)$/.test(t)).map((r) => r.join("→")).join(", ")})`);
    ok(v.threeAzure > 1, `and still mixed among them (${v.threeAzure} voices)`);
    ok(v.othersEleven, "other decks still reach the ElevenLabs voices");
    ok(v.pinned.length === 1 && v.pinned[0] === "ca-ES-EnricNeural", `an ElevenLabs drill voice gives way to the default for letters (${v.pinned})`);
    ok(v.keyless.join() === "say:roger", "without an Azure key nothing changes");
    ok(v.chosen.join() === "ca-ES-JoanaNeural", "an Azure drill voice is kept");

    /* v165: W is *ve doble*. A phone holding *doble ve*, practised, keeps the
       card, its id and its attempt under the new name, with no second copy. */
    const w = await page.evaluate(async (deck) => {
      const phrases = JSON.parse(localStorage.getItem("xerra.phrases"));
      const card = phrases.find((p) => p.text === "ve doble");
      card.text = "doble ve";
      card.focusNote = "DO-blə BEH. 'Double v', with the v said as a b.";
      localStorage.setItem("xerra.phrases", JSON.stringify(phrases));
      const attempts = JSON.parse(localStorage.getItem("xerra.attempts") || "[]");
      attempts.push({ id: "w-go", phraseID: card.id, date: new Date().toISOString(), score: 80 });
      localStorage.setItem("xerra.attempts", JSON.stringify(attempts));
      return card.id;
    }, DECK);
    await page.reload();
    await page.waitForSelector(".tile");
    const after = await page.evaluate(async (deck) => {
      const { library, spokenFor } = await import("/js/store.js");
      const letters = library.phrases.filter((p) => p.deck === deck);
      const card = letters.find((p) => p.text === "ve doble");
      return {
        id: card?.id, note: card?.focusNote, said: card && spokenFor(card),
        old: letters.filter((p) => p.text === "doble ve").length,
        copies: letters.filter((p) => p.text === "ve doble").length,
        attempt: library.attempts.some((a) => a.id === "w-go" && a.phraseID === card?.id),
      };
    }, DECK);
    ok(after.id === w && after.copies === 1 && after.old === 0, `doble ve becomes ve doble, same card, one copy (${JSON.stringify(after)})`);
    ok(after.attempt, "its attempt comes with it");
    ok(/^BEH DO-blə/.test(after.note || ""), "with the new note");
    ok(after.said === "w", `and the voice is given w (${after.said})`);
    await done(browser, errors);
  }
})();
