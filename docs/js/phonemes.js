// Plain-English pronunciation cues for word drill-downs.
//
// Azure returns named phoneme symbols for some locales (es-ES, it-IT), while
// for Catalan (`ca-ES`) its phonemes array carries scores only, numbered left
// to right. So we map named symbols when Azure supplies them AND scan the
// word's spelling for high-friction sounds so the learner always gets actionable
// mouth/tongue cues instead of bare numbers or IPA codes.

const PHONEME_HINTS = {
  // Consonants (IPA + common SAPI/UPS aliases)
  "ɲ": "ny — press the middle of the tongue to the palate, like 'ni' in onion",
  "ny": "ny — press the middle of the tongue to the palate, like 'ni' in onion",
  "ʎ": "ll — palatal l-y glide, tongue middle pressed up (not a plain 'y')",
  "lh": "ll — palatal l-y glide, tongue middle pressed up",
  "ɾ": "single r — one crisp tongue tap behind top teeth, like 'tt' in American butter",
  "dx": "single r — one crisp tongue tap behind top teeth",
  "r": "r — a single tap between vowels, a full roll at the start of a word or after n, l, s",
  "rr": "trilled rr — keep the tongue tip relaxed so airflow rolls it",
  "θ": "c/z — place tongue tip lightly against top teeth, like 'th' in think",
  "th": "c/z — place tongue tip lightly against top teeth, like 'th' in think",
  "ð": "soft d — tongue near teeth with gentle airflow, like 'th' in this",
  "dh": "soft d — tongue near teeth with gentle airflow, like 'th' in this",
  "β": "soft b/v — lips come close without shutting completely",
  "ɣ": "soft g — back of the tongue nears the soft palate without stopping airflow",
  "x": "j / ge / gi — throaty friction at the back of the mouth, like 'ch' in loch",
  "tʃ": "tx / ch — crisp 'ch' as in church",
  "ch": "tx / ch — crisp 'ch' as in church",
  "dʒ": "tg / tj / g+e,i — voiced 'j' as in judge",
  "jh": "tg / tj / g+e,i — voiced 'j' as in judge",
  "ʃ": "x / ix — soft 'sh' as in shoe",
  "sh": "x / ix — soft 'sh' as in shoe",
  "ʒ": "j / ge / gi — soft 'zh' as in measure (no 'd' burst in front)",
  "zh": "j / ge / gi — soft 'zh' as in measure",
  "z": "z — voiced buzz like 'z' in zoo (never hiss like 's')",
  "ts": "zz / ts — crisp 'ts' as in cats",
  "dz": "zz / dz — voiced 'dz' as in pads",
  "ŋ": "ng — nasal back-of-tongue 'ng' as in sing",
  "ng": "ng — nasal back-of-tongue 'ng' as in sing",
  // Vowels
  "ə": "schwa — completely relaxed neutral 'uh', like 'a' in about",
  "ax": "schwa — completely relaxed neutral 'uh', like 'a' in about",
  "ɛ": "open e — jaw drops slightly more than 'e' in bed",
  "eh": "open e — like 'e' in bed",
  "e": "close e — tense lips, higher than English 'eh' with no 'ay' glide",
  "ɔ": "open o — round lips, open like 'aw' in saw (no 'oh' glide)",
  "ao": "open o — round lips, open like 'aw' in saw",
  "o": "close o — tight rounded lips, pure vowel with no 'w' tail",
  "u": "pure u — tight rounded lips as in food, no glide",
  "i": "pure i — high tight 'ee' as in see",
};

/* Central Catalan, judged from the spelling — `ca-ES` scores carry no
   phoneme names. Order is priority: soundHints keeps the first three that
   match. Where a rule has common exceptions they are listed, not guessed:
   the final -r is the one that bit (it was "silent" on per, mar, cor, amor). */
const V = "[aeiouàèéíòóúïü]";
const re = (source) => new RegExp(source, "i");

