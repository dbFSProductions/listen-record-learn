// Recordings no go points at are deleted at start (v191). Deleting is for
// good, so most of this is what must stay: a go still being saved, another
// tab's, one the phone refused to save, and everything when the history can't
// be read.
const { open, stubWorker, fakeAzure, tally } = require("./lib.js");
const { ok, done } = tally("leftover-audio");
const ATTEMPTS = "xerra.attempts";

(async () => {
  const { browser, page, errors } = await open({ settings: { azureKey: "k", setupDone: true }, init: fakeAzure });
  await stubWorker(page);
  await page.waitForSelector(".tile");

  const keys = () => page.evaluate(async () => (await (await import("/js/store.js")).audioStore.recordingKeys()).sort().join());
  const plant = (ids) =>
    page.evaluate(async (ids) => {
      const { audioStore } = await import("/js/store.js");
      for (const id of ids) await audioStore.putRecording(id, new Blob(["x"], { type: "audio/mp4" }));
    }, ids);
  const restart = async () => {
    await page.reload();
    await page.waitForSelector(".tile");
    await page.waitForTimeout(4000);
  };

  // --- A phone whose history can't be read, or isn't there: nothing goes.
  await plant(["kept", "left", "msg:m1:0"]);
  const all = await keys();
  for (const [name, value] of [["missing", null], ["damaged", '[{"id":"kept"'], ["not a list", '{"id":"kept"}']]) {
    await page.evaluate(([key, value]) => (value === null ? localStorage.removeItem(key) : localStorage.setItem(key, value)), [ATTEMPTS, value]);
    await restart();
    ok((await keys()) === all, `a history that is ${name} deletes nothing (${await keys()})`);
  }

  // --- At start, by itself: the leftover goes and the go keeps its audio.
  await page.evaluate(async (key) => {
    const { library } = await import("/js/store.js");
    const phraseID = (library.phrases ?? library.drillable())[0].id;
    localStorage.setItem(key, JSON.stringify([{ id: "kept", phraseID, recordedAt: new Date().toISOString(), words: [] }]));
  }, ATTEMPTS);
  await restart();
  ok((await keys()) === "kept,msg:m1:0", `at start a recording with no go is deleted, and nothing else (${await keys()})`);

  // --- What only looks like a leftover.
  const near = await page.evaluate(async (key) => {
    const { library, audioStore, storageHealth } = await import("/js/store.js");
    const go = (id) => ({ ...library.attempts[0], id });
    const put = (id) => audioStore.putRecording(id, new Blob(["x"]));
    const has = async (id) => Boolean(await audioStore.getRecording(id));
    for (const id of ["saving", "elsewhere", "refused", "really"]) await put(id);
    library.attempts.push(go("refused")); // In memory only: the phone was full.
    const sweep = library.sweepRecordings(600);
    await new Promise((r) => setTimeout(r, 200));
    const other = JSON.parse(localStorage.getItem(key));
    library.recordAttempt(go("saving"));
    localStorage.setItem(key, JSON.stringify([...other, go("elsewhere")]));
    await put("new"); // Recorded after it looked.
    await sweep;
    const out = {};
    for (const id of ["kept", "saving", "elsewhere", "refused", "new", "really"]) out[id] = await has(id);
    storageHealth.frozen = true;
    await library.sweepRecordings(0);
    out.frozen = await has("new");
    storageHealth.frozen = false;
    return out;
  }, ATTEMPTS);
  ok(near.saving, "a go saved while it waits keeps its audio");
  ok(near.elsewhere, "so does one saved by another tab");
  ok(near.refused, "and one the phone refused to save, for as long as it is on screen");
  ok(near.new, "a recording made after it looked is left alone");
  ok(near.frozen, "nothing goes while saving is frozen after a failed restore");
  ok(near.kept && !near.really, `and the real leftover went (${JSON.stringify(near)})`);

  // --- A restore that lacks some goes: theirs go at the next start.
  await page.evaluate(async () => {
    const { library, audioStore } = await import("/js/store.js");
    const go = (id) => ({ ...library.attempts[0], id });
    for (const id of await audioStore.recordingKeys()) if (!id.includes(":")) await audioStore.deleteRecording(id);
    for (const id of ["a", "b"]) await audioStore.putRecording(id, new Blob(["x"]));
    library.attempts = [go("a"), go("b")];
    library.saveAttempts();
    const file = JSON.parse(await library.exportJSON());
    file.attempts = file.attempts.filter((a) => a.id === "a");
    await library.importJSON(library.parseBackup ? library.parseBackup(JSON.stringify(file)) : JSON.stringify(file));
  });
  await restart();
  ok((await keys()) === "a,msg:m1:0", `after a restore the recordings it has no goes for are deleted (${await keys()})`);

  await done(browser, errors);
})().catch(async (error) => {
  console.log(`  FAIL ${error.stack}`);
  console.log("leftover-audio: crashed");
  process.exit(1);
});
