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
  "r": "trilled rr — keep the tongue tip relaxed so airflow rolls it",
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

const CATALAN_SPELLING = [
  [/^(em|et|es|el|els|en|se|me|te|ne)$/i, "weak pronoun — short relaxed 'uh' vowel (əm / əs / əl), lean it straight onto the verb"],
  [/l·l/i, "l·l — pronounce a clear held 'l' (don't flatten it into 'y')"],
  [/ll/i, "ll — press the tongue blade up against the roof of the mouth ('ly' in million)"],
  [/ny/i, "ny — nasal 'ny' as in canyon / onion"],
  [/tx|ig$/i, "tx / -ig — crisp 'ch' as in church"],
  [/ix/i, "ix — soft 'sh' as in shoe (the 'i' glides smoothly into 'sh')"],
  [/^(?!ex[aeiouàèéíòóúïü])x/i, "initial x — usually sounds like 'sh' in shoe"],
  [/t[gj]|dj/i, "tg / tj — voiced 'j' as in judge"],
  [/j|g(?=[eéiíèï])/i, "j / ge / gi — soft 'zh' as in measure (keep airflow continuous)"],
  [/ç|ss/i, "ç / ss — crisp voiceless 's' as in hiss"],
  [/[aeiouàèéíòóúïü]s[aeiouàèéíòóúïü]/i, "single s between vowels — voiced 'z' buzz as in zoo"],
  [/[qg]u(?=[eéiíèï])/i, "qu / gu before e or i — hard 'k'/'g' with silent 'u'"],
  [/[bcdfghjklmnpqrstvwxyz][aeiouàèéíòóúïü]r$/i, "final -r — silent at word end in most words; hold stress on the vowel before it"],
  [/[aeiouàèéíòóúïü].*[^à]a$/i, "unstressed final -a — relaxes to a soft 'uh' sound in Central Catalan"],
  [/è/i, "è — open 'eh' (drop the jaw slightly)"],
  [/ò/i, "ò — open 'aw' (rounded, open jaw)"],
];

const SPANISH_SPELLING = [
  [/ñ/i, "ñ — nasal 'ny' as in canyon"],
  [/ll/i, "ll — smooth 'y' glide as in yes"],
  [/j|g(?=[eéií])/i, "j / ge / gi — throaty 'h' from the back of the palate (as in loch)"],
  [/^r|rr/i, "rr / initial r — rolled tongue-tip trill"],
  [/[aeiouáéíóú]r[aeiouáéíóú]/i, "single r between vowels — one quick tongue tap (like 'tt' in American butter)"],
  [/z|c(?=[eéií])/i, "z / ce / ci — soft 'th' as in think (Spain)"],
  [/qu(?=[eéií])/i, "qu — crisp 'k' (no puff of air), silent 'u'"],
  [/^h/i, "initial h — completely silent"],
];

const ITALIAN_SPELLING = [
  [/gn/i, "gn — nasal 'ny' as in canyon"],
  [/gl(?=[iì])/i, "gli — palatal tongue-blade 'ly' as in million"],
  [/sc(?=[eéiì])/i, "sce / sci — soft 'sh' as in shoe"],
  [/c(?=[eéiì])/i, "ce / ci — crisp 'ch' as in church"],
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
    if (pattern.test(clean)) push(cue);
  }

  return {
    hasNamed: named.length > 0,
    hints,
  };
}
