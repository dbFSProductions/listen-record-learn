// v190: the newest five goes of each phrase are kept and older ones folded
// into a summary. The level, the Review ladder and the best score must read
// exactly as they did over the whole history, the recordings go with the goes,
// and a phone whose storage is already full must come back to life.
const { open, stubWorker, tally } = require("./lib.js");
const { ok, done } = tally("history-limit");

(async () => {
  const { browser, page, errors } = await open();
  await stubWorker(page);
  await page.waitForSelector(".tile");

  // --- Random histories, whole and pruned, must say the same.
  const same = await page.evaluate(async () => {
    const { library, attemptScore } = await import("/js/store.js");
    let seed = 7;
    const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const bad = [];
    const id = library.phrases[0].id;
    let folded = 0;
    for (let round = 0; round < 300; round++) {
      const all = [];
      let days = 5 + Math.floor(random() * 60);
      while (days > 0) {
        const goes = 1 + Math.floor(random() * 4);
        for (let g = 0; g < goes; g++) {
          const at = new Date();
          at.setHours(8, g * 7, 0, 0);
          at.setDate(at.getDate() - days);
          const kind = random();
          const score = Math.round(40 + random() * 60);
          all.push({
            id: `r${round}-${all.length}`,
            phraseID: id,
            recordedAt: at.toISOString(),
            ...(kind < 0.1 ? { words: [], engine: "Not scored" }
              : kind < 0.2 ? { words: [], engine: "Azure failed", scoringFailed: true }
              : { words: [{ word: "a", score, errorType: "None", phonemes: [{ phoneme: "", score }] }], overall: 99 }),
          });
        }
        days -= 1 + Math.floor(random() * 5);
      }
      const read = () => JSON.stringify([library.goodAttempts(id), library.reviewOf(id), library.bestScore(id), library.recallReady(id)]);
      library.past = {};
      library.attempts = [...all];
      const whole = read();
      // In one go, as at start...
      library.prune();
      const once = read();
      const kept = library.attempts.map((a) => a.id).join();
      // ...and a go at a time, as day follows day.
      library.past = {};
      library.attempts = [];
      for (const a of all) {
        library.attempts.push(a);
        library.prune([id]);
      }
      const daily = read();
      const newest = all.slice(-5).map((a) => a.id).join();
      if (whole !== once || whole !== daily || kept !== newest) bad.push({ whole, once, daily, kept, newest });
      folded += library.past[id]?.n ?? 0;
    }
    return { bad: bad.length, first: bad[0], folded, phonemes: JSON.stringify(library.attempts).includes("phonemes"), score: attemptScore(library.attempts[0] ?? {}) };
  });
  ok(same.bad === 0, `300 random histories read the same after pruning (${JSON.stringify(same.first)})`);
  ok(same.folded > 5000, `and there was something to fold (${same.folded})`);
  ok(!same.phonemes, "older goes drop the sound-by-sound detail");

  // --- Today's goes all stay until tomorrow.
  const today = await page.evaluate(async () => {
    const { library } = await import("/js/store.js");
    const id = library.phrases[0].id;
    library.past = {};
    library.attempts = [];
    for (let i = 0; i < 8; i++) library.recordAttempt({ id: `t${i}`, phraseID: id, recordedAt: new Date().toISOString(), overall: 90, words: [], review: true });
    return library.attemptsFor(id).length;
  });
  ok(today === 8, `eight goes today are all kept today (${today})`);

  // --- A full phone. The history is planted straight on disk, storage filled
  // to the last hundred characters, and the app started.
  const planted = await page.evaluate(async () => {
    const { library, audioStore } = await import("/js/store.js");
    const cards = library.phrases.slice(0, 40);
    const goes = [];
    for (let i = 0; i < 2000; i++) {
      const p = cards[i % cards.length];
      goes.push({
        id: `f${i}`, phraseID: p.id, recordedAt: new Date(Date.now() - (2100 - i) * 3600e3 - 2 * 86400e3).toISOString(), duration: 1, mode: "listen", overall: 90,
        words: p.text.split(/\s+/).map((word) => ({ word, score: 90, errorType: "None", phonemes: [...word].map(() => ({ phoneme: "", score: 90 })) })), engine: "Azure",
      });
    }
    await audioStore.putRecording("f0", new Blob(["old"]));
    await audioStore.putRecording("f1999", new Blob(["new"]));
    localStorage.removeItem("xerra.past");
    localStorage.setItem("xerra.attempts", JSON.stringify(goes));
    let i = 0;
    for (const size of [100000, 1000, 100]) {
      try {
        for (;;) localStorage.setItem(`filler${i++}`, "x".repeat(size));
      } catch { /* full */ }
    }
    let full = false;
    try { localStorage.setItem("probe", "x".repeat(200)); localStorage.removeItem("probe"); } catch { full = true; }
    library.attempts = goes;
    return { full, good: library.goodAttempts(cards[0].id), id: cards[0].id, size: localStorage.getItem("xerra.attempts").length };
  });
  ok(planted.full, "(the phone is full)");
  await page.reload();
  await page.waitForSelector(".tile");
  await page.waitForTimeout(500);
  const freed = await page.evaluate(async (id) => {
    const { library, audioStore } = await import("/js/store.js");
    const read = {
      size: localStorage.getItem("xerra.attempts").length,
      kept: library.attemptsFor(id).length,
      all: library.attempts.length,
      good: library.goodAttempts(id),
      old: Boolean(await audioStore.getRecording("f0")),
      new: Boolean(await audioStore.getRecording("f1999")),
      left: localStorage.getItem("xerra.purgedAudio"),
    };
    library.recordAttempt({ id: "after", phraseID: id, recordedAt: new Date().toISOString(), overall: 90, words: [], engine: "Azure" });
    read.saves = localStorage.getItem("xerra.attempts").includes('"after"');
    return read;
  }, planted.id);
  ok(freed.kept === 5 && freed.all === 200, `five goes each are left (${freed.kept}, ${freed.all} in all)`);
  ok(freed.size < planted.size / 10, `the history shrank from ${planted.size} to ${freed.size}`);
  ok(freed.good === planted.good && freed.good === 50, `the good goes still count (${freed.good} of ${planted.good})`);
  ok(!freed.old && freed.new, "the old go's recording is gone, the new one's is there");
  ok(freed.left === "[]", `nothing is left waiting to be cleared (${freed.left})`);
  ok(freed.saves, "and a new go saves");

  // --- The history sheet says so.
  await page.evaluate(async (id) => {
    const { library } = await import("/js/store.js");
    (await import("/js/phrase.js")).showHistory(library.phrases.find((p) => p.id === id));
  }, planted.id);
  ok(/46 older goes cleared/.test((await page.textContent("#history-past")) ?? ""), "the history says how many older goes were cleared (45, and one more when the new go came)");
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/history.png` });

  // --- And still does when the recent ones have all been deleted.
  const emptied = await page.evaluate(async (id) => {
    const { library } = await import("/js/store.js");
    const kept = library.attempts;
    library.attempts = kept.filter((a) => a.phraseID !== id);
    (await import("/js/phrase.js")).showHistory(library.phrases.find((p) => p.id === id));
    library.attempts = kept;
    return document.querySelector("#sheet-body, .sheet-body")?.textContent ?? document.body.textContent;
  }, planted.id);
  ok(/46 older goes cleared/.test(emptied) && !/No attempts yet/.test(emptied), "with no recent goes left it still says so");

  // --- If the summary can't be written, nothing is let go.
  const refused = await page.evaluate(async (id) => {
    const { library } = await import("/js/store.js");
    library.attempts = Array.from({ length: 9 }, (_, i) => ({ id: `q${i}`, phraseID: id, recordedAt: new Date(Date.now() - (20 - i) * 86400e3).toISOString(), overall: 90, words: [] }));
    library.saveAttempts();
    const before = [localStorage.getItem("xerra.attempts"), localStorage.getItem("xerra.past")];
    const real = Storage.prototype.setItem;
    let once = true;
    Storage.prototype.setItem = function (key, value) {
      if (key === "xerra.past" && once) { once = false; throw new DOMException("full", "QuotaExceededError"); }
      return real.call(this, key, value);
    };
    library.prune();
    Storage.prototype.setItem = real;
    return { memory: library.attempts.length, disk: before[0] === localStorage.getItem("xerra.attempts") && before[1] === localStorage.getItem("xerra.past") };
  }, planted.id);
  ok(refused.memory === 9 && refused.disk, `a refused summary puts everything back (${refused.memory})`);

  await done(browser, errors);
})().catch((error) => {
  console.log(`  FAIL ${error.stack}`);
  process.exit(1);
});
