// v188: the drill bugs from the December 2026 review (5 to 8), and the silent
// go in Review. Each block says what you would do on the phone.
const { open, stubWorker, fakeAzure, tally } = require("./lib.js");
const { ok, done } = tally("drill-fixes");

(async () => {
  const { browser, page, errors } = await open({
    settings: { azureKey: "k", mixVoices: false },
    init: fakeAzure,
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
  });
  await stubWorker(page);
  await page.waitForSelector(".tile");

  // Poll in the page: an async predicate given to waitForFunction is truthy at once.
  const until = (what) =>
    page.evaluate(async (what) => {
      const { state } = await import("/js/core.js");
      const tests = {
        recording: () => state.recorder.isRecording,
        scored: () => state.attempt && !state.scoringNow,
        shown: () => state.attempt,
        loaded: () => !state.loadingModel,
      };
      for (let i = 0; i < 120 && !tests[what](); i++) await new Promise((r) => setTimeout(r, 50));
      return Boolean(tests[what]());
    }, what);
  const button = () =>
    page.evaluate(async () => {
      const { state } = await import("/js/core.js");
      const el = document.getElementById("record");
      return {
        live: state.recorder.isRecording,
        lit: Boolean(el?.classList.contains("recording")),
        label: document.getElementById("record-label")?.textContent ?? "",
      };
    });
  const take = async () => {
    await page.click("#record");
    await until("recording");
    await page.waitForTimeout(450);
    await page.click("#record");
  };

  const ids = await page.evaluate(async () => {
    const { library } = await import("/js/store.js");
    const { speech, scoring } = await import("/js/speech.js");
    window.__real = { model: speech.modelAudio, score: scoring.score.bind(scoring) };
    const made = ["Bon dia a tothom", "Fins demà", "Gràcies per tot"].map((text, i) =>
      library.add({ text, translation: `English ${i}`, deck: "Checks · Fixes", language: "ca-ES", picture: "A daft scene" })
    );
    (await import("/js/practice.js")).startDeck("Checks · Fixes", made[0].id);
    return made.map((p) => p.id);
  });
  await page.waitForSelector("#record");
  await until("loaded");

  // --- 5. A second go started before the first score arrives.
  await page.evaluate(async () => {
    const { scoring } = await import("/js/speech.js");
    scoring.score = (...args) => new Promise((done) => setTimeout(() => done(window.__real.score(...args)), 1500));
  });
  await take();
  await until("shown");
  await page.click("#record");
  await until("recording");
  ok((await button()).lit, "the button is lit while the second go records");
  await until("scored");
  await page.waitForTimeout(150);
  const during = await button();
  ok(during.live && during.lit && /^Recording/.test(during.label), `still lit and counting when the first score lands (${JSON.stringify(during)})`);
  await page.waitForTimeout(300);
  await page.click("#record");
  await until("shown");
  await page.waitForTimeout(300);
  ok(!(await button()).lit, "and it goes out when the second go stops");
  await until("scored");
  const filed = await page.evaluate(async (id) => (await import("/js/store.js")).library.attemptsFor(id).length, ids[0]);
  ok(filed === 2, `both goes are filed (${filed})`);
  await page.evaluate(async () => {
    (await import("/js/speech.js")).scoring.score = window.__real.score;
  });

  // --- 5. The model's voice lands while the microphone is opening.
  await page.evaluate(async () => {
    const { speech } = await import("/js/speech.js");
    speech.modelAudio = () => new Promise((done) => (window.__land = () => done(null)));
    const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (c) => {
      const stream = await real(c);
      await new Promise((r) => setTimeout(r, 700));
      return stream;
    };
    window.__gum = real;
  });
  await page.click("#next");
  await page.waitForTimeout(250);
  await page.click("#record");
  await page.waitForTimeout(150);
  await page.evaluate(() => window.__land());
  await until("recording");
  await page.waitForTimeout(150);
  const opened = await button();
  ok(opened.live && opened.lit, `lit when the voice loads as the mic opens (${JSON.stringify(opened)})`);

  // --- 5. Quiet mode has no Record button, so it ends the take.
  await page.click("#quiet-toggle");
  await page.waitForTimeout(100);
  ok(!(await button()).live, "switching to quiet mode stops the recording");
  await page.evaluate(() => (navigator.mediaDevices.getUserMedia = window.__gum));

  // --- 6. Quiet mode: typing before the model's voice has loaded.
  await page.click("#next, #done");
  await page.waitForSelector("#quiet-input");
  await page.waitForTimeout(150);
  await page.focus("#quiet-input");
  await page.keyboard.type("Gràcies");
  await page.evaluate(() => (document.getElementById("quiet-input").dataset.same = "1"));
  await page.evaluate(() => window.__land());
  await page.waitForTimeout(300);
  const typed = await page.evaluate(() => {
    const box = document.getElementById("quiet-input");
    return { value: box.value, same: box.dataset.same, focus: document.activeElement === box };
  });
  ok(typed.value === "Gràcies" && typed.same && typed.focus, `the box, its words and the keyboard survive (${JSON.stringify(typed)})`);
  ok(!(await page.$("#model-status .spinner")), "and the loading line is gone");
  await page.click("#picture-hint");
  ok((await page.inputValue("#quiet-input")) === "Gràcies", "asking for the picture keeps them too");
  await page.evaluate(async () => {
    const { settings } = await import("/js/store.js");
    settings.quietMode = false;
    settings.save();
    (await import("/js/speech.js")).speech.modelAudio = window.__real.model;
    (await import("/js/app.js")).goHome();
  });

  // --- 7. Review: miss a card, Next, Back. And a card passed without a go.
  const review = (reset = false) =>
    page.evaluate(async (reset) => {
      const { library, REVIEW_DECK } = await import("/js/store.js");
      const { state } = await import("/js/core.js");
      const { loadPhrase } = await import("/js/drill.js");
      if (reset) {
        state.section = "decks";
        state.deck = REVIEW_DECK;
        state.queue = library.inDeck("Checks · Fixes", "ca-ES");
        state.index = 0;
        library.aside = {};
        library.attempts = [];
        await loadPhrase();
      }
      return {
        aside: Object.keys(library.aside),
        count: library.reviewedToday("ca-ES"),
        first: library.first.slice(),
        at: state.index,
      };
    }, reset);
  await review(true);
  await page.evaluate(() => (window.__sdk.score = 40));
  await take();
  await until("scored");
  await page.click("#next");
  await page.waitForTimeout(300);
  await page.click("#prev");
  await page.waitForTimeout(300);
  const back = await review();
  ok(back.at === 0 && !back.aside.includes(ids[0]), "Back to a missed card does not put it aside");
  ok(back.aside.includes(ids[1]), "a card passed without a go still is");
  const due = await page.evaluate(async (id) => {
    const { library } = await import("/js/store.js");
    return library.due("ca-ES", Date.now() + 86400000).some((p) => p.id === id);
  }, ids[0]);
  ok(due, "and the missed one is due tomorrow");

  // --- Silent goes: Azure heard nothing, so it is not one of the day's ten,
  // and a card queued to open Review keeps its place.
  await page.evaluate(async (ids) => {
    const { library } = await import("/js/store.js");
    library.first = [ids[1], ids[0], ids[2]];
    window.__sdk.score = 95;
    window.__sdk.once = "nomatch";
  }, ids);
  await review(true);
  await take();
  await until("scored");
  const silent = await review();
  ok(silent.count === 0, `a silent go does not count towards the day (${silent.count})`);
  ok(silent.first.join() === [ids[1], ids[0], ids[2]].join(), "and the card keeps its place in the queue");
  await page.evaluate(() => (window.__sdk.once = "ok"));
  await take();
  await page.waitForTimeout(300);
  await until("scored");
  const said = await review();
  ok(said.count === 1 && !said.first.includes(ids[0]), `a heard one does (${said.count})`);

  // A silent go, then passed: the pass counts, or the day never reaches ten.
  const passed = await page.evaluate(async (id) => {
    const { library } = await import("/js/store.js");
    const { state } = await import("/js/core.js");
    const { loadPhrase } = await import("/js/drill.js");
    const go = (n, extra = {}) => ({ id: `p${n}`, phraseID: id, recordedAt: new Date(Date.now() - 5000 + n).toISOString(), review: true, words: [], ...extra });
    library.aside = {};
    library.attempts = [];
    library.first = [];
    library.recordAttempt(go(1, { scoringFailed: true }));
    const fresh = library.reviewSession("ca-ES", 9999).some((p) => p.id === id);
    state.index = state.queue.findIndex((p) => p.id === id);
    await loadPhrase();
    const out = { fresh, aside: library.isAside(id), count: library.reviewedToday("ca-ES") };
    // Queued first, and two silent goes with the second begun before the first is answered.
    library.first = ["a", id, "b"];
    const [one, two] = [go(2), go(3)];
    library.recordAttempt(one);
    library.recordAttempt(two);
    library.updateAttempt({ ...one, scoringFailed: true });
    out.waiting = library.first.join();
    library.updateAttempt({ ...two, scoringFailed: true });
    out.first = library.first.join();
    library.first = [];
    return out;
  }, ids[2]);
  ok(passed.aside && passed.count === 1, `passing a card after a silent go counts, and puts it aside (${JSON.stringify(passed)})`);
  ok(passed.fresh, "a card with only silent goes is still offered as new");
  ok(passed.waiting === "a,b" && passed.first === `a,${ids[2]},b`, `two silent goes in a row still put it back (${passed.first})`);
  await page.evaluate(async () => {
    const { state } = await import("/js/core.js");
    const { library } = await import("/js/store.js");
    library.attempts = [];
    state.index = 0;
    await (await import("/js/drill.js")).loadPhrase();
  });

  // --- 8. The phone can't store the recording.
  await page.evaluate(async () => {
    const { audioStore } = await import("/js/store.js");
    audioStore.putRecording = () => Promise.reject(new DOMException("full", "QuotaExceededError"));
  });
  await page.click("#next");
  await page.waitForTimeout(300);
  await take();
  ok(await until("scored"), "the go still reaches the screen and is scored");
  const kept = await page.evaluate(async (id) => {
    const { library, attemptScore } = await import("/js/store.js");
    return { score: attemptScore(library.attemptsFor(id)[0]), label: document.getElementById("record-label").textContent, toast: document.getElementById("toast").textContent };
  }, ids[1]);
  ok(kept.score === 95, `it is filed with its score (${kept.score})`);
  ok(!/Working/.test(kept.label) && /couldn't keep/.test(kept.toast), `the button is free and the phone says why (${kept.toast})`);

  // --- Two goes at once: the first loses the signal after Azure heard nothing
  // in the second. Only the second is the silent one.
  await page.evaluate(() => {
    const Real = SpeechSDK.SpeechRecognizer;
    let made = 0;
    window.__answers = [];
    window.__recogniser = Real;
    SpeechSDK.SpeechRecognizer = function (config) {
      Real.call(this, config);
      const second = made++ === 1;
      this.recognizeOnceAsync = (heard, failed) =>
        setTimeout(() => {
          window.__answers.push(second ? "second" : "first");
          if (second) heard({ reason: 0, text: "" });
          else failed("Failed to fetch");
        }, second ? 30 : 3000);
    };
  });
  const goesFor = (id) => page.evaluate(async (id) => (await import("/js/store.js")).library.attemptsFor(id).map((a) => ({ id: a.id, at: a.recordedAt, silent: Boolean(a.scoringFailed) })), id);
  const earlier = (await goesFor(ids[1])).map((a) => a.id);
  await take();
  await page.waitForTimeout(500);
  await take();
  await page.waitForTimeout(4500);
  const pair = (await goesFor(ids[1])).filter((a) => !earlier.includes(a.id)).sort((a, b) => a.at.localeCompare(b.at));
  const order = await page.evaluate(() => { SpeechSDK.SpeechRecognizer = window.__recogniser; return window.__answers; });
  ok(order[0] === "second" && order.length > 1, `the second go is answered first (${order.join()})`);
  ok(pair.length === 2 && !pair[0].silent && pair[1].silent, `a go keeps its own answer (${JSON.stringify(pair.map((a) => a.silent))})`);

  // --- The go that reaches level two says so; a silent one after it does not.
  const levelToast = async (once) => {
    await page.evaluate((once) => {
      document.getElementById("toast").textContent = "";
      window.__sdk.once = once;
    }, once);
    await take();
    await page.waitForTimeout(300);
    await until("scored");
    await page.waitForTimeout(100);
    return /Level 2/.test(await page.textContent("#toast"));
  };
  await page.evaluate(async (id) => {
    const { library, RECALL_AFTER } = await import("/js/store.js");
    library.attempts = Array.from({ length: RECALL_AFTER - 1 }, (_, i) => ({ id: `lv${i}`, phraseID: id, recordedAt: new Date(Date.now() - 9000 + i).toISOString(), mode: "listen", words: [{ word: "a", score: 95 }] }));
  }, ids[1]);
  ok(await levelToast("ok"), "the fourth good go announces level two");
  ok(!(await levelToast("nomatch")), "a silent go straight after does not announce it again");

  // --- A phone that stops the write part way: an abort, with no error event.
  const aborted = await page.evaluate(async () => {
    const { audioStore } = await import("/js/store.js");
    const real = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      const request = real.apply(this, args);
      request.onsuccess = () => this.transaction.abort();
      return request;
    };
    const put = audioStore.putRecording("aborted", new Blob(["x"])).then(() => "kept", () => "refused");
    const answer = await Promise.race([put, new Promise((r) => setTimeout(() => r("never answers"), 1500))]);
    IDBObjectStore.prototype.put = real;
    return answer;
  });
  ok(aborted === "refused", `a stopped write is reported (${aborted})`);

  await done(browser, errors);
})().catch((error) => {
  console.log(`  FAIL ${error.stack}`);
  console.log("drill-fixes: crashed");
  process.exit(1);
});