// Final r is said in these; in infinitives (parlar, fer, dir) and in most
// -er / -or words (primer, carrer, senyor, color, calor) it is silent.
// Checked against Wiktionary's Central Catalan IPA, December 2026 — not by a
// native speaker. clar, ahir and major were here from memory and are silent.
const R_SAID = new Set([
  "per", "mar", "cor", "amor", "favor", "or", "bar", "mur", "pur",
  "car", "tresor", "humor", "motor", "terror", "error", "honor", "interior",
  "exterior", "anterior", "posterior", "superior", "inferior", "menor", "sabor", "valor",
  "radar", "cuir", "èter", "càncer", "màster", "làser", "súper",
]);
// The little words that never take stress: article, preposition, conjunction,
// weak pronoun. Each is said with a schwa or a u and leans on its neighbour.
const LITTLE_WORDS = new Set([
  "el", "els", "la", "les", "en", "de", "del", "dels", "que", "em", "et", "es",
  "ens", "me", "te", "se", "ne", "amb",
]);
// Little words whose vowel is not a schwa: o goes to u, i stays i.
const LITTLE_U_I = new Set(["ho", "lo", "hi", "li", "us"]);

/* One x, one cue. After i it is 'sh' and the i fades (caixa); at the start
   or after a consonant 'sh' (xocolata, panxa); ex- before a vowel 'gz'
   (exemple, èxit); otherwise, between vowels or before a consonant, 'ks'
   (taxi, màxim, explicar). */
function xCue(word) {
  if (!/x/i.test(word)) return null;
  if (re(V + "ix").test(word)) return "-ix- after a vowel — just 'sh', the i barely there (caixa ≈ CA-shə)";
  if (/tx/i.test(word) && !/^x|[^taeiouàèéíòóúïü]x/i.test(word)) return null; // tx has its own cue
  if (/^x|[^taeiouàèéíòóúïü]x/i.test(word)) return "x — 'sh' as in shoe (xocolata, panxa)";
  if (re("^[eè]x" + V).test(word)) return "ex before a vowel — 'gz' as in exam (exemple ≈ əg-ZEM-plə)";
  return "x — 'ks' as in taxi";
}

const CATALAN_SPELLING = [
  [(w) => LITTLE_WORDS.has(w.toLowerCase()),
    "little unstressed word (article, preposition, pronoun) — the vowel goes to a relaxed 'uh' (el ≈ əl, de ≈ də, que ≈ kə); run it into the next word"],
  [(w) => LITTLE_U_I.has(w.toLowerCase()),
    "little unstressed pronoun — short and leaning on the verb; o is said 'u' (ho ≈ u), i stays a clear 'ee' (hi, li)"],
  [(w) => R_SAID.has(w.toLowerCase()),
    "final -r — said here: a full, firm r at the end, not dropped"],
  [(w) => !R_SAID.has(w.toLowerCase()) && (/[aeiouàèéíòóúïü].*(ar|er|ir|or|ur)$/i.test(w) || /^(fer|dir|dur|ser|clar|flor)$/i.test(w)),
    "final -r — silent here (infinitives and most -er / -or words): parlar ≈ pər-LA, keep the stress on that last vowel"],
  [re("l·l"), "l·l — a double, held 'l' (col·legi ≈ col-legi), never a 'y'"],
  [re("ll"), "ll — tongue blade pressed to the roof of the mouth, like 'lli' in million"],
  [re("ny"), "ny — nasal 'ny' as in canyon"],
  [re("tx|[^i]ig$"), "tx / final -ig — crisp 'ch' as in church (maig ≈ match)"],
  [xCue, null],
  [re("t[gj]|dj"), "tg / tj — voiced 'j' as in judge (metge ≈ MED-jə)"],
  [re("(?<![td])j|(?<![td])g(?=[eéèiíï])"), "j / ge / gi — soft 'zh' as in measure, no 'd' in front"],
  [re("ç|ss"), "ç / ss — crisp voiceless 's' as in hiss"],
  [re(V + "s" + V), "single s between vowels — voiced 'z' as in zoo (casa ≈ CA-zə)"],
  [re("z"), "z — voiced 'z' as in zoo, never 's'"],
  [re("^r|rr|[nls]r"), "rr / initial r — a full trill of the tongue tip"],
  [re(V + "r" + V), "single r between vowels — one quick tap, like 'tt' in American butter"],
  [re("v"), "v — a soft 'b' in Central Catalan: both lips, not teeth"],
  [re("[qg]u(?=[eéèiíï])"), "qu / gu before e or i — hard 'k' / 'g', the u silent (qü / gü say it)"],
  [re("[nl]t$"), "final -nt / -lt — the t is dropped (cantant ≈ can-TAN)"],
  [re("^h"), "initial h — silent"],
  [re("l$"), "final l — 'dark' l, back of the tongue raised, like 'll' in full"],
  [re("è"), "è — open 'eh', drop the jaw a little"],
  [re("ò"), "ò — open 'aw', rounded and open"],
  [re(V + ".*[^àáéíóú](a|e|es)$"), "unstressed final -a / -e — a relaxed 'uh' (casa ≈ CA-zə, pare ≈ PA-rə)"],
  [re(V + ".*[^àáéíóúò]o$"), "unstressed final -o — closes to 'u' (metro ≈ ME-tru)"],
];

