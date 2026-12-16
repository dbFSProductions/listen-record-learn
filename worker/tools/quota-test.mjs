#!/usr/bin/env node
/* What a Gemini 429 becomes on the phone, asserted against the real Worker
 * through /interview — Mum-o-lingo's Sobre mí, where a per-minute limit was
 * reported as "the free-tier allowance … is used up for today" (December 2026).
 *
 * The bodies are shaped the way Google's API documents a RESOURCE_EXHAUSTED:
 * a message naming the metric and "Please retry in Ns.", and `details` with a
 * QuotaFailure (quotaId) and a RetryInfo (retryDelay). No key here has seen a
 * real one since; if Google moves these, `quotaInfo` is the fix.
 *
 *     node worker/tools/quota-test.mjs
 */
import worker from "../src/index.js";

let pass = 0, fail = 0;
const say = typeof print === "function" ? print : console.log;
const ok = (name, cond, extra = "") => {
  if (cond) { pass++; say(`  ok   ${name}`); }
  else { fail++; say(`  FAIL ${name}${extra ? "  <- " + extra : ""}`); }
};

const ENV = {
  APP_PASSCODE: "letmein",
  GEMINI_API_KEY: "fake",
  ALLOWED_ORIGINS: "http://localhost:8765",
  AI_RATE_LIMITER: { limit: async () => ({ success: true }) },
  GEMINI_MODEL: "big-model",
  GEMINI_FALLBACK_MODEL: "small-model",
  GEMINI_FAST_MODEL: "small-model",
};
const INTERVIEW = { languageCode: "es-ES", languageName: "Spanish (Spain)", history: [{ role: "learner", text: "I live in Bristol." }], existing: [] };
const req = () => new Request("https://w.example/interview", {
  method: "POST",
  headers: { Authorization: "Bearer letmein", "Content-Type": "application/json", Origin: "http://localhost:8765" },
  body: JSON.stringify(INTERVIEW),
});
const jsonRes = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json" } });
function stub(handler) {
  const calls = [];
  globalThis.fetch = async (url, opts = {}) => {
    const body = JSON.parse(opts.body || "{}");
    calls.push(body.model);
    return handler(body.model, calls.length);
  };
  return calls;
}
const google429 = (metric, quotaId, retry) => jsonRes({
  error: {
    code: 429,
    status: "RESOURCE_EXHAUSTED",
    message: `You exceeded your current quota, please check your plan and billing details.\n* Quota exceeded for metric: generativelanguage.googleapis.com/${metric}, limit: 250000, model: x\nPlease retry in ${retry}s.`,
    details: [
      { "@type": "type.googleapis.com/google.rpc.QuotaFailure", violations: [{ quotaMetric: `generativelanguage.googleapis.com/${metric}`, quotaId }] },
      { "@type": "type.googleapis.com/google.rpc.RetryInfo", retryDelay: `${Math.round(retry)}s` },
    ],
  },
}, 429);
const answer = jsonRes({ outputs: [{ type: "text", text: "Where do you live?" }], steps: [{ type: "model_output", content: [{ type: "text", text: "Where do you live?" }] }] });

async function run(handler) {
  const calls = stub(handler);
  const res = await worker.fetch(req(), ENV, {});
  return { calls, status: res.status, body: await res.json() };
}

say("\nA per-minute token limit is not the day's allowance");
{
  const r = await run(() => google429("generate_content_free_tier_input_token_count", "GenerateContentInputTokensPerModelPerMinute-FreeTier", 33.6));
  ok("429 still", r.status === 429, String(r.status));
  ok("says per-minute token limit", /per-minute token limit/.test(r.body.error), r.body.error);
  ok("says how long to wait", /Try again in 34 seconds/.test(r.body.error), r.body.error);
  ok("does not say used up for today", !/for today|midnight/.test(r.body.error), r.body.error);
  ok("names the model refused first", /First tried: small-model \(per-minute token limit\)/.test(r.body.error), r.body.error);
  ok("both models were tried", r.calls.join() === "small-model,big-model", r.calls.join());
}

say("\nPer-minute requests, read from the retry delay alone");
{
  const r = await run(() => jsonRes({ error: { message: "Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 15\nPlease retry in 12.2s." } }, 429));
  ok("per-minute request limit", /per-minute request limit \(free tier\)/.test(r.body.error) && /13 seconds/.test(r.body.error), r.body.error);
}

say("\nThe daily allowance still says so");
{
  const r = await run(() => google429("generate_content_free_tier_requests", "GenerateRequestsPerDayPerProjectPerModel-FreeTier", 3600));
  ok("daily, midnight Pacific", /daily allowance for big-model is used up/.test(r.body.error) && /midnight Pacific/.test(r.body.error), r.body.error);
}

say("\nOne model limited, the other answers");
{
  const r = await run((model) => model === "small-model"
    ? google429("generate_content_free_tier_requests", "GenerateRequestsPerMinutePerProjectPerModel-FreeTier", 20)
    : answer);
  ok("the fallback's answer comes through", r.status === 200 && r.body.reply === "Where do you live?", `${r.status} ${JSON.stringify(r.body).slice(0, 120)}`);
}

say("\nMixed: small model per-minute, big model daily");
{
  const r = await run((model) => model === "small-model"
    ? google429("generate_content_free_tier_requests", "GenerateRequestsPerMinutePerProjectPerModel-FreeTier", 20)
    : google429("generate_content_free_tier_requests", "GenerateRequestsPerDayPerProjectPerModel-FreeTier", 40000));
  ok("the last model's reason, the first's after it",
     /daily allowance for big-model/.test(r.body.error) && /First tried: small-model \(per-minute request limit\)/.test(r.body.error), r.body.error);
}

say("\nlimit: 0 still names the plan");
{
  const r = await run(() => jsonRes({ error: { message: "Quota exceeded for metric: x, limit: 0\nPlease retry in 10s." } }, 429));
  ok("billing, not a wait", /isn't in this key's plan/.test(r.body.error) && !/per-minute/.test(r.body.error.split("First tried")[0]), r.body.error);
}

say(`\n${pass} passed, ${fail} failed`);
if (fail) throw new Error(`${fail} failing assertions`);
