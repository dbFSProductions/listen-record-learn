// Recordings no go points at are deleted, but only after thirty days (v191):
// their go may come back, from a backup or another tab, and deleting is for
// good. So most of this is what must stay.
const { open, stubWorker, fakeAzure, tally } = require("./lib.js");
const { ok, done } = tally("leftover-audio");

(async () => {
  const { browser, page, errors } = await open({ settings: { azureKey: "k", setupDone: true }, init: fakeAzure });
  await stubWorker(page);
  await page.waitForSelector(".tile");

  const STORE = "xerra";
  const ATTEMPTS = `${STORE}.attempts`;
  const NOTED = `${STORE}.leftoverAudio`;
  const keys = () => page.evaluate(async () => (await (await import("/js/store.js")).audioStore.recordingKeys()).sort().join());
  const noted = () => page.evaluate((key) => Object.keys(JSON.parse(localStorage.getItem(key) ?? "{}")).sort().join(), NOTED);
  const put = (...ids) =>
    page.evaluate(async (ids) => {
      const { audioStore } = await import("/js/store.js");
      for (const id of ids) await audioStore.putRecording(id, new Blob(["x"], { type: "audio/mp4" }));
    }, ids);
  // The saved history, as goes with these ids, or as this very text.
  const history = (value) =>
    page.evaluate(async ([key, value]) => {
      const { library } = await import("/js/store.js");
      const phraseID = (library.phrases ?? library.drillable())[0].id;
      if (value === null) localStorage.removeItem(key);
      else if (typeof value === "string") localStorage.setItem(key, value);
      else localStorage.setItem(key, JSON.stringify(value.map((id) => ({ id, phraseID, recordedAt: new Date().toISOString(), words: [] }))));
    }, [ATTEMPTS, value]);
  const restart = async (days = 0) => {
    // Days pass by moving the notes back.
    await page.evaluate(([key, ms]) => {
      const list = JSON.parse(localStorage.getItem(key) ?? "null");
      if (list) localStorage.setItem(key, JSON.stringify(Object.fromEntries(Object.entries(list).map(([id, at]) => [id, at - ms]))));
    }, [NOTED, days * 86400e3]);
    await page.reload();
    await page.waitForSelector(".tile");
    await page.waitForTimeout(500);
  };

  // --- A leftover is noted, kept for the thirty days, then deleted.
  await put("kept", "left", "msg:m1:0");
  await history(["kept"]);
  await restart();
  ok((await noted()) === "left", `only the leftover is noted (${await noted()})`);
  await restart(29);
  ok((await keys()) === "kept,left,msg:m1:0", `after 29 days it is still there (${await keys()})`);
  await restart(1.1);
  ok((await keys()) === "kept,msg:m1:0", `after 30 it is deleted, and nothing else (${await keys()})`);
  ok((await noted()) === "", "and it is off the list");

  // --- The history can't be read, or isn't there: nothing is noted.
  for (const [name, value] of [["missing", null], ["damaged", '[{"id":"kept"'], ["not a list", '{"id":"kept"}']]) {
    await history(value);
    await restart();
    ok((await noted()) === "" && /kept/.test(await keys()), `a history that is ${name} notes nothing`);
  }

  // --- Claude's review: the history is lost, a go is made, the app is opened
  // again, and then the backup is restored. The audio must still be there.
  await history(["kept", "b", "c"]);
  await put("b", "c");
  await restart();
  const backup = await page.evaluate(async () => (await import("/js/store.js")).library.exportJSON());
  await history(null);
  await restart();
  await page.evaluate(async () => {
    const { library } = await import("/js/store.js");
    library.recordAttempt({ id: "new", phraseID: (library.phrases ?? library.drillable())[0].id, recordedAt: new Date().toISOString(), words: [] });
  });
  await put("new");
  await restart();
  await restart(20);
  ok((await keys()) === "b,c,kept,msg:m1:0,new", `a lost history and a new go delete nothing (${await keys()})`);
  await page.evaluate(async (text) => {
    const { library } = await import("/js/store.js");
    await library.importJSON(library.parseBackup ? library.parseBackup(text) : text);
  }, backup);
  await restart();
  ok((await noted()) === "new", `the restored goes are off the list, and the one not in the backup is on it (${await noted()})`);
  await restart(25);
  ok((await keys()) === "b,c,kept,msg:m1:0,new", `their audio is safe, and the thirty days run from when each lost its go (${await keys()})`);
  await restart(5.1);
  ok((await keys()) === "b,c,kept,msg:m1:0", `then it goes too (${await keys()})`);

  // --- A list that can't be trusted starts again.
  await put("odd", "ahead");
  await page.evaluate((key) => localStorage.setItem(key, JSON.stringify({ odd: "x", ahead: Date.now() + 90 * 86400e3 })), NOTED);
  await restart();
  await page.evaluate((key) => localStorage.setItem(key, localStorage.getItem(key).slice(0, -5)), NOTED);
  await page.reload();
  await page.waitForSelector(".tile");
  await page.waitForTimeout(500);
  const dates = await page.evaluate((key) => Object.values(JSON.parse(localStorage.getItem(key))).map((at) => Math.abs(Date.now() - at) < 60e3), NOTED);
  ok(/ahead.*odd/.test(await keys()) && dates.length === 2 && dates.every(Boolean), "a wrong date or a damaged list starts the thirty days again");

  // --- In the open page: one the phone refused to save, and a failed restore.
  const near = await page.evaluate(async (key) => {
    const { library, audioStore, storageHealth } = await import("/js/store.js");
    const old = (ids) => localStorage.setItem(key, JSON.stringify(Object.fromEntries(ids.map((id) => [id, Date.now() - 60 * 86400e3]))));
    const has = async (id) => Boolean(await audioStore.getRecording(id));
    library.attempts.push({ ...library.attempts[0], id: "odd" }); // In memory only.
    old(["odd", "ahead"]);
    storageHealth.frozen = true;
    await library.sweepRecordings();
    const frozen = (await has("odd")) && (await has("ahead"));
    storageHealth.frozen = false;
    await library.sweepRecordings();
    return { frozen, refused: await has("odd"), old: await has("ahead") };
  }, NOTED);
  ok(near.frozen, "nothing goes while saving is frozen after a failed restore");
  ok(near.refused && !near.old, `a go only on screen keeps its audio (${JSON.stringify(near)})`);

  await done(browser, errors);
})().catch(async (error) => {
  console.log(`  FAIL ${error.stack}`);
  console.log("leftover-audio: crashed");
  process.exit(1);
});
