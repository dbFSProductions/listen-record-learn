#!/usr/bin/env node
/* /quick-phrase and /quick-notes — Real life's two calls — asserted against
 * the real Worker with `globalThis.fetch` stubbed. No key, no network.
 *
 *     node worker/tools/quick-test.mjs
 *
 * What matters: the phrase call leads with the fast model and asks for two
 * fields only; the notes call leads with the main model and is told the
 * phrase is fixed; and /complete-card is not touched by either (card-test.mjs
 * holds that against main with BEFORE set).
 */
import worker from "../src/index.js";

let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => {
  if (cond) { pass++; console.log(`  ok   ${name}`); }
  else { fail++; console.log(`  FAIL ${name}${extra ? "  <- " + extra : ""}`); }
};

const ENV = {
  APP_PASSCODE: "letmein",
  GEMINI_API_KEY: "k",
  ALLOWED_ORIGINS: "http://localhost:8765",
  AI_RATE_LIMITER: { limit: async () => ({ success: true }) },
};

function stub(answers) {
  const sent = [];
  globalThis.fetch = async (url, opts = {}) => {
    const body = JSON.parse(opts.body ?? "{}");
    sent.push({ url: String(url), body });
    const next = typeof answers === "function" ? answers(body, sent.length) : answers;
    if (next instanceof Response) return next;
    return new Response(
      JSON.stringify({ steps: [{ type: "model_output", content: [{ type: "text", text: JSON.stringify(next) }] }] }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  };
  return sent;
}

const post = (path, body) =>
  worker.fetch(new Request(`https://w.example${path}`, {
    method: "POST",
    headers: { Authorization: "Bearer letmein", "Content-Type": "application/json", Origin: "http://localhost:8765" },
    body: JSON.stringify(body),
  }), ENV, {});

const ASK = { ask: "how do I ask if they have my medicine", situation: "the pharmacy", languageCode: "ca-ES", languageName: "Catalan" };

console.log("\n/quick-phrase");
{
  const sent = stub({ text: " Té el meu medicament? ", translation: "Do you have my medicine?" });
  const res = await post("/quick-phrase", ASK);
  const out = await res.json();
  ok("answers 200", res.status === 200, `${res.status} ${JSON.stringify(out)}`);
  ok("returns the phrase, trimmed", out.text === "Té el meu medicament?");
  ok("returns the translation", out.translation === "Do you have my medicine?");
  ok("returns nothing else of the card", !("focusNote" in out) && !("usageNote" in out));
  ok("leads with the fast model", sent[0].body.model === "gemini-3.5-flash-lite", sent[0].body.model);
  ok("says it answered first time", out.model === "gemini-3.5-flash-lite" && out.models === 1);
  const schema = sent[0].body.response_format?.schema;
  ok("asks for two fields only", JSON.stringify(Object.keys(schema.properties)) === '["text","translation"]');
  ok("the prompt carries the line and the place", sent[0].body.input.includes(ASK.ask) && sent[0].body.input.includes("the pharmacy"));
  ok("thinking stays low", sent[0].body.generation_config?.thinking_level === "low");
}
{
  const sent = stub({ text: "Hola", translation: "Hi" });
  await post("/quick-phrase", { ...ASK, situation: "" });
  ok("no place: no paragraph about it", !sent[0].body.input.includes("told you where they are"));
}
{
  const sent = stub((body, n) => n === 1
    ? new Response(JSON.stringify({ error: { message: "quota" } }), { status: 429 })
    : { text: "Hola", translation: "Hi" });
  const out = await (await post("/quick-phrase", ASK)).json();
  ok("a refused fast model falls back to the main one", sent[1]?.body.model === "gemini-3.6-flash" && out.models === 2, JSON.stringify(out));
}
{
  stub({ text: "", translation: "Hi" });
  const res = await post("/quick-phrase", ASK);
  ok("an empty phrase is an error, not a blank card", res.status >= 400);
}
{
  stub({ text: "x", translation: "y" });
  const res = await post("/quick-phrase", { ...ASK, ask: "  " });
  ok("an empty ask is refused with 400", res.status === 400);
}

console.log("\n/quick-notes");
{
  const NOTES = { situation: "At the pharmacy counter.", usageNote: "Polite, neutral.", focusNote: "medicament: four syllables." };
  const sent = stub(NOTES);
  const res = await post("/quick-notes", {
    text: "Té el meu medicament?", translation: "Do you have my medicine?",
    ask: ASK.ask, where: "the pharmacy", languageCode: "ca-ES", languageName: "Catalan",
  });
  const out = await res.json();
  ok("answers 200", res.status === 200, `${res.status} ${JSON.stringify(out)}`);
  ok("returns the three notes", out.situation === NOTES.situation && out.usageNote === NOTES.usageNote && out.focusNote === NOTES.focusNote);
  ok("does not return a phrase to replace the one on screen", !("text" in out));
  ok("leads with the main model", sent[0].body.model === "gemini-3.6-flash", sent[0].body.model);
  ok("tells the model the phrase is fixed", /fixed — do not rewrite it/.test(sent[0].body.input));
  ok("carries the phrase and the place", sent[0].body.input.includes("Té el meu medicament?") && sent[0].body.input.includes("the pharmacy"));
  ok("keeps the focusNote accuracy rule", sent[0].body.input.includes("count the syllables before stating a number"));
}
{
  stub({ situation: "a", usageNote: "b", focusNote: "c" });
  const res = await post("/quick-notes", { text: "", languageCode: "ca-ES", languageName: "Catalan" });
  ok("no phrase is refused with 400", res.status === 400);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
