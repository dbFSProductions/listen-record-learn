// v184: a backup names the app that wrote it (`app`, `format`), and one from
// a sister app — Deb-o-lingo, Mum-o-lingo, Dad-o-lingo — is refused, tagged
// or not (Codex's review of the forks). An untagged file of this app's shape
// is still accepted, with a line on the sheet saying so.
const { open, stubWorker, tally } = require("./lib.js");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { ok, done } = tally("backup-tag");

(async () => {
  const { browser, page, errors } = await open();
  await stubWorker(page);
  await page.waitForSelector(".tile");

  const tags = await page.evaluate(async () => {
    const { library } = await import("/js/store.js");
    const own = JSON.parse(await library.exportJSON());
    const refused = (file) => {
      try {
        library.parseBackup(JSON.stringify(file));
        return null;
      } catch (error) {
        return error.message;
      }
    };
    return {
      app: own.app,
      format: own.format,
      ownOk: refused(own) === null,
      sister: refused({ app: "mumolingo", phrases: [], attempts: [] }),
      sisterUntagged: refused({ customPhrases: [], attempts: [] }),
      newer: refused({ app: "xerra", format: 99, phrases: [] }),
      untaggedOwn: refused({ phrases: [], attempts: [] }),
      noFormat: refused({ app: "xerra", phrases: [] }),
      stringFormat: refused({ app: "xerra", format: "1", phrases: [] }),
      formatOnly: refused({ format: 1, phrases: [] }),
    };
  });
  ok(tags.app === "xerra" && tags.format === 1, `a backup names its app (${tags.app}, format ${tags.format})`);
  ok(tags.ownOk, "and this app's own backup reads back");
  ok(/Mum-o-lingo, not fin·o·lingo/.test(tags.sister || ""), `a sister app's backup is refused: ${tags.sister}`);
  ok(/sister apps/.test(tags.sisterUntagged || ""), `an untagged one of their shape too: ${tags.sisterUntagged}`);
  ok(/newer version/.test(tags.newer || ""), `a newer format is refused: ${tags.newer}`);
  ok(/damaged/.test(tags.noFormat || "") && /damaged/.test(tags.stringFormat || ""), `a tagged file with no format, or a string one, is refused: ${tags.noFormat} / ${tags.stringFormat}`);
  ok(/which app/.test(tags.formatOnly || ""), `a format with no app is refused: ${tags.formatOnly}`);
  ok(tags.untaggedOwn === null, "an untagged file of this app's shape is still accepted");

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "xerra-tag-"));
  const untagged = path.join(dir, "old.json");
  const tagged = path.join(dir, "new.json");
  fs.writeFileSync(untagged, JSON.stringify({ phrases: [], attempts: [] }));
  fs.writeFileSync(tagged, JSON.stringify({ app: "xerra", format: 1, phrases: [], attempts: [] }));
  await page.click("#open-settings");
  await page.setInputFiles("#s-import", untagged);
  await page.waitForSelector("#import-go");
  ok(await page.$("#import-untagged"), "an untagged file: the sheet says it can't tell which app wrote it");
  await page.screenshot({ path: path.join(os.tmpdir(), "backup-tag-untagged.png") });
  await page.click("#sheet [data-close-sheet]");
  await page.setInputFiles("#s-import", tagged);
  await page.waitForSelector("#import-go");
  ok(!(await page.$("#import-untagged")), "a tagged one: no such line");

  await done(browser, errors);
})().catch(async (error) => {
  console.log(`  FAIL ${error.stack}`);
  console.log("backup-tag: crashed");
  process.exit(1);
});
