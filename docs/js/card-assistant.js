// Client for the small Cloudflare Worker that keeps the Gemini key off-device.

import { aiLog } from "./store.js";

function baseURL(settings) {
  return settings.assistantEndpoint.trim().replace(/\/+$/, "");
}

/* Every call goes through here, which makes it the one place worth timing.

   Two numbers, not one: `ms` is the whole round trip as the phone experienced
   it, and the Worker's own `ms` is how long Gemini took. The gap between them
   is network and Cloudflare, and separating the two is the difference between
   "the assistant is slow" and knowing whether to change the model or the
   connection. `models` says whether the first model asked was the one that
   answered — a call that fell back is slow for a reason no prompt change will
   fix. */
async function request(path, settings, options = {}) {
  if (!settings.hasAssistant) {
    throw new Error("Add the card assistant address and passcode in Settings first.");
  }

  const started = Date.now();
  let response;
  try {
    response = await fetch(`${baseURL(settings)}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${settings.assistantPasscode.trim()}`,
        ...options.headers,
      },
      // The Worker budgets 60s across its retries and its fallback model, so it
      // answers first with a real reason. This deadline is the backstop: without
      // it a stalled request leaves the button spinning forever with no retry.
      signal: AbortSignal.timeout?.(70_000),
    });
  } catch (error) {
    const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
    aiLog.record({ path, ms: Date.now() - started, ok: false, note: timedOut ? "timed out" : "unreachable" });
    if (timedOut) {
      throw new Error("The card assistant took too long to answer. Try again.");
    }
    throw new Error("Couldn't reach the card assistant. Check its address and your connection.");
  }

  const payload = await response.json().catch(() => ({}));
  aiLog.record({
    path,
    ms: Date.now() - started,
    workerMs: typeof payload.ms === "number" ? payload.ms : null,
    model: typeof payload.model === "string" ? payload.model : null,
    // Anything past the first model in the chain means the one before it failed.
    fellBack: typeof payload.models === "number" && payload.models > 1,
    ok: response.ok,
    note: response.ok ? "" : `HTTP ${response.status}`,
  });
  if (!response.ok) {
    /* The status rides along so a caller can tell "this Worker has no such
       endpoint yet" (404) from a real failure — see Real life's ask. */
    throw Object.assign(new Error(payload.error || `Card assistant returned ${response.status}.`), { status: response.status });
  }
  return payload;
}

/* How much of each typed field the Worker reads (`MESSAGE_CHARS`,
   `BOOK_CHARS`, `DRAFT_CHARS` and the 1000 of /quick-phrase in
   worker/src/index.js). It cuts anything longer without saying, so the app
   says it first (v183) — see `limitField` in core.js. Keep in step. */
export const WORKER_LIMITS = { message: 2500, book: 4000, draft: 800, ask: 1000 };

export const cardAssistant = {
  test(settings) {
    return request("/health", settings, { method: "GET" });
  },

  complete(draft, settings) {
    return request("/complete-card", settings, {
      method: "POST",
      body: JSON.stringify(draft),
    });
  },

  /* Real life's two calls: the phrase alone on the fast model, then its notes
     on the main one while the phrase is already on screen. See the Worker's
     QUICK_PHRASE_SCHEMA comment. */
  quickPhrase(ask, settings) {
    return request("/quick-phrase", settings, { method: "POST", body: JSON.stringify(ask) });
  },

  quickNotes(card, settings) {
    return request("/quick-notes", settings, { method: "POST", body: JSON.stringify(card) });
  },

  /* Replies are a separate call on purpose: card generation has to stay the
     small fast one. See the Worker's REPLIES_SCHEMA comment. */
  replies(card, settings) {
    return request("/replies", settings, {
      method: "POST",
      body: JSON.stringify(card),
    });
  },

  /* The About me interview. Two calls, one conversation: /interview asks the
     next English question, /about-cards turns the whole transcript into
     phrases. Split for the same reason replies are split off card generation —
     writing five cards is the big slow call, and asking one question is not,
     so they must be able to fail separately. */
  interview(payload, settings) {
    return request("/interview", settings, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  aboutCards(payload, settings) {
    return request("/about-cards", settings, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  /* The keyword picture, drawn. The biggest and slowest thing the Worker
     makes, and the only one that comes back as bytes rather than words —
     which is exactly why it is an endpoint of its own rather than a field on
     something else. See what replies did to /complete-card. The endpoint has
     been live since Deb-o-lingo's Palabras unit shipped; this is the first
     call to it from here. */
  picture(payload, settings) {
    return request("/picture", settings, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  /* A received message, read for the learner rather than translated at them:
     a gloss per word so they can read it with a tap where they are stuck, the
     translation for after they have written what they think it says, and the
     phrases worth keeping. The biggest structured output after /about-cards,
     so it is an endpoint of its own with the batch budget — see the Worker. */
  readMessage(payload, settings) {
    return request("/message", settings, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  /* The learner's own reply to that message, turned into what a native would
     send, with a note on what changed. Written first, corrected second — the
     order is the whole of the learning. */
  messageReply(payload, settings) {
    return request("/message-reply", settings, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  /* One turn of a rehearsal conversation: the partner's next line, its
     English, the correction of what you just said, and a hint at what to say
     back. One call for all four because each is a line long and a second
     round trip on every turn is a conversation nobody has. */
  converse(payload, settings) {
    return request("/converse", settings, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  /* A story written for the learner at their level — a message the app wrote,
     with the same glossary and keep list plus a title and three questions. */
  story(payload, settings) {
    return request("/story", settings, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  /* Three multiple-choice questions on a text the learner has just read — a
     page of a book, an article — in the language, with the English of each
     question and the right option's index. Its own endpoint rather than a
     field on /message, for the reason replies are not on /complete-card:
     the gloss is the big call, and this is a small one that fails on its
     own. Deb-o-lingo and Mum-o-lingo have no client for it. */
  quiz(payload, settings) {
    return request("/quiz", settings, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  /* Six to eight sentences from a page of a book, cut into chunks with
     decoys, for Build before reading the page. Its own endpoint on the
     quiz's argument; the app caches the answer on the page's gloss. */
  bookBuild(payload, settings) {
    return request("/book-build", settings, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  /* One of the two feeds the reader page shows, parsed by the Worker from the
     broadcaster's RSS. No model behind it, but the same passcode. */
  feed(source, settings) {
    return request("/feed", settings, {
      method: "POST",
      body: JSON.stringify({ source }),
    });
  },

  /* A phrase, said out loud, when the chosen voice is one the Worker speaks
     rather than one Azure does. The only call here that comes back as bytes
     besides the drawing, and an endpoint of its own for the same reason —
     though note that unlike every other call on this client it is *not* an AI
     call in the sense the timings panel means: no Gemini key is involved, and
     it has its own share of the rate limit on the Worker. It is still timed
     through `request`, because "why is Listen slow?" is exactly the question
     that panel exists to answer. */
  speak(payload, settings) {
    return request("/speak", settings, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  chat(payload, settings) {
    return request("/chat", settings, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};
