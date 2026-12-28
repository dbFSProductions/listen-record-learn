// v190: a restore keeps the decks that came with the app after the backup was
// made, a card with no deck doesn't stop the app, a rolled-back restore can't
// be saved over the library, and a pasted book keeps all its pages.
const { open, stubWorker, tally } = require("./lib.js");
const { ok, done } = tally("restore-and-pages");

(async () => {
  const { browser, page, errors } = await open();
  await stubWorker(page);
  await page.waitForSelector(".tile");

  const old = await page.evaluate(async () => {
    const { library } = await import("/js/store.js");
    const isNew = (p) => /alfabet|^Quant/.test(p.deck);
    const has = (text) => library.phrases.some((p) => p.text === text);
    // Deleted before the backup, so on neither: it must stay deleted.
    const deleted = library.phrases.find((p) => !isNew(p));
    await library.remove(deleted.id);
    const total = library.phrases.length;
    const file = JSON.parse(await library.exportJSON());
    const tagged = structuredClone(file);
    // A backup from before the alphabet and Quant, and before `seeded` and `past`.
    const before = { ...structuredClone(file), exportedAt: "2026-11-26T12:00:00.000Z", app: undefined, format: undefined, seeded: undefined, past: undefined };
    before.phrases = before.phrases.filter((p) => !isNew(p));
    await library.importJSON(library.parseBackup(JSON.stringify(before)));
    const restored = { total: library.phrases.length, alphabet: library.phrases.filter(isNew).length, deleted: has(deleted.text) };
    // One that carries the list: delete a card after it, and it comes back;
    // the one deleted before it does not.
    const later = library.phrases.find((p) => !isNew(p));
    await library.remove(later.id);
    await library.importJSON(library.parseBackup(JSON.stringify(tagged)));
    return { total, restored, second: { total: library.phrases.length, later: has(later.text), deleted: has(deleted.text) } };
  });
  ok(old.restored.alphabet > 30, `an older backup keeps the newer decks (${old.restored.alphabet} cards)`);
  ok(old.restored.total === old.total, `and nothing else is added or lost (${old.restored.total} of ${old.total})`);
  ok(!old.restored.deleted, "a card deleted before the backup stays deleted");
  ok(old.second.total === old.total && old.second.later && !old.second.deleted, `a backup with its own list restores exactly (${JSON.stringify(old.second)})`);

  // --- The same onto a new phone, which has every built-in card: the deleted
  // ones and the original of a reworded one don't come back (Claude review of
  // #181), and a deck deleted whole doesn't either.
  const fresh = await page.evaluate(async () => {
    const { library } = await import("/js/store.js");
    const file = JSON.parse(await library.exportJSON());
    const isNew = (p) => /alfabet|^Quant/.test(p.deck);
    const deck = file.phrases.find((p) => /^Nadal/.test(p.deck)).deck;
    const gone = file.phrases.filter((p) => !isNew(p)).filter((p, i) => i < 40 || p.deck === deck).map((p) => p.text);
    const phrases = file.phrases.filter((p) => !isNew(p) && !gone.includes(p.text));
    const reworded = phrases[0].text;
    phrases[0].text = "Dit a la meva manera.";
    localStorage.clear();
    sessionStorage.setItem("restore", JSON.stringify({ exportedAt: "2026-11-26T12:00:00.000Z", phrases, attempts: file.attempts }));
    return { gone, reworded, kept: phrases.length };
  });
  await page.reload();
  await page.waitForSelector(".tile");
  const anew = await page.evaluate(async ({ gone, reworded }) => {
    const { library } = await import("/js/store.js");
    const all = library.phrases.length;
    const file = sessionStorage.getItem("restore");
    const read = () => ({
      total: library.phrases.length,
      back: library.phrases.filter((p) => gone.includes(p.text)).length,
      original: library.phrases.some((p) => p.text === reworded),
      newer: library.phrases.filter((p) => /alfabet|^Quant/.test(p.deck)).length,
    });
    await library.importJSON(file);
    const dated = read();
    const undatedFile = JSON.parse(file);
    delete undatedFile.exportedAt;
    await library.importJSON(JSON.stringify(undatedFile));
    return { all, dated, undated: read() };
  }, fresh);
  ok(anew.all > 590 && anew.dated.back === 0 && !anew.dated.original, `an old backup on a new phone doesn't bring back ${fresh.gone.length} deleted cards, or the original of a reworded one (${JSON.stringify(anew)})`);
  ok(anew.dated.newer > 30 && anew.dated.total === fresh.kept + anew.dated.newer, "and does keep the decks newer than it");
  ok(anew.undated.total === fresh.kept, "one with no date restores exactly what it holds");

  // --- Older goes ride in the backup.
  const past = await page.evaluate(async () => {
    const { library } = await import("/js/store.js");
    const id = library.phrases[0].id;
    library.attempts = Array.from({ length: 12 }, (_, i) => ({ id: `b${i}`, phraseID: id, recordedAt: new Date(Date.now() - (30 - i) * 86400e3).toISOString(), overall: 90, words: [] }));
    const legacy = JSON.stringify({ phrases: library.phrases, attempts: library.attempts });
    library.prune();
    const read = () => JSON.stringify([library.goodAttempts(id), library.reviewOf(id), library.attemptsFor(id).length]);
    const now = read();
    const file = await library.exportJSON();
    library.past = {};
    library.attempts = [];
    await library.importJSON(file);
    const back = read();
    await library.importJSON(legacy);
    return { now, back, legacy: read() };
  });
  ok(past.now === past.back, `levels and Review survive a backup (${past.now} / ${past.back})`);
  ok(past.now === past.legacy, "and a backup holding the whole history is folded to the same");

  // --- Damage.
  const damage = await page.evaluate(async () => {
    const { library, backupProblem } = await import("/js/store.js");
    const one = (extra, attempts = []) => backupProblem({ phrases: [{ id: "n", text: "Hola", language: "ca-ES", ...extra }], attempts });
    const file = JSON.parse(await library.exportJSON());
    delete file.phrases[3].deck;
    file.phrases[4].deck = null;
    await library.importJSON(library.parseBackup(JSON.stringify(file)));
    return { notes: one({ notes: "x" }), replies: one({ replies: [null] }), words: one({}, [{ id: "a", phraseID: "n", words: "x" }]), deck: library.phrases[3].deck };
  });
  ok(/notes/.test(damage.notes) && /replies/.test(damage.replies) && /words/.test(damage.words), `broken lists are refused (${JSON.stringify(damage)})`);
  ok(damage.deck === "My phrases" || damage.deck, `a card with no deck goes to ${damage.deck}`);
  await page.evaluate(() => {
    const phrases = JSON.parse(localStorage.getItem("xerra.phrases"));
    delete phrases[5].deck;
    phrases[6].replies = "x";
    localStorage.setItem("xerra.phrases", JSON.stringify(phrases));
  });
  await page.reload();
  await page.waitForSelector(".tile");
  ok(await page.$(".tile"), "and one already on the phone doesn't stop the app opening");

  // --- Sixty messages, and every page of a book.
  const planted = await page.evaluate(async () => {
    const { messages } = await import("/js/store.js");
    messages.items = [];
    for (let i = 1; i <= 70; i++) {
      messages.add({ text: `Missatge ${i}` });
      messages.add({
        kind: "book", title: "Llibre", text: `Pàgina ${i} del llibre.`, source: { name: "Llibre", page: i }, looked: [{ text: "llibre", gloss: "book" }],
        read: { translation: `Page ${i} of the book.`, register: "", glossary: [{ text: "llibre", gloss: "book" }], keep: [] },
      });
    }
    const { bookList } = await import("/js/books.js");
    return { messages: messages.items.filter((m) => m.kind !== "book").length, pages: bookList("ca-ES")[0].pages.length };
  });
  ok(planted.messages === 60 && planted.pages === 70, `sixty messages and all seventy pages (${planted.messages}, ${planted.pages})`);
  await page.reload();
  await page.waitForSelector(".tile");
  await page.waitForTimeout(500);
  const packed = await page.evaluate(async () => {
    const pages = JSON.parse(localStorage.getItem("xerra.messages")).filter((m) => m.kind === "book");
    const { library, messages, bookStore } = await import("/js/store.js");
    const backup = JSON.parse(await library.exportJSON());
    const { state } = await import("/js/core.js");
    state.section = "reader";
    state.book = "Llibre";
    state.folds = {};
    (await import("/js/app.js")).render();
    return {
      packed: pages.filter((m) => m.read.packed).length,
      backed: backup.bookGlosses[`page:${pages[0].id}`]?.translation,
      first: pages[0].id,
      words: messages.items.filter((m) => m.kind === "book" && m.looked.length).length,
      store: Boolean(await bookStore.getGloss(`page:${pages[0].id}`)),
    };
  });
  ok(packed.packed === 40 && packed.store, `all but the newest thirty have their reading moved out (${packed.packed})`);
  ok(packed.backed === "Page 1 of the book.", `which the backup still carries (${packed.backed})`);
  ok(packed.words === 70, "and every page keeps its looked-up words");
  // Restored from a file that has every reading in its page, they move over then.
  const back = await page.evaluate(async (id) => {
    const { library, messages, bookStore } = await import("/js/store.js");
    const file = JSON.parse(await library.exportJSON());
    file.messages = file.messages.map((m) => (m.read?.packed ? { ...m, read: file.bookGlosses[`page:${m.id}`] } : m));
    file.bookGlosses = {};
    const whole = file.messages.filter((m) => m.kind === "book" && m.read.translation).length;
    await bookStore.deleteGloss(`page:${id}`);
    await library.importJSON(library.parseBackup(JSON.stringify(file)));
    const pages = JSON.parse(localStorage.getItem("xerra.messages")).filter((m) => m.kind === "book");
    return { whole, pages: pages.length, packed: pages.filter((m) => m.read.packed).length, store: (await bookStore.getGloss(`page:${id}`))?.translation };
  }, packed.first);
  ok(
    back.whole === 70 && back.pages === 70 && back.packed === 40 && back.store === "Page 1 of the book.",
    `a restore moves the older pages' readings out as it goes (${JSON.stringify(back)})`
  );
  await page.evaluate((id) => document.querySelector(`[data-page-open="${id}"]`).click(), packed.first);
  await page.waitForFunction(() => /Pàgina/.test(document.querySelector("#view").textContent) && !document.querySelector("#book-forget"));
  const shown = await page.evaluate(async (id) => (await import("/js/store.js")).messages.find(id).read.translation, packed.first);
  ok(shown === "Page 1 of the book.", `an old page opens with its reading (${shown})`);
  const forgot = await page.evaluate(async (id) => {
    const { messages, bookStore } = await import("/js/store.js");
    messages.remove(id);
    await new Promise((r) => setTimeout(r, 200));
    return Boolean(await bookStore.getGloss(`page:${id}`));
  }, packed.first);
  ok(!forgot, "forgetting it takes the reading too");

  // --- An import whose text the phone refuses leaves no ghost book. A
  // refused delete keeps the book.
  const books = await page.evaluate(async () => {
    const { books, bookStore } = await import("/js/store.js");
    const book = books.add({ title: "Prova" });
    await bookStore.putPages(book.id, ["a"]);
    const real = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "xerra.books") throw new DOMException("full", "QuotaExceededError");
      return real.call(this, key, value);
    };
    const gone = await books.remove(book.id);
    Storage.prototype.setItem = real;
    return { gone, listed: Boolean(books.find(book.id)), pages: Boolean(await bookStore.getPages(book.id)) };
  });
  ok(!books.gone && books.listed && books.pages, `a book whose delete wasn't saved keeps its text (${JSON.stringify(books)})`);

  // --- Damaged older goes are refused, not dropped; and a small backup fits
  // on a phone filled by its own history (Agy review).
  const agy = await page.evaluate(async (STORE) => {
    const { library, backupProblem } = await import("/js/store.js");
    const id = library.phrases[0].id;
    const goes = (n, words) => Array.from({ length: n }, (_, i) => ({ id: `z${i}`, phraseID: id, recordedAt: new Date(Date.now() - (n - i + 48) * 3600e3).toISOString(), overall: 90, words }));
    library.past = {};
    library.attempts = goes(12, []);
    library.prune();
    const file = JSON.parse(await library.exportJSON());
    const good = file.past[id];
    const bad = ["corrupted", [], null, undefined, { [id]: "broken" }, { [id]: { ...good, n: "five" } }, { [id]: { ...good, best: "90" } }, { [id]: { ...good, good: undefined } }];
    const problems = bad.map((past) => backupProblem({ ...file, past }));
    const fine = backupProblem(file);
    // The phone filled with whole goes, as it was before they were cleared.
    const key = `${STORE}.attempts`;
    localStorage.removeItem(key);
    let n = 1000;
    for (;;) {
      try { localStorage.setItem(key, JSON.stringify(goes(n, [{ word: "x".repeat(400), score: 90 }]))); n += 100; } catch { break; }
    }
    for (let i = 0, size = 10000; size >= 100; ) {
      try { localStorage.setItem(`filler${i++}`, "x".repeat(size)); } catch { size /= 10; }
    }
    file.phrases.push({ ...file.phrases[0], id: "big", text: "Una frase", translation: "y".repeat(40000) });
    let error = null;
    try { await library.importJSON(file); } catch (e) { error = e.message; }
    for (const k of Object.keys(localStorage)) if (k.startsWith("filler")) localStorage.removeItem(k);
    return { problems, fine, error, big: library.phrases.some((p) => p.id === "big"), n };
  }, "xerra");
  ok(agy.fine === null && agy.problems.every((p) => /older goes/.test(p ?? "")), `damaged older goes are refused (${JSON.stringify(agy.problems)}, a good file ${agy.fine})`);
  ok(!agy.error && agy.big, `a small backup goes onto a phone full of its own history (${agy.error}, ${agy.n} goes)`);

  // --- A restore that didn't fit leaves the recordings too: the backup has
  // more goes than are kept, and clearing them must wait until it has worked
  // (Claude review). One that fits does clear them.
  const audio = await page.evaluate(async () => {
    const { library, audioStore } = await import("/js/store.js");
    const id = library.phrases[0].id;
    const goes = Array.from({ length: 10 }, (_, i) => ({ id: `g${i + 1}`, phraseID: id, recordedAt: new Date(Date.now() - (20 - i) * 86400e3).toISOString(), overall: 90, words: [] }));
    library.past = {};
    library.attempts = goes.slice(4, 9); // 5 to 9: the tenth was deleted
    library.saveAttempts();
    library.savePast();
    for (const go of library.attempts) await audioStore.putRecording(go.id, new Blob(["x"]));
    const heard = async () => (await Promise.all([5, 6, 7, 8, 9].map((n) => audioStore.getRecording(`g${n}`)))).filter(Boolean).length;
    const file = { phrases: library.phrases, attempts: goes };
    const text = { role: "learner", text: "x".repeat(1000) };
    let failed = false;
    try {
      await library.importJSON({ ...file, aboutMe: Array.from({ length: 6000 }, () => text) });
    } catch { failed = true; }
    await new Promise((r) => setTimeout(r, 300));
    sessionStorage.setItem("file", JSON.stringify(file));
    return { failed, left: await heard() };
  });
  ok(audio.failed && audio.left === 5, `a failed restore keeps every recording (${JSON.stringify(audio)})`);
  await page.reload();
  await page.waitForSelector(".tile");
  const cleared = await page.evaluate(async () => {
    const { library, audioStore } = await import("/js/store.js");
    await library.importJSON(sessionStorage.getItem("file"));
    await new Promise((r) => setTimeout(r, 300));
    return { old: Boolean(await audioStore.getRecording("g5")), kept: Boolean(await audioStore.getRecording("g6")) };
  });
  ok(!cleared.old && cleared.kept, `and one that works clears only the go it let go (${JSON.stringify(cleared)})`);

  // --- After a restore that didn't fit, nothing in memory reaches the disk.
  const frozen = await page.evaluate(async () => {
    const { library, settings, storageHealth } = await import("/js/store.js");
    const before = JSON.stringify(Object.entries(localStorage).sort());
    const filler = "x".repeat(1000);
    let failed = false;
    try {
      await library.importJSON({
        phrases: [{ id: "i", text: "Hola", translation: "Hello", language: "ca-ES", deck: "D" }],
        aboutMe: Array.from({ length: 6000 }, () => ({ role: "learner", text: filler })),
      });
    } catch { failed = true; }
    settings.save();
    library.savePhrases();
    return { failed, frozen: storageHealth.frozen, same: JSON.stringify(Object.entries(localStorage).sort()) === before };
  });
  ok(frozen.failed && frozen.frozen && frozen.same, `a failed restore leaves the disk exactly as it was (${JSON.stringify(frozen)})`);

  await done(browser, errors);
})().catch((error) => {
  console.log(`  FAIL ${error.stack}`);
  process.exit(1);
});
