// v183: the last two open items from the reviews of v180–v181. A typed box
// the Worker reads only so much of shows a count and refuses to send more;
// deleting a deck is one pass and one write, and all or nothing.
const { open, stubWorker, tally } = require("./lib.js");
const os = require("os");
const path = require("path");
const { ok, done } = tally("limits-and-decks");

(async () => {
  const { browser, page, errors } = await open();
  const calls = await stubWorker(page, {
    "/quick-phrase": { text: "Bon dia", translation: "Good morning" },
    "/message": { translation: "Hello", register: "", glossary: [], keep: [] },
  });
  await page.waitForSelector(".tile");

  // --- Real life: the message box counts from 2,000 and refuses past 2,500.
  await page.click('[data-section="quick"]');
  await page.waitForSelector("#msg-text");
  await page.fill("#msg-text", "a".repeat(1500));
  ok(await page.$eval("#msg-text", (f) => f.closest("label").nextElementSibling.hidden), "no count well under the limit");
  await page.fill("#msg-text", "a ".repeat(1300));
  const count = await page.$eval("#msg-text", (f) => {
    const c = f.closest("label").nextElementSibling;
    return { text: c.textContent, over: c.classList.contains("over"), hidden: c.hidden };
  });
  ok(!count.hidden && count.over && /2599 \/ 2500/.test(count.text), `over the limit it says so: ${count.text}`);
  await page.$eval("#msg-text", (f) => f.closest("label").nextElementSibling.scrollIntoView({ block: "center" }));
  await page.screenshot({ path: path.join(os.tmpdir(), "limits-message.png") });
  const before = calls.length;
  await page.click("#msg-go");
  await page.waitForTimeout(200);
  ok(calls.length === before, "and Read it sends nothing");
  ok((await page.textContent("body")).includes("it takes 2500"), "but says why");

  // --- The ask box, the same at 1,000.
  await page.fill("#quick-ask", "b".repeat(1001));
  await page.click("#quick-go");
  await page.waitForTimeout(200);
  ok(!calls.some((c) => c.path === "/quick-phrase"), "a 1,001-character ask is not sent");
  const askCount = () => page.$eval("#quick-ask", (f) => f.closest("label").nextElementSibling.hidden);
  await page.fill("#quick-ask", "Good morning ".repeat(70)); // 909 — counted, and sent
  ok(!(await askCount()), "a 909-character ask shows its count");
  await page.click("#quick-go");
  await page.waitForSelector(".quick-phrase");
  ok(calls.some((c) => c.path === "/quick-phrase"), "and is sent");
  ok(await askCount(), "the count goes when the box is cleared (Codex, #176)");

  // --- Deleting a deck: one write of the phrases, however many cards.
  const deck = await page.evaluate(async () => {
    const { library } = await import("/js/store.js");
    for (let i = 0; i < 12; i++) {
      const p = library.add({ text: `Carta ${i}`, translation: `Card ${i}`, deck: "Checks · Doomed", language: "ca-ES" });
      library.recordAttempt({ id: `dd-${i}`, phraseID: p.id, recordedAt: new Date().toISOString(), duration: 1, overall: 80, words: [] });
    }
    const real = Storage.prototype.setItem;
    let writes = 0;
    Storage.prototype.setItem = function (key, value) {
      if (key === "xerra.phrases") writes++;
      return real.call(this, key, value);
    };
    const gone = await library.deleteDeck("Checks · Doomed", "ca-ES");
    Storage.prototype.setItem = real;
    return { gone, writes, left: library.phrases.filter((p) => p.deck === "Checks · Doomed").length };
  });
  ok(deck.gone.cards === 12 && deck.gone.recordings === 12 && deck.left === 0, "twelve cards and their attempts go");
  ok(deck.writes === 1, `in one write of the phrases (${deck.writes})`);

  // --- And a refused write deletes nothing.
  const refused = await page.evaluate(async () => {
    const { library } = await import("/js/store.js");
    for (let i = 0; i < 3; i++) library.add({ text: `Resta ${i}`, translation: `Stays ${i}`, deck: "Checks · Kept", language: "ca-ES" });
    const count = library.phrases.length;
    const real = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "xerra.attempts") throw new DOMException("full", "QuotaExceededError");
      return real.call(this, key, value);
    };
    const gone = await library.deleteDeck("Checks · Kept", "ca-ES");
    Storage.prototype.setItem = real;
    const stored = JSON.parse(localStorage.getItem("xerra.phrases")).length;
    return { failed: gone.failed, same: library.phrases.length === count, stored: stored === count };
  });
  ok(refused.failed, "a refused write reports the delete failed");

  // --- Codex, #176: the rollback puts back what was on disk, not memory. A
  // card whose own save was refused is in memory only; the phrases write
  // succeeds, the attempts write fails, and rewriting the larger in-memory
  // list would be refused again — leaving the shortened list on disk.
  const exact = await page.evaluate(async () => {
    const { library } = await import("/js/store.js");
    const real = Storage.prototype.setItem;
    for (let i = 0; i < 3; i++) library.add({ text: `Queda ${i}`, translation: `Remains ${i}`, deck: "Checks · Exact", language: "ca-ES" });
    let ghost = null;
    Storage.prototype.setItem = function (key, value) {
      if (key === "xerra.phrases") throw new DOMException("full", "QuotaExceededError");
      return real.call(this, key, value);
    };
    ghost = library.add({ text: "Només a la memòria", translation: "Memory only", deck: "Checks · Other", language: "ca-ES" });
    /* A quota at exactly what is stored now: a smaller phrases list fits,
       the larger in-memory one (with the ghost) does not, and the attempts
       write is refused. */
    const usage = () => Object.keys(localStorage).reduce((n, k) => n + k.length + localStorage.getItem(k).length, 0);
    const limit = usage();
    Storage.prototype.setItem = function (key, value) {
      if (key === "xerra.attempts") throw new DOMException("full", "QuotaExceededError");
      if (usage() - (localStorage.getItem(key)?.length ?? 0) + value.length > limit) throw new DOMException("full", "QuotaExceededError");
      return real.call(this, key, value);
    };
    const gone = await library.deleteDeck("Checks · Exact", "ca-ES");
    Storage.prototype.setItem = real;
    const stored = JSON.parse(localStorage.getItem("xerra.phrases"));
    return { failed: gone.failed, onDisk: stored.filter((p) => p.deck === "Checks · Exact").length };
  });
  ok(exact.failed && exact.onDisk === 3, `with an unsaved card in memory, the deck is still on disk (${exact.onDisk} of 3)`);
  await page.reload();
  await page.waitForSelector(".tile");
  const afterReload = await page.evaluate(async () =>
    (await import("/js/store.js")).library.phrases.filter((p) => p.deck === "Checks · Exact").length
  );
  ok(afterReload === 3, `and after a reload (${afterReload} of 3)`);
  ok(refused.same && refused.stored, "and every card is still there, in memory and on disk");

  await done(browser, errors);
})().catch(async (error) => {
  console.log(`  FAIL ${error.stack}`);
  console.log("limits-and-decks: crashed");
  process.exit(1);
});