const SPANISH_SPELLING = [
  [/ñ/i, "ñ — nasal 'ny' as in canyon"],
  [/ll/i, "ll — smooth 'y' glide as in yes"],
  [/j|g(?=[eéií])/i, "j / ge / gi — throaty 'h' from the back of the palate (as in loch)"],
  [/^r|rr|[nls]r/i, "rr / initial r — rolled tongue-tip trill"],
  [/v|^b|[mn]b/i, "b / v — one sound: a full 'b' at the start or after m / n, soft (lips barely touch) between vowels"],
  [/d$|[aeiouáéíóú]d[aeiouáéíóú]/i, "d between vowels or at the end — soft, like 'th' in this"],
  [/[aeiouáéíóú]r[aeiouáéíóú]/i, "single r between vowels — one quick tongue tap (like 'tt' in American butter)"],
  [/z|c(?=[eéií])/i, "z / ce / ci — soft 'th' as in think (Spain)"],
  [/qu(?=[eéií])/i, "qu — crisp 'k' (no puff of air), silent 'u'"],
  [/^h/i, "initial h — completely silent"],
];

const ITALIAN_SPELLING = [
  [/gn/i, "gn — nasal 'ny' as in canyon"],
  [/gl(?=[iì])/i, "gli — palatal tongue-blade 'ly' as in million"],
  [/sc(?=[eéiì])/i, "sce / sci — soft 'sh' as in shoe"],
  [/(?<!s)c(?=[eéiì])/i, "ce / ci — crisp 'ch' as in church"],
  [/(?<![gns])g(?=[eéiì])/i, "ge / gi — 'j' as in judge"],
  [/ch(?=[eéiì])|gh(?=[eéiì])/i, "ch / gh before e or i — hard 'k' / 'g'"],
  [/([bcdfglmnpqrstvz])\1/i, "double consonant — hold the consonant a beat longer before releasing"],
  [/z/i, "z — sharp 'ts' (cats) or voiced 'dz' (pads)"],
];

const SPELLING_RULES = {
  "ca-ES": CATALAN_SPELLING,
  "es-ES": SPANISH_SPELLING,
  "it-IT": ITALIAN_SPELLING,
};

/** Build plain-English articulatory cues for a word chip's phoneme panel. */
export function soundHints(wordText, phonemes = [], language = "ca-ES") {
  const named = (phonemes ?? []).filter((p) => p?.phoneme);
  const hints = [];
  const seen = new Set();
  const push = (hint) => {
    if (!hint || seen.has(hint) || hints.length >= 3) return;
    seen.add(hint);
    hints.push(hint);
  };

  if (named.length) {
    // Weakest named phonemes first so the lowest score drives the coaching note.
    const ordered = [...named].sort((a, b) => (a.score ?? 100) - (b.score ?? 100));
    for (const item of ordered) {
      const key = String(item.phoneme).trim();
      push(PHONEME_HINTS[key] ?? PHONEME_HINTS[key.toLowerCase()]);
    }
  }

  const clean = String(wordText ?? "").replace(/^[^\p{L}\p{N}'·]+|[^\p{L}\p{N}'·]+$/gu, "");
  for (const [pattern, cue] of SPELLING_RULES[language] ?? []) {
    const hit = typeof pattern === "function" ? pattern(clean) : pattern.test(clean);
    // A function may return the cue itself, when one spelling has several.
    if (hit) push(typeof hit === "string" ? hit : cue);
  }

  return {
    hasNamed: named.length > 0,
    hints,
  };
}
