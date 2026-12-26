import type { Person, Source, ValidationIssue } from "./types";

/** True when a string is present and not just whitespace. */
export function has(s: string | undefined | null): s is string {
  return typeof s === "string" && s.trim().length > 0;
}

/** Trim and collapse internal whitespace. */
export function clean(s: string): string {
  return s.trim().replace(/\s+/g, " ");
}

/** Join non-empty pieces with a separator. */
export function joinParts(parts: Array<string | undefined>, sep: string): string {
  return parts.filter((p): p is string => has(p)).map(clean).join(sep);
}

/**
 * Ensure a string ends with a sentence-final period (treating ?/! and a
 * closing period as already-terminal). Used to terminate bibliography entries.
 * Trailing quotes / parens are respected so we don't produce `)..`.
 */
export function ensurePeriod(s: string): string {
  const t = s.trimEnd();
  if (t.length === 0) return t;
  if (/[.?!]$/.test(t)) return t;
  // Allow a closing quote or paren before the period: `... World.”`
  return t + ".";
}

const SMALL_WORDS = new Set([
  "a", "an", "and", "as", "at", "but", "by", "for", "from", "if", "in",
  "into", "nor", "of", "off", "on", "onto", "or", "over", "per", "so",
  "the", "to", "up", "via", "with", "yet",
]);

/**
 * Title Case for English titles (MLA / Chicago headline style):
 * capitalize the first and last word and every "major" word; lowercase
 * short articles/conjunctions/prepositions when interior. Words that already
 * contain an interior capital (e.g. "iPhone", "McKinsey") are left untouched.
 */
export function titleCase(input: string): string {
  const words = clean(input).split(" ");
  const headline = looksLikeHeadlineCase(words);
  return words
    .map((word, i) => {
      if (word.length === 0) return word;
      // Preserve intentional internal capitals / acronyms.
      if (hasInteriorCapital(word)) return word;
      if (/\d[A-Z]/.test(word)) return word;
      if (isGreekSymbol(word)) return capFirst(word);
      const isEdge =
        i === 0 ||
        i === words.length - 1 ||
        /[:?!,—–;"”')\]’]$/.test(word);
      const lower = word.toLowerCase();
      const prev = words[i - 1] ?? "";
      const afterColon = i > 0 && /:$/.test(prev);
      const afterSoftBreak = i > 0 && /[.!?—–]$/.test(prev);
      const isAfterBreak = afterColon;
      if (isDesignationA(words, i)) return word.replace(wordCore(word), "A");
      if (wordCore(word).toLowerCase() === "v" && /\./.test(word)) return word;
      if (isCapitalInitialToken(word)) {
        return word.replace(/\p{L}/u, (ch) => ch.toUpperCase());
      }
      if (/^eds?\.\)?$/i.test(word)) return word;
      if (startsWithQuoteOrParen(word)) return capFirst(word);
      if (afterSoftBreak && !tokenHasDigit(word) && TITLE_SMALL.has(wordCore(lower))) {
        return word;
      }
      if (
        !isEdge &&
        !isAfterBreak &&
        NAME_PARTICLES.has(wordCore(lower)) &&
        wordCore(word) === wordCore(word).toLowerCase() &&
        nameFollows(words, i)
      ) {
        return lower;
      }
      if (
        headline &&
        !isEdge &&
        !isAfterBreak &&
        TYPED_CASE_SMALL.has(wordCore(lower))
      ) {
        return word;
      }
      if (
        !tokenHasDigit(word) &&
        !isEdge &&
        !isAfterBreak &&
        ADJECTIVE_SMALL.has(wordCore(lower)) &&
        nextWordIsMajor(words, i)
      ) {
        return capFirst(lower);
      }
      if (
        !tokenHasDigit(word) &&
        !isEdge &&
        !isAfterBreak &&
        TITLE_SMALL.has(wordCore(lower))
      ) {
        if (SMALL_WORDS.has(wordCore(lower)) || headline) return lower;
        return capFirst(lower);
      }
      if (
        !isEdge &&
        !isAfterBreak &&
        isAccentedSingleLetter(word) &&
        word === word.toLowerCase()
      ) {
        return word;
      }
      return capFirst(lower);
    })
    .join(" ");
}

function lettersOf(word: string): string[] {
  return [...word].filter((ch) => /\p{L}/u.test(ch));
}

function wordCore(word: string): string {
  return word.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "");
}

function tokenHasDigit(word: string): boolean {
  return /\d/.test(word);
}

function hasInteriorCapital(word: string): boolean {
  const letters = lettersOf(word);
  return letters.slice(1).some((ch) => ch !== ch.toLowerCase() && ch === ch.toUpperCase());
}

function hasIntentionalInteriorCapital(word: string): boolean {
  return splitHyphenParts(word).some((part) => hasInteriorCapital(part));
}

function isAcronym(core: string): boolean {
  const letters = lettersOf(core);
  return letters.length >= 2 && letters.every((ch) => ch === ch.toUpperCase() && ch !== ch.toLowerCase());
}

function isSingleCapital(core: string): boolean {
  const letters = lettersOf(core);
  return letters.length === 1 && letters[0] === letters[0].toUpperCase() && letters[0] !== letters[0].toLowerCase();
}

/** Articles, conjunctions, and true prepositions lowercased inside MLA/Chicago titles. */
const TITLE_SMALL = new Set([
  ...SMALL_WORDS,
  "about", "above", "across", "after", "against", "along", "among", "around",
  "before", "behind", "below", "beneath", "beside", "between", "beyond",
  "despite", "during", "except", "inside", "near", "outside", "through",
  "toward", "towards", "under", "until", "upon", "within", "without",
  "since", "throughout", "versus", "vs", "amid",
]);

/** Words that are prepositions in some titles and adjectives or names in others. */
const ADJECTIVE_SMALL = new Set(["near", "inside", "outside", "under"]);

/** In a headline-case title, keep the case the user typed for these words. */
const TYPED_CASE_SMALL = new Set(
  [...TITLE_SMALL].filter(
    (word) => !SMALL_WORDS.has(word) && word !== "vs" && word !== "versus",
  ),
);

/** Dotted abbreviations that look like unspaced initials but are not names. */
const DOTTED_ABBREV = new Set([
  "u.s.", "u.n.", "u.k.", "e.u.", "d.c.", "u.s.a.", "u.s.s.r.", "ph.d.",
]);

const NAME_PARTICLES = new Set([
  "van", "von", "de", "del", "da", "di", "la", "le", "der", "den", "ter",
  "bin", "ibn",
]);

/** Longer prepositions and name particles ignored only when detecting headline case. */
const HEADLINE_SKIP = new Set([
  ...TITLE_SMALL,
  "down", "like", "than", "out", "their", "using", "following",
  "is", "are", "was", "were", "be", "been", "being",
  "its", "his", "her", "our", "your", "my",
  "ed", "eds", "edition", "editions", "vol", "volume", "part", "rev",
  "that", "when", "who", "what", "which", "where", "while", "we", "it", "not",
  "vitro", "vivo", "novo", "situ", "silico", "utero", "ad", "hoc",
  "why", "also", "and/or", "have", "did", "use", "you", "till", "other",
  "tuberculosis", "elegans", "coli", "aureus",
  "initio", "facie", "corpus", "priori", "hoc", "vivo", "ab", "capita",
  "mg", "kg", "ml", "dl", "cm", "mm", "km", "lb", "oz", "ex", "plus",
  "due", "including", "based",
  "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth",
  "ninth", "tenth", "revised", "expanded", "updated",
  "abridged", "preprint", "film", "album",
  "anniversary", "introduction", "reprint", "foreword",
  "van", "von", "de", "del", "da", "di", "la", "le", "der", "den", "ter",
  "ten", "bin", "ibn",
  "concerning", "regarding", "amongst", "among", "etc",
  "according", "notwithstanding", "respecting", "touching", "because",
  "although", "though", "unless", "whose", "these", "those",
  "alongside", "amidst", "should", "would", "could",
  "excluding", "pending", "barring", "unlike", "underneath", "whilst",
  "whereas", "whereby", "wherein", "whereof", "whereupon", "unto",
  "circa", "thru", "lest", "whether", "considering", "besides",
  "depending", "opposite", "atop", "aboard", "whenever", "wherever",
]);

/** Lowercase hyphen prefixes whose following capital is an ordinary compound. */
const ORDINARY_LOWER_PREFIX = new Set([
  "p", "e", "x", "omega", "beta", "alpha", "gamma", "delta", "mu",
]);

/** Common second parts of ordinary hyphenated compounds, lowercased in APA. */
const COMMON_HYPHEN_TAILS = new Set([
  "speed", "term", "making", "based", "analysis", "efficacy", "behavioral",
  "behavioural", "determination", "century", "study", "related", "driven",
  "specific", "oriented", "level", "scale", "time", "year", "old", "free",
  "wide", "fold", "wise", "case", "sided", "party", "ray", "commerce",
  "esteem", "awareness", "reported", "control", "cultural", "functional",
  "dimensional", "modal", "sectional", "dependent", "independent",
  "reliance", "computer", "solving", "traumatic", "thought", "intellectualism",
  "income", "reviewed", "centered", "centred", "being", "shot", "four",
  "learning", "art", "help", "care", "work", "life", "world", "class",
  "output", "input", "benefit", "hyperactivity", "ethnicity", "reperfusion",
  "server", "client", "effects", "effect", "controlled", "acquired",
  "assisted", "induced", "blind", "between", "shirt", "shirts",
  "heterocycle", "heterocycles", "counter", "job", "shelf", "middle",
  "scenes", "road", "pocket", "technology",
]);

/** Proper names kept as the first half of a mid-title hyphenated compound. */
const KNOWN_HYPHEN_NAMES = new Set([
  "alzheimer", "africa", "python", "smad", "anglo", "bose", "franco",
]);

/** Ordinary first halves of hyphenated compounds, lowercased in APA. */
const COMMON_HYPHEN_HEADS = new Set([
  "web", "data", "user", "home", "school", "field", "land", "time", "year",
  "work", "case", "study", "drug", "cell", "gene", "blood", "heart", "brain",
  "skin", "pain", "food", "water", "air", "soil", "plant", "farm", "crop",
  "age", "sex", "race", "job", "tax", "law", "war", "life", "day", "week",
  "rate", "risk", "dose", "test", "type", "form", "mode", "size", "host",
  "peer", "task", "item", "unit", "role", "goal", "plan", "step", "path",
  "team", "bank", "shop", "town", "city", "road", "tree", "leaf", "seed",
  "site", "page", "file", "code", "text", "word", "line", "list", "map",
  "lab", "kit", "gel", "ion", "acid", "base", "salt", "iron", "gold",
  "wood", "stone", "glass", "metal", "paper", "cloth", "fiber", "fibre",
  "image", "video", "audio", "radio", "phone", "email", "cloud", "mesh",
  "grid", "node", "edge", "link", "gate", "lock", "key", "hash",
  "event", "error", "fault", "crash", "load", "flow", "heat", "mass",
  "force", "speed", "power", "light", "sound", "wave", "beam", "pulse",
  "phase", "state", "stage", "level", "grade", "rank", "score", "index",
  "model", "system", "network", "service", "program", "project", "process",
  "method", "design", "trial", "factor", "effect", "impact", "outcome",
  "result", "value", "price", "cost", "income", "wealth", "debt", "wage",
  "labor", "labour", "market", "trade", "policy", "court", "state",
  "county", "college", "student", "teacher", "parent", "child", "adult",
  "woman", "women", "person", "people", "group", "class", "gender",
  "health", "care", "virus", "cancer", "injury", "stress", "sleep", "diet",
  "energy", "climate", "carbon", "forest", "ocean", "river", "lake",
  "island", "valley", "street", "house", "church", "clinic", "office",
  "factory", "store", "prison", "police", "fire", "peace", "love", "death",
  "world", "month", "hour", "night", "morning", "spring", "summer",
  "winter", "north", "south", "east", "west", "left", "right", "front",
  "back", "top", "bottom", "inner", "outer", "upper", "lower", "early",
  "late", "young", "next", "main", "core", "basic", "simple", "single",
  "double", "triple", "major", "minor", "best", "worst", "better", "worse",
  "mixed", "linear", "random", "fixed", "cross", "multi", "inter", "intra",
  "extra", "ultra", "super", "hyper", "semi", "quasi", "proto", "auto",
  "micro", "macro", "nano", "mini", "mega", "over", "under", "near",
  "far", "mid", "pre", "post", "anti", "non", "pro", "sub", "co",
  "meta", "end", "go", "agro", "nineteenth", "eighteenth", "twentieth",
  "seventeenth", "sixteenth", "fifteenth", "fourteenth", "thirteenth",
  "twelfth", "eleventh", "twenty-first",
]);

/** Common English words that, when lowercase, mean the title is mixed case on purpose. */
const COMMON_ENGLISH = new Set([
  "great", "companion", "new", "old", "first", "last", "early", "late",
  "young", "small", "large", "good", "bad", "real", "true", "open", "closed",
  "free", "full", "high", "low", "long", "short", "black", "white", "dark",
  "light", "cold", "hot", "war", "peace", "love", "life", "death", "world",
  "time", "year", "day", "people", "history", "story", "book", "house",
  "school", "state", "city", "human", "social", "public", "modern",
  "patients", "patient", "bodies", "body", "cells", "cell", "disease",
  "cancer", "brain", "women", "men", "children", "adults", "students",
  "effects", "results", "study", "studies", "methods", "receptors",
  "signaling", "health", "care", "risk", "treatment", "therapy",
  "wrote", "said", "made", "used", "found", "called", "known",
  "change", "debt", "violence", "policy", "manual", "quadrangle",
  "invasion", "conquest", "occupation", "letters", "learning", "timing",
  "function", "inference", "segregation", "county", "peak",
  "read", "write", "living", "dementia", "others",
  "one", "two", "animal", "animals", "family", "notes", "practice",
  "translation", "modernity", "postmodernism",
]);

/** English word endings that should not be treated as software or species names. */
const ENGLISH_SUFFIX = /(?:tion|sion|ness|ment|ism|ity|ence|ance|ous|ful|less|able|ible|ing|ive)$/;

/** Institution words that keep a typed capital after U.S., U.K., or U.N. */
const INSTITUTION_AFTER_ABBREV = new Set([
  "constitution", "congress", "senate", "house", "navy", "army",
  "court", "service", "president", "government", "military",
  "marines", "marine", "guard", "treasury", "supreme", "forest",
  "air", "force", "coast", "federal", "department", "agency",
]);

const COUNTRY_ABBREV = /^(?:U\.S\.A\.|U\.S\.|U\.K\.|U\.N\.|E\.U\.|D\.C\.)$/i;

/** Short English words that are not scientific identifiers. */
const COMMON_SHORT = new Set([
  "art", "war", "law", "age", "way", "day", "man", "men", "god", "son",
  "cat", "dog", "hat", "boy", "car", "map", "key", "sun", "sea", "air",
  "oil", "gas", "tax", "job", "act", "ice", "sky", "cup", "box", "pen",
  "die", "der", "das", "und", "les", "des", "del", "los", "las", "una",
  "une", "het", "een", "och", "att", "the", "and", "for",
]);

/** Hyphenated proper names kept at the start of a title or subtitle. */
const KNOWN_PROPER_COMPOUNDS = new Set([
  "anglo-saxon", "bose-einstein", "franco-prussian", "merriam-webster",
  "jean-paul", "anti-american", "trans-atlantic", "anti-semitism",
  "pre-raphaelites", "non-hodgkin's", "non-hodgkin", "trans-siberian",
  "non-euclidean", "pre-columbian", "pre-socratics", "neo-confucianism",
  "post-keynesian", "mid-victorian", "anti-federalist", "spanish-american",
  "sino-soviet", "sub-saharan", "wiener-hopf", "japan-korea",
  "langmuir-blodgett", "hotine-marussi", "african-american",
  "arab-israeli", "israeli-palestinian", "navier-stokes",
  "mexican-american", "indo-european", "epstein-barr", "greco-roman",
  "rolls-royce", "gore-booth", "levi-strauss", "lévi-strauss",
  "carmel-by-the-sea", "stow-on-the-wold", "stoke-on-trent",
  "winnie-the-pooh", "wi-fi", "franco-german", "kaplan-meier",
  "hewlett-packard", "time-life",
  "port-of-spain", "southend-on-sea", "clacton-on-sea", "bexhill-on-sea",
  "westcliff-on-sea", "shoreham-by-sea", "berwick-on-tweed",
  "barrow-in-furness", "henley-in-arden", "bourton-on-the-water",
  "paris-to-dakar", "joan-of-arc", "isle-of-wight", "king-of-prussia",
  "church-in-wales", "cape-to-cairo",
  "henley-on-thames", "walton-on-thames", "kingston-on-thames",
  "kingston-upon-thames", "kingston-upon-hull", "burton-on-trent",
  "stockton-on-tees", "ashton-under-lyne", "wells-next-the-sea",
  "bury-st-edmunds", "sault-ste-marie", "stratford-upon-avon",
  "newcastle-upon-tyne", "weston-super-mare", "boulogne-sur-mer",
  "neuilly-sur-seine", "port-au-prince", "aix-en-provence",
  "saint-germain-des-prés", "rio-de-janeiro", "pas-de-calais", "merleau-ponty", "coca-cola",
  "asian-american", "native-american", "latin-american", "japanese-american",
  "chinese-american", "italian-american", "irish-american", "german-american",
  "polish-american", "jewish-american", "korean-american", "indian-american",
  "anglo-american", "anglo-indian", "anglo-irish", "anglo-norman",
  "indo-aryan", "indo-iranian", "indo-pacific", "judeo-christian",
  "sino-japanese", "sino-american", "sino-tibetan", "russo-japanese",
  "austro-hungarian", "franco-american", "franco-british", "afro-american",
  "afro-caribbean", "euro-american", "pan-african", "pan-american",
  "pan-asian", "pan-european", "pan-slavic",
]);

/** Letter-hyphen names that keep a typed second capital. */
const KNOWN_LETTER_HYPHEN_NAMES = new Set([
  "d-day", "x-files", "x-men", "g-men", "t-mobile", "a-team",
  "u-net", "v-net", "e-bayesian", "s-class", "c-class", "e-class",
  "a-level",
]);

/** Ordinary multi-part compounds lowercased in APA. */
const ORDINARY_MULTI_PART = new Set([
  "mother-in-law", "father-in-law", "sister-in-law", "brother-in-law",
  "over-the-counter", "on-the-job", "off-the-shelf", "man-in-the-middle",
  "behind-the-scenes", "one-on-one", "middle-of-the-road", "peer-to-peer",
  "end-to-end", "face-to-face", "day-to-day", "step-by-step",
  "door-to-door", "back-to-back", "lady-in-waiting", "do-it-yourself",
  "out-of-pocket", "business-to-business", "layer-by-layer",
  "cell-by-cell", "close-to-practice", "end-of-life",
  "point-of-care", "coast-to-coast", "roll-to-roll", "proof-of-concept",
  "man-of-war", "state-of-the-art", "hand-to-hand",
  "twenty-first-century", "nineteenth-century",
  "fin-de-siècle", "fin-de-siecle",
  "mise-en-scène", "mise-en-scene", "mises-en-scène", "mises-en-scene",
  "mise-en-abyme", "mise-en-place", "mise-en-page",
  "cul-de-sac", "culs-de-sac", "cul-de-sacs",
  "cri-du-chat", "café-au-lait", "cafe-au-lait",
  "auto-da-fé", "auto-da-fe", "chemin-de-fer",
  "tour-de-force", "tours-de-force", "tour-de-table",
  "carte-de-visite", "cartes-de-visite",
  "pas-de-deux", "pas-de-trois",
  "fleur-de-lis", "fleurs-de-lis", "fleur-de-lys", "fleurs-de-lys",
  "cri-de-coeur", "cri-de-cœur", "cris-de-coeur", "cris-de-cœur",
  "sur-le-champ", "avant-la-lettre",
  "pomme-de-terre", "pommes-de-terre",
  "aide-de-camp", "aides-de-camp",
  "nom-de-plume", "noms-de-plume", "nom-de-guerre", "noms-de-guerre",
  "eau-de-cologne", "eau-de-vie",
  "joie-de-vivre", "esprit-de-corps",
  "coup-de-grâce", "coup-de-grace", "coups-de-grâce", "coups-de-grace",
  "coup-de-main", "coup-de-théâtre", "coup-de-theatre",
  "pièce-de-résistance", "piece-de-resistance",
  "crème-de-la-crème", "creme-de-la-creme",
  "hors-de-combat", "corps-de-ballet", "port-de-bras",
  "droit-de-seigneur", "garde-du-corps", "point-de-vue",
  "tête-à-tête", "tete-a-tete", "vis-à-vis", "vis-a-vis",
  "pied-à-terre", "pied-a-terre",
  "à-la-carte", "a-la-carte", "à-la-mode", "a-la-mode",
  "ex-post-facto",
]);

const ENGLISH_HINTS = new Set([
  "the", "of", "and", "to", "in", "for", "on", "with", "a", "an", "is", "are",
  "that", "this", "from", "by", "as", "at", "or",
]);

const DESIGNATION_A = new Set(["vitamin", "hepatitis", "influenza", "type", "group"]);

/** Genera whose following lowercase word is treated as a species epithet. */
const KNOWN_GENUS = new Set([
  "helicobacter", "pseudomonas", "homo", "plasmodium", "toxoplasma",
  "trypanosoma", "mycobacterium", "candida", "escherichia", "staphylococcus",
  "streptococcus", "bacillus", "clostridium", "salmonella", "vibrio",
  "listeria", "legionella", "neisseria", "haemophilus", "hemophilus",
  "klebsiella", "enterococcus", "saccharomyces", "drosophila",
  "caenorhabditis", "arabidopsis", "aspergillus", "penicillium",
  "lactobacillus", "campylobacter", "chlamydia", "mycoplasma",
  "giardia", "cryptosporidium", "streptomyces", "corynebacterium",
  "bordetella", "brucella", "yersinia", "shigella", "proteus",
  "acinetobacter", "burkholderia", "treponema", "borrelia", "xenopus",
]);

/** Species epithets that should not by themselves stop headline conversion. */
const KNOWN_SPECIES = new Set([
  "pylori", "aeruginosa", "sapiens", "falciparum", "gondii", "cruzi",
  "tuberculosis", "aureus", "elegans", "coli", "albicans", "cholerae",
  "cerevisiae", "melanogaster", "thaliana", "subtilis", "pneumoniae",
  "difficile", "jejuni", "influenzae", "meningitidis",
]);

function isDesignationA(words: string[], i: number): boolean {
  if (wordCore(words[i] ?? "") !== "A") return false;
  const prev = words[i - 1] ?? "";
  const prevCore = wordCore(prev.split("-").pop() ?? prev).toLowerCase();
  return DESIGNATION_A.has(prevCore);
}

function followsHonorific(words: string[], i: number): boolean {
  return /^(Mr|Mrs|Ms|Dr|St|Prof|Mt|Ft|Rev|Sgt|Capt|Gen|Lt|Col|Sen|Gov|Mme|Drs|Ed|Eds)\.$/i.test(
    (words[i - 1] ?? "").replace(/^["“”'(]+/, ""),
  );
}

function isHonorific(word: string): boolean {
  const bare = word.replace(/^["“”'(]+/, "").replace(/[.,;:!?)"”']+$/u, "");
  return /^(Mr|Mrs|Ms|Dr|St|Prof|Mt|Ft|Rev|Sgt|Capt|Gen|Lt|Col|Sen|Gov|Mme|Drs|Ed|Eds)$/.test(bare);
}

function endsApaSentence(word: string): boolean {
  if (/[:?!—–…]$/.test(word) || /\.\.\.$/.test(word)) return true;
  if (!word.endsWith(".")) return false;
  if (isInitialsToken(word) || isHonorific(word)) return false;
  const bare = word.slice(0, -1).replace(/^["“”'(]+/, "");
  if (/\d$/.test(bare)) return true;
  if (bare.includes(".")) return false;
  if ([...bare].filter((ch) => /\p{L}/u.test(ch)).length <= 1) return false;
  return !/^(mr|mrs|ms|dr|jr|sr|st|inc|ltd|vs|etc|al|prof|rev|proc|bull|bd|bros|vol|vols|no|nos|ed|eds|fig|figs|ch|chap|sec|mt|ft|dept|univ|assn|co|corp|sgt|capt|gen|lt|col|sen|gov|mme|drs|dist|trans|educ)$/i.test(
    bare,
  );
}

function wordStartsCapital(word: string): boolean {
  const first = lettersOf(word)[0];
  return Boolean(first && first === first.toUpperCase() && first !== first.toLowerCase());
}

function nextWordIsMajor(words: string[], i: number): boolean {
  const next = words[i + 1];
  if (!next) return false;
  const core = wordCore(next).toLowerCase();
  return core.length > 0 && !TITLE_SMALL.has(core);
}

function isCapitalInitialToken(word: string): boolean {
  const bare = word.replace(/^["“”'(]+/, "").replace(/["”')]+$/u, "");
  return /^\p{L}[.*+]$/u.test(bare);
}

function startsWithQuoteOrParen(word: string): boolean {
  return /^["“”«„'(‘’\[]/.test(word);
}

function looksEnglish(words: string[]): boolean {
  return words.some((word) => ENGLISH_HINTS.has(wordCore(word).toLowerCase()));
}

function compoundKey(word: string): string {
  return word
    .normalize("NFC")
    .split(HYPHEN_CHAR)
    .map((part) => wordCore(part).toLowerCase())
    .join("-");
}

function isKnownProperCompound(word: string): boolean {
  return KNOWN_PROPER_COMPOUNDS.has(compoundKey(word));
}

function lowercaseOrdinaryHyphenTail(part: string): boolean {
  const lower = wordCore(part).toLowerCase();
  return COMMON_HYPHEN_TAILS.has(lower) || TITLE_SMALL.has(lower);
}

function isInitialsToken(word: string): boolean {
  const bare = word.replace(/^["“”'(]+/, "").replace(/[,;:)"”']+$/u, "");
  if (/^\p{L}\.$/u.test(bare)) return true;
  return /^(?:\p{L}\.){2,}$/u.test(bare) && !DOTTED_ABBREV.has(bare.toLowerCase());
}

function nameFollows(words: string[], i: number): boolean {
  let j = i + 1;
  while (j < words.length && NAME_PARTICLES.has(wordCore(words[j] ?? "").toLowerCase())) {
    j += 1;
  }
  const next = wordCore(words[j] ?? "");
  const first = lettersOf(next)[0];
  return Boolean(first && first === first.toUpperCase() && first !== first.toLowerCase());
}

function startsWithDigit(word: string): boolean {
  return /^\d/.test(word.replace(/^[^\p{L}\p{N}]+/u, ""));
}

const HYPHEN_CHAR = /[-/\u2010\u2011]/;
const HYPHEN_SPLIT = /([-\/\u2010\u2011])/;

function splitHyphenParts(word: string): string[] {
  return word.split(HYPHEN_CHAR);
}

function hasHyphen(word: string): boolean {
  return HYPHEN_CHAR.test(word);
}

function isHyphenSep(part: string): boolean {
  return part.length === 1 && HYPHEN_CHAR.test(part);
}

function isAccentedSingleLetter(word: string): boolean {
  const letters = lettersOf(word);
  const ch = letters[0] ?? "";
  return letters.length === 1 && /\p{Script=Latin}/u.test(ch) && !/^[A-Za-z]$/.test(ch);
}

function isAllCapsWord(word: string): boolean {
  const letters = lettersOf(word);
  return (
    letters.length >= 2 &&
    letters.every((ch) => ch === ch.toUpperCase() && ch !== ch.toLowerCase())
  );
}

function isListedOrdinaryHyphenPart(part: string): boolean {
  const core = wordCore(part).toLowerCase();
  return (
    COMMON_ENGLISH.has(core) ||
    TITLE_SMALL.has(core) ||
    HEADLINE_SKIP.has(core) ||
    COMMON_HYPHEN_TAILS.has(core) ||
    COMMON_HYPHEN_HEADS.has(core)
  );
}

function isOrdinaryHyphenHead(part: string): boolean {
  const core = wordCore(part).toLowerCase();
  if (COMMON_SHORT.has(core) && !COMMON_HYPHEN_TAILS.has(core) && !TITLE_SMALL.has(core)) {
    return false;
  }
  return (
    looksEnglishWord(part) ||
    TITLE_SMALL.has(core) ||
    HEADLINE_SKIP.has(core) ||
    COMMON_HYPHEN_TAILS.has(core) ||
    COMMON_HYPHEN_HEADS.has(core) ||
    core === "genome" ||
    core === "population" ||
    core === "placebo" ||
    core === "community" ||
    core === "evidence" ||
    core === "hospital" ||
    core === "three" ||
    core === "pseudo" ||
    core === "self" ||
    core === "well" ||
    core === "long" ||
    core === "real"
  );
}

function shouldKeepHyphenHead(part: string, last = ""): boolean {
  const core = wordCore(part);
  if (isAcronym(core)) return true;
  if (KNOWN_HYPHEN_NAMES.has(core.toLowerCase())) return true;
  if (isOrdinaryHyphenHead(part)) return false;
  if (lettersOf(core).length <= 2 && wordStartsCapital(part)) return true;
  return (
    wordStartsCapital(part) &&
    wordStartsCapital(last) &&
    lowercaseOrdinaryHyphenTail(last)
  );
}

function keepWorldTail(head: string, tail: string): boolean {
  const headCore = wordCore(head).toLowerCase();
  return (headCore === "post" || headCore === "pre") && wordCore(tail).toLowerCase() === "world";
}

function formatLetterHyphenCompound(
  word: string,
  forceCap: boolean,
  headline: boolean,
): string {
  if (!headline) return forceCap ? capFirst(word) : word;
  const parts = word.split(HYPHEN_SPLIT);
  const heads = parts.filter((part) => !isHyphenSep(part));
  const keepLevel = wordCore(heads[0] ?? "").toUpperCase() === "A" &&
    wordCore(heads[1] ?? "").toLowerCase() === "level";
  return parts
    .map((part, partIndex) => {
      if (isHyphenSep(part)) return part;
      if (partIndex === 0) return forceCap ? capFirst(part) : part;
      if (keepLevel) return part;
      if (hasInteriorCapital(part) || tokenHasDigit(part)) return part;
      if (KNOWN_LETTER_HYPHEN_NAMES.has(compoundKey(word))) return part;
      if (forceCap || lowercaseOrdinaryHyphenTail(part)) return part.toLowerCase();
      return part;
    })
    .join("");
}

function looksLikeHeadlineCase(words: string[]): boolean {
  const major: string[] = [];
  let hyphenHeadline = false;
  let inBracket = false;
  for (const [index, word] of words.entries()) {
    if (word.includes("[")) inBracket = true;
    if (inBracket) {
      if (word.includes("]")) inBracket = false;
      continue;
    }
    const parts = splitHyphenParts(word);
    const firstPartRaw = parts[0] ?? "";
    const firstPart = lettersOf(wordCore(firstPartRaw))[0];
    const hyphenStartsLower = Boolean(
      parts.length > 1 && /^\p{Ll}/u.test(firstPartRaw),
    );
    if (hyphenStartsLower) {
      const laterCap = parts.slice(1).some((part) => wordStartsCapital(part));
      if (laterCap) hyphenHeadline = true;
      continue;
    }
    const hyphenStartsCap = Boolean(
      firstPart && firstPart === firstPart.toUpperCase() && firstPart !== firstPart.toLowerCase(),
    );
    for (const [partIndex, part] of parts.entries()) {
      if (index === 0 && partIndex === 0 && !wordStartsCapital(part)) continue;
      if (partIndex > 0 && hyphenStartsCap) {
        const later = lettersOf(wordCore(part))[0];
        if (later && later === later.toUpperCase() && later !== later.toLowerCase()) {
          hyphenHeadline = true;
        }
        continue;
      }
      if (startsWithDigit(part) || tokenHasDigit(part) || hasInteriorCapital(part)) continue;
      if (/^[\[\(]/.test(part)) continue;
      if (isGreekSymbol(part)) continue;
      const core = wordCore(part);
      const letters = lettersOf(core);
      if (letters.length <= 1) continue;
      if (HEADLINE_SKIP.has(core.toLowerCase())) continue;
      major.push(part);
    }
  }
  if (major.length === 0) {
    if (hyphenHeadline) return true;
    const skipWords = words.slice(1).filter((word) => {
      const core = wordCore(word);
      return lettersOf(core).length > 1 && HEADLINE_SKIP.has(core.toLowerCase());
    });
    return skipWords.some((word) => {
      const first = lettersOf(wordCore(word))[0];
      return Boolean(first && first === first.toUpperCase() && first !== first.toLowerCase());
    });
  }
  const lowered = major.filter((word) => !wordStartsCapital(word));
  if (lowered.length === 0) return true;
  if (lowered.some((word) => COMMON_ENGLISH.has(wordCore(word).toLowerCase()))) {
    return false;
  }
  // Convert only when every leftover lowercase word is a species name,
  // a software name, or another scientific identifier. Ordinary lowercase
  // words such as violence or debt mean the title is already sentence case.
  return lowered.every(
    (word) =>
      looksLikeLatinBinomial(words, word) ||
      looksLikeLooseBinomial(words, word) ||
      isSoftwareName(words, word) ||
      isShortScientificToken(words, word),
  );
}

function looksEnglishWord(word: string): boolean {
  const core = wordCore(word).toLowerCase();
  return COMMON_ENGLISH.has(core) || COMMON_SHORT.has(core) || ENGLISH_SUFFIX.test(core);
}

function inSoftwareList(words: string[], at: number): boolean {
  for (let j = at - 1; j >= 0; j -= 1) {
    const raw = words[j] ?? "";
    const core = wordCore(raw).toLowerCase();
    if (core === "with" || core === "using") return true;
    if (core === "and" || core === "or" || core === "r" || raw.endsWith(",")) continue;
    if (raw === raw.toLowerCase() && core.length >= 3) continue;
    return false;
  }
  return false;
}

function wordIndex(words: string[], word: string): number {
  const only = wordCore(word).toLowerCase();
  return words.findIndex((item) => wordCore(item).toLowerCase() === only);
}

function isSoftwareName(words: string[], word: string): boolean {
  const at = wordIndex(words, word);
  if (at < 0) return false;
  const prev = wordCore(words[at - 1] ?? "").toLowerCase();
  const next = wordCore(words[at + 1] ?? "").toLowerCase();
  const core = wordCore(word).toLowerCase();
  if (word !== word.toLowerCase() || core.length < 3) return false;
  if (looksEnglishWord(word)) return false;
  if (next === "package" || next === "library" || next === "module") return true;
  if (prev === "with" || prev === "using" || inSoftwareList(words, at)) return true;
  return prev === "to" && at === words.length - 1 && core.length <= 8;
}

const KNOWN_SHORT_SCIENTIFIC = new Set([
  "lac", "trp", "ara", "gal", "rec", "cis", "var", "subsp", "sp", "spp",
  "et", "al", "mol", "nm",
]);

function isShortScientificToken(words: string[], word: string): boolean {
  const core = wordCore(word).toLowerCase();
  if (!KNOWN_SHORT_SCIENTIFIC.has(core)) return false;
  const at = wordIndex(words, word);
  return at >= 0 && wordStartsCapital(words[at + 1] ?? "");
}

function looksLikeGenus(word: string): boolean {
  const core = wordCore(word).toLowerCase();
  if (KNOWN_GENUS.has(core)) return true;
  if (!wordStartsCapital(word) || core.length < 5) return false;
  return /(?:bacter|monas|coccus|bacillus|myces|plasma|soma|ella)$/.test(core);
}

function looksLikeSpeciesEpithet(word: string): boolean {
  const core = wordCore(word).toLowerCase();
  if (KNOWN_SPECIES.has(core)) return true;
  return core.length >= 5 && /(?:ii|ae|i|ensis|oides|aceae|orum|arum|ica|icus)$/.test(core);
}

function looksLatinEnding(word: string): boolean {
  const core = wordCore(word).toLowerCase();
  return core.length >= 5 && /(?:ii|ae|ensis|oides|aceae|orum|arum)$/.test(core);
}

function looksLikeLatinBinomial(words: string[], word: string): boolean {
  const only = wordCore(word).toLowerCase();
  const at = wordIndex(words, word);
  if (at <= 0 || !wordStartsCapital(words[at - 1] ?? "")) return false;
  const prev = words[at - 1] ?? "";
  return (
    looksLikeSpeciesEpithet(word) ||
    looksLikeGenus(prev) ||
    looksLatinEnding(only)
  );
}

function looksLikeLooseBinomial(words: string[], word: string): boolean {
  const core = wordCore(word).toLowerCase();
  const at = wordIndex(words, word);
  const prev = words[at - 1] ?? "";
  const prevCore = wordCore(prev).toLowerCase();
  if (at <= 0 || !wordStartsCapital(prev) || hasHyphen(prev)) return false;
  if (TITLE_SMALL.has(prevCore) || HEADLINE_SKIP.has(prevCore)) return false;
  if (looksEnglishWord(prev)) return false;
  if (core.length < 5 || looksEnglishWord(word)) return false;
  if (word !== word.toLowerCase()) return false;
  return (
    looksLikeGenus(prev) ||
    looksLikeSpeciesEpithet(word) ||
    looksLatinEnding(word) ||
    /(?:us|um|a|is)$/.test(core)
  );
}

function hyphenEndsAreName(heads: string[]): boolean {
  const first = heads[0] ?? "";
  const last = heads[heads.length - 1] ?? "";
  return (
    heads.length >= 2 &&
    wordStartsCapital(first) &&
    wordStartsCapital(last) &&
    !hyphenTailIsOrdinaryOrOpen(last)
  );
}

const NAME_HYPHEN_CONNECTIVES = new Set([
  "upon", "au", "aux", "en", "sur", "des", "de", "du",
  "da", "di", "la", "le", "les", "am", "der", "den", "y", "e",
]);

function hyphenMiddleCores(heads: string[]): string[] {
  return heads.slice(1, -1).map((part) => wordCore(part).toLowerCase());
}

function isOrdinaryMultiPartCompound(word: string): boolean {
  const key = compoundKey(word);
  if (ORDINARY_MULTI_PART.has(key) || ORDINARY_MULTI_PART.has(key.replace(/['’]s$/, ""))) {
    return true;
  }
  if (KNOWN_PROPER_COMPOUNDS.has(key)) return false;
  const heads = splitHyphenParts(word);
  if (heads.length < 3) return false;
  const middles = hyphenMiddleCores(heads);
  if (middles.length === 0) return false;
  const first = heads[0] ?? "";
  const last = heads[heads.length - 1] ?? "";
  const firstCore = wordCore(first).toLowerCase();
  const lastCore = wordCore(last).toLowerCase();
  if (firstCore && firstCore === lastCore) return true;
  if (lastCore === "century") return true;
  if (heads.length === 3 && middles[0] === "in" && (lastCore === "law" || lastCore === "laws" || lastCore === "chief" || lastCore === "chiefs")) {
    return true;
  }
  return isListedOrdinaryHyphenPart(first) && isListedOrdinaryHyphenPart(last);
}

function hasNameHyphenConnective(heads: string[]): boolean {
  return hyphenMiddleCores(heads).some((core) => NAME_HYPHEN_CONNECTIVES.has(core));
}

const STRICT_PLACE_JOINERS = new Set([
  "upon", "sur", "super", "am",
]);

const ROMANCE_PLACE_JOINERS = new Set([
  "de", "du", "des", "la", "le", "les", "en", "au", "aux", "da", "di", "del",
]);

const PLACE_NAME_PREFIXES = new Set([
  "saint", "sainte", "st", "ste", "notre", "port", "aix", "val",
  "île", "ile", "château", "chateau", "mont", "bourg", "châlons", "chalons",
  "salon", "villeneuve", "fontaine", "clermont", "neuilly", "boulogne",
  "côte", "cote", "rio", "são", "sao", "santa", "san", "ciudad",
  "palma", "puerto", "costa", "frankfurt", "rothenburg", "freiburg",
]);

function hasPlaceNameJoiner(word: string): boolean {
  const heads = splitHyphenParts(word);
  if (heads.length < 3) return false;
  const middles = hyphenMiddleCores(heads);
  if (middles.some((core) => STRICT_PLACE_JOINERS.has(core))) return true;
  if (middles.some((core) => ROMANCE_PLACE_JOINERS.has(core))) {
    const firstCore = wordCore(heads[0] ?? "").normalize("NFC").toLowerCase();
    return PLACE_NAME_PREFIXES.has(firstCore);
  }
  return false;
}

function isMultiPartHyphenName(word: string): boolean {
  const heads = splitHyphenParts(word);
  return heads.length >= 3 && hyphenEndsAreName(heads) && !isOrdinaryMultiPartCompound(word);
}

function hyphenNameWithNumber(word: string): boolean {
  const heads = splitHyphenParts(word);
  const last = heads[heads.length - 1] ?? "";
  return (
    heads.length >= 3 &&
    /^\d+$/.test(wordCore(last) || last) &&
    heads.slice(0, -1).every((part) => wordStartsCapital(part))
  );
}

function formatOrdinaryMultiPart(word: string, forceCap: boolean): string {
  const lowered = word.replace(/\p{L}/gu, (ch) => ch.toLowerCase());
  return forceCap ? capFirst(lowered) : lowered;
}

function hyphenNameWithOrdinaryTail(word: string): boolean {
  const heads = splitHyphenParts(word);
  const last = heads[heads.length - 1] ?? "";
  const prefix = heads.slice(0, -1);
  return (
    heads.length >= 4 &&
    lowercaseOrdinaryHyphenTail(last) &&
    hyphenEndsAreName(prefix) &&
    hasNameHyphenConnective(prefix)
  );
}

function formatHyphenNameWithOrdinaryTail(word: string, forceCap: boolean): string {
  const parts = word.split(HYPHEN_SPLIT);
  const heads = parts.filter((part) => !isHyphenSep(part));
  const last = heads[heads.length - 1] ?? "";
  const kept = parts
    .map((part) =>
      !isHyphenSep(part) && part === last ? part.toLowerCase() : part,
    )
    .join("");
  return forceCap ? capFirst(kept) : kept;
}

function hyphenTailIsOrdinaryOrOpen(tail: string): boolean {
  return (
    lowercaseOrdinaryHyphenTail(tail) ||
    /^\p{Ll}/u.test(wordCore(tail) || tail)
  );
}

function isOrdinaryAfterAbbrev(word: string): boolean {
  const core = wordCore(word).toLowerCase();
  return (
    TITLE_SMALL.has(core) ||
    core === "economy" ||
    core === "policy" ||
    core === "history" ||
    core === "politics" ||
    core === "culture" ||
    core === "market" ||
    core === "government" ||
    core === "industry" ||
    core === "dollar"
  );
}

const ORG_AFTER_ABBREV = new Set([
  "corporation", "bureau", "council", "court", "company", "university",
  "college", "department", "agency", "committee", "commission", "office",
  "service", "institute", "foundation", "association", "society", "bank",
  "party", "islands", "administration", "authority", "board", "ministry",
  "navy", "army", "congress", "senate", "house", "guard", "force",
  "representative", "circuit",
]);

function keepCapitalAfterAbbrev(words: string[], i: number): boolean {
  if (!wordStartsCapital(words[i] ?? "") || isOrdinaryAfterAbbrev(words[i] ?? "")) {
    return false;
  }
  const prev = words[i - 1] ?? "";
  if (COUNTRY_ABBREV.test(prev.replace(/^["“”'(]+/, ""))) return true;
  if (!ORG_AFTER_ABBREV.has(wordCore(words[i] ?? "").toLowerCase())) return false;
  return keepCapitalAfterAbbrev(words, i - 1);
}

function inInstitutionRunAfterAbbrev(words: string[], i: number): boolean {
  const core = wordCore(words[i] ?? "").toLowerCase();
  if (!wordStartsCapital(words[i] ?? "") || !INSTITUTION_AFTER_ABBREV.has(core)) {
    return false;
  }
  let j = i - 1;
  while (j >= 0) {
    const prev = words[j] ?? "";
    const prevCore = wordCore(prev).toLowerCase();
    if (COUNTRY_ABBREV.test(prev.replace(/^["“”'(]+/, ""))) return true;
    if (!wordStartsCapital(prev) || !INSTITUTION_AFTER_ABBREV.has(prevCore)) {
      return false;
    }
    j -= 1;
  }
  return false;
}

function keepLetterHyphenCompound(word: string): boolean {
  if (!hasHyphen(word)) return false;
  const first = splitHyphenParts(word)[0] ?? "";
  if (tokenHasDigit(first)) return false;
  return lettersOf(wordCore(first)).length === 1 && wordStartsCapital(first);
}

function headlineFlagsForWords(words: string[]): boolean[] {
  const flags = Array.from({ length: words.length }, () => false);
  let start = 0;
  for (let i = 0; i <= words.length; i += 1) {
    const atEnd = i === words.length;
    const colonBreak = !atEnd && /:$/.test(words[i] ?? "");
    if (!atEnd && !colonBreak) continue;
    const end = colonBreak ? i + 1 : i;
    const headline = looksLikeHeadlineCase(words.slice(start, end));
    for (let j = start; j < end; j += 1) flags[j] = headline;
    start = end;
  }
  return flags;
}

function sentenceCaseToken(
  word: string,
  capNext: boolean,
  headline: boolean,
  keepA = false,
  english = true,
): string {
  const core = wordCore(word);
  const bare = word.replace(/^["“”'(‘’\[]+/, "");
  if (/^i['’](?:m|ve|ll|d)\b/i.test(bare)) {
    return word.replace(/i(?=['’])/i, "I");
  }
  if (core.toLowerCase() === "i" && lettersOf(core).length === 1) {
    if (core === "I" || english || capNext) return word.replace(core, "I");
    return word;
  }
  if (isHonorific(word)) {
    return word.replace(wordCore(word), capFirst(wordCore(word).toLowerCase()));
  }
  if (hasIntentionalInteriorCapital(word) || startsWithDigit(word) || isAcronym(core)) {
    return word;
  }
  if (tokenHasDigit(word)) {
    return capNext ? capFirst(word) : word;
  }
  if (isGreekSymbol(word)) {
    return capNext ? capFirst(word) : word;
  }
  if (core.toLowerCase() === "v") {
    return word;
  }
  if (keepA || (isSingleCapital(core) && core.toUpperCase() !== "A")) {
    return word;
  }
  if (startsWithQuoteOrParen(word)) {
    const first = lettersOf(word)[0];
    if (first && first === first.toUpperCase() && first !== first.toLowerCase()) {
      return word;
    }
  }
  if (!headline) {
    return capNext ? capFirst(word) : word;
  }
  if (capNext) return capFirst(word.toLowerCase());
  return word.toLowerCase();
}

/**
 * Sentence case (APA style for titles of articles, books, web pages):
 * only the first word, the first word after a colon/em dash, acronyms,
 * and the pronoun I are forced. Headline-case input such as
 * "Silent Spring" becomes "Silent spring". If the title is already in
 * sentence case, capitals the user typed are kept.
 */
export function sentenceCase(input: string): string {
  const cleaned = clean(input);
  const words = cleaned.split(" ");
  const headlineAt = headlineFlagsForWords(words);
  const english = looksEnglish(words);
  let capNext = true;
  return words
    .map((word, i) => {
      if (word.length === 0) return word;
      const headline = headlineAt[i] ?? false;
      const keepA = isDesignationA(words, i);
      const honorific =
        followsHonorific(words, i) && !TITLE_SMALL.has(wordCore(word).toLowerCase());
      const afterV = /^(v|vs)\.$/i.test(words[i - 1] ?? "");
      const afterInitial = isInitialsToken(words[i - 1] ?? "");
      const prevBreak = words[i - 1] ?? "";
      const afterDash = /^(?:—|–)$/.test(prevBreak) || /[—–]$/.test(prevBreak);
      const forceCap =
        (capNext &&
          (i === 0 || /:$/.test(prevBreak) || afterDash || wordStartsCapital(word))) ||
        honorific ||
        afterV;
      const keepTyped = headline && !honorific && !afterV && !afterInitial;
      const keepInstitution =
        inInstitutionRunAfterAbbrev(words, i) || keepCapitalAfterAbbrev(words, i);
      let out: string;
      if (keepInstitution) {
        out = word;
      } else if (hasHyphen(word) && isAllCapsWord(word)) {
        out = word;
      } else if (hasHyphen(word) && headline && isKnownProperCompound(word)) {
        out = forceCap ? capFirst(word) : word;
      } else if (hasHyphen(word) && headline && hyphenNameWithNumber(word)) {
        out = forceCap ? capFirst(word) : word;
      } else if (hasHyphen(word) && headline && isOrdinaryMultiPartCompound(word)) {
        out = formatOrdinaryMultiPart(word, forceCap);
      } else if (
        hasHyphen(word) &&
        headline &&
        isMultiPartHyphenName(word) &&
        (!forceCap || hasPlaceNameJoiner(word))
      ) {
        out = forceCap ? capFirst(word) : word;
      } else if (hasHyphen(word) && headline && hyphenNameWithOrdinaryTail(word)) {
        out = formatHyphenNameWithOrdinaryTail(word, forceCap);
      } else if (keepLetterHyphenCompound(word)) {
        out = formatLetterHyphenCompound(word, forceCap, headline);
      } else if (
        hasHyphen(word) &&
        headline &&
        !forceCap &&
        !/^\p{Ll}/u.test(splitHyphenParts(word)[0] ?? "")
      ) {
        const parts = word.split(HYPHEN_SPLIT);
        const heads = parts.filter((part) => !isHyphenSep(part));
        const slashName =
          word.includes("/") &&
          heads.length >= 2 &&
          heads.every((part) => wordStartsCapital(part));
        const keepName = hyphenEndsAreName(heads) && !isOrdinaryMultiPartCompound(word);
        const lastHead = heads[heads.length - 1] ?? "";
        const keepNameBeforeOrdinaryTail = hyphenNameWithOrdinaryTail(word);
        const keepHead =
          slashName ||
          keepName ||
          keepNameBeforeOrdinaryTail ||
          shouldKeepHyphenHead(heads[0] ?? "", lastHead);
        out = keepHead
          ? parts
              .map((part, partIndex) =>
                !isHyphenSep(part) &&
                partIndex > 0 &&
                lowercaseOrdinaryHyphenTail(part) &&
                !keepName &&
                !slashName
                  ? part.toLowerCase()
                  : part,
              )
              .join("")
          : parts
              .map((part, partIndex) => {
                if (isHyphenSep(part)) return part;
                if (keepWorldTail(heads[0] ?? "", part) && partIndex > 0) {
                  return capFirst(part.toLowerCase());
                }
                return sentenceCaseToken(
                  part,
                  forceCap && partIndex === 0,
                  keepTyped,
                  keepA,
                  english,
                );
              })
              .join("");
      } else if (hasHyphen(word)) {
        const firstPart = splitHyphenParts(word)[0] ?? "";
        const firstCore = wordCore(firstPart);
        const keepLowerPrefixCap =
          headline &&
          /^\p{Ll}/u.test(firstPart) &&
          !ORDINARY_LOWER_PREFIX.has(firstCore.toLowerCase()) &&
          splitHyphenParts(word).slice(1).some((part) => wordStartsCapital(part));
        if (keepLowerPrefixCap) {
          out = word;
        } else {
          const bits = word.split(HYPHEN_SPLIT);
          out = bits
            .map((part, partIndex) => {
              if (isHyphenSep(part)) return part;
              const prev = bits[partIndex - 2] ?? "";
              const capGreekTail = isGreekSymbol(prev) && (forceCap || headline);
              return sentenceCaseToken(
                part,
                (forceCap && partIndex === 0) || capGreekTail,
                keepTyped && !capGreekTail,
                keepA,
                english,
              );
            })
            .join("");
        }
      } else {
        out = sentenceCaseToken(word, forceCap, keepTyped, keepA, english);
      }
      capNext = endsApaSentence(word);
      return out;
    })
    .join(" ");
}

/** Strip a DOI URL or "doi:" prefix so formatters can add their own wrapper. */
export function normalizeDoi(raw: string): string {
  let doi = clean(raw).replace(/^doi:\s*/i, "");
  doi = doi.replace(/^https?:\/\/(www\.)?(dx\.)?doi\.org\//i, "");
  doi = doi.replace(/^(www\.)?(dx\.)?doi\.org\//i, "");
  return doi;
}

/** True when a URL is itself a DOI resolver link. */
export function urlLooksLikeDoi(url: string): boolean {
  return /^(https?:\/\/)?(www\.)?(dx\.)?doi\.org\//i.test(clean(url));
}

/**
 * Quote a title and close it without doubling punctuation.
 * "Is It Over?" -> "Is It Over?"
 * "On Memory." -> "On Memory."
 * "On Memory" -> "On Memory."
 */
export function quotedTitle(title: string, close: "period" | "comma" = "period"): string {
  let t = title.trim();
  const abbreviation = /(?:\b[A-Z]\.){2,}$|\b(?:Inc|Ltd|Jr|Sr|Dr|Mr|Mrs|Ms|St)\.$/.test(t);
  if (!abbreviation) t = t.replace(/\.$/, "");
  if (/[?!]["”]?$/.test(t)) return close === "comma" ? `“${t},”` : `“${t}”`;
  if (abbreviation) return close === "comma" ? `“${t},”` : `“${t}”`;
  if (close === "comma") return `“${t},”`;
  return `“${t}.”`;
}

/**
 * MLA page-range shortening: 737-738 -> 737-38. Single pages stay as typed.
 */
export function mlaPageRange(pages: string): string {
  const p = clean(pages);
  const m = p.match(/^(\d+)\s*[-–—]\s*(\d+)$/);
  if (!m) return p;
  const start = m[1];
  let end = m[2];
  if (start.length === end.length && start.length > 2) {
    let i = 0;
    while (i < start.length - 2 && start[i] === end[i]) i += 1;
    end = end.slice(i);
  }
  return `${start}-${end}`;
}

/** A single cited page, or empty when the field holds a range or a list. */
export function singleCitedPage(pages: string | undefined): string {
  if (!has(pages) || isPageRange(pages) || /,/.test(pages)) return "";
  return clean(pages);
}

export function capFirst(s: string): string {
  if (s.length === 0) return s;
  // Skip leading punctuation/quotes to capitalize the first letter.
  const m = s.match(/^([^\p{L}µ]*)(.*)$/u);
  if (!m) return s;
  const [, lead, rest] = m;
  if (rest.length === 0) return s;
  if (/\d$/.test(lead)) return s;
  const chars = [...rest];
  if (isGreekSymbol(rest) || rest.startsWith("µ")) {
    const latin = chars.findIndex((ch) => /\p{Script=Latin}/u.test(ch));
    if (latin >= 0) chars[latin] = chars[latin].toUpperCase();
    return lead + chars.join("");
  }
  chars[0] = chars[0].toUpperCase();
  return lead + chars.join("");
}

function isGreekLetter(ch: string): boolean {
  return ch === "µ" || ch === "μ" || /\p{Script=Greek}/u.test(ch);
}

function isGreekSymbol(word: string): boolean {
  const letters = [...word].filter((ch) => /\p{L}/u.test(ch) || ch === "µ");
  if (letters.length === 0 || !isGreekLetter(letters[0])) return false;
  if (letters.every((ch) => isGreekLetter(ch))) return letters.length <= 2;
  return letters.slice(1).some((ch) => /\p{Script=Latin}/u.test(ch));
}

/** Full given name(s): "Gabriel" -> "Gabriel". */
export function givenFull(p: Person): string {
  return has(p.given) ? clean(p.given) : "";
}

/**
 * Initials from given names: "Gabriel José" -> "G. J."
 * Hyphenated names keep the hyphen: "Jean-Paul" -> "J.-P."
 */
export function initials(p: Person): string {
  if (!has(p.given)) return "";
  const given = clean(p.given);
  const compact = given.replace(/\s+/g, "");
  if (/^(?:\p{L}\.)+\p{L}?\.?$/u.test(compact)) {
    return [...compact]
      .filter((ch) => /\p{L}/u.test(ch))
      .map((ch) => ch.toUpperCase() + ".")
      .join(" ");
  }
  return given
    .split(/\s+/)
    .map((part) =>
      part
        .split("-")
        .map((seg) => (seg[0] ? seg[0].toUpperCase() + "." : ""))
        .join("-"),
    )
    .join(" ");
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const MONTHS_MLA = [
  "Jan.", "Feb.", "Mar.", "Apr.", "May", "June",
  "July", "Aug.", "Sept.", "Oct.", "Nov.", "Dec.",
];

interface ParsedDate {
  year: string;
  month?: number; // 1-12
  day?: number;
}

/** Parse an ISO `YYYY-MM-DD` (month/day optional) into parts. */
export function parseISODate(iso: string | undefined): ParsedDate | undefined {
  if (!has(iso)) return undefined;
  const m = iso.trim().match(/^(\d{4})(?:-(\d{1,2}))?(?:-(\d{1,2}))?$/);
  if (!m) return undefined;
  const year = m[1];
  const month = m[2] ? Number(m[2]) : undefined;
  const day = m[3] ? Number(m[3]) : undefined;
  if (month !== undefined && (month < 1 || month > 12)) return { year };
  if (day !== undefined && (day < 1 || day > 31)) return { year, month };
  return { year, month, day };
}

/** MLA day-month-year, e.g. "5 Mar. 2021" or "Mar. 2021" or "2021". */
export function formatDateMLA(iso: string | undefined): string {
  const d = parseISODate(iso);
  if (!d) return "";
  if (d.month && d.day) return `${d.day} ${MONTHS_MLA[d.month - 1]} ${d.year}`;
  if (d.month) return `${MONTHS_MLA[d.month - 1]} ${d.year}`;
  return d.year;
}

/** APA "(2021, March 5)" inner part: "2021, March 5" / "2021, March" / "2021". */
export function formatDateAPA(iso: string | undefined): string {
  const d = parseISODate(iso);
  if (!d) return "";
  if (d.month && d.day) return `${d.year}, ${MONTHS[d.month - 1]} ${d.day}`;
  if (d.month) return `${d.year}, ${MONTHS[d.month - 1]}`;
  return d.year;
}

/** Chicago month-day-year, e.g. "March 5, 2021". */
export function formatDateChicago(iso: string | undefined): string {
  const d = parseISODate(iso);
  if (!d) return "";
  if (d.month && d.day) return `${MONTHS[d.month - 1]} ${d.day}, ${d.year}`;
  if (d.month) return `${MONTHS[d.month - 1]} ${d.year}`;
  return d.year;
}

/** Today's date as a human "5 March 2021"-ish access date for MLA. */
export function isoToday(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

/**
 * Validate a source for the minimum fields needed to produce a usable
 * citation. We are deliberately lenient (a title is the only hard
 * requirement) and warn about commonly-needed fields per type.
 */
export function validateSource(s: Source): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!has(s.title)) {
    issues.push({
      field: "title",
      code: "titleRequired",
      message: "Title is required.",
    });
  }
  const hasAuthor = s.authors.some((a) => has(a.family)) || has(s.organization);
  if (!hasAuthor) {
    issues.push({
      field: "author",
      code: "noAuthor",
      message: "No author or organization — the work will be cited by title.",
    });
  }
  // Author entries that have a given name but no family name are malformed.
  for (const a of s.authors) {
    if (has(a.given) && !has(a.family)) {
      issues.push({
        field: "author",
        code: "authorMissingFamily",
        message: "An author has a first name but no last name.",
      });
      break;
    }
  }
  if (!has(s.year) && !has(s.publishedDate)) {
    issues.push({
      field: "year",
      code: "noYear",
      message: "No year — APA will use “n.d.”.",
    });
  }
  switch (s.type) {
    case "journal":
      if (!has(s.container)) {
        issues.push({
          field: "container",
          code: "journalRecommended",
          message: "Journal name is recommended.",
        });
      }
      break;
    case "website":
      if (!has(s.url)) {
        issues.push({
          field: "url",
          code: "urlRecommended",
          message: "A URL is recommended for a website.",
        });
      }
      break;
    case "newspaper":
      if (!has(s.container)) {
        issues.push({
          field: "container",
          code: "newspaperRecommended",
          message: "Newspaper name is recommended.",
        });
      }
      break;
    case "book":
      if (!has(s.publisher)) {
        issues.push({
          field: "publisher",
          code: "publisherRecommended",
          message: "Publisher is recommended for a book.",
        });
      }
      break;
  }
  return issues;
}

/** True if a source has at least the hard-required fields to cite. */
export function isCitable(s: Source): boolean {
  return has(s.title);
}

/** Effective year for a source: explicit `year`, else year of publishedDate. */
export function effectiveYear(s: Source): string | undefined {
  if (has(s.year)) return clean(s.year);
  const d = parseISODate(s.publishedDate);
  return d?.year;
}

// ---------------------------------------------------------------------------
// Helpers shared by the Chicago author-date and IEEE formatters.
// These extend the existing date/name utilities above rather than duplicating
// author parsing (`initials`) or date parsing (`parseISODate`).
// ---------------------------------------------------------------------------

/** IEEE-style abbreviated months: "Jan.", "Feb.", … "May", "Jun.", … "Dec.". */
const MONTHS_IEEE = [
  "Jan.", "Feb.", "Mar.", "Apr.", "May", "Jun.",
  "Jul.", "Aug.", "Sep.", "Oct.", "Nov.", "Dec.",
];

/**
 * IEEE date tail, e.g. "Mar. 5, 2021", "Mar. 2021", or just "2021".
 * A day is kept when the source record has one.
 */
export function formatDateIEEE(iso: string | undefined): string {
  const d = parseISODate(iso);
  if (!d) return "";
  if (d.month && d.day) return `${MONTHS_IEEE[d.month - 1]} ${d.day}, ${d.year}`;
  if (d.month) return `${MONTHS_IEEE[d.month - 1]} ${d.year}`;
  return d.year;
}

/**
 * Render a page range with an en-dash (U+2013), as IEEE requires: an input of
 * "45-60" or "45 – 60" becomes "45–60". A single page ("B7") is returned
 * unchanged. Only the first hyphen/dash is treated as the range separator, so
 * an unusual multi-part input like "45-50-60" becomes "45–50-60" (the tail is
 * left as-is) rather than being collapsed.
 */
export function pageRangeEnDash(pages: string): string {
  return clean(pages).replace(
    /([A-Za-z0-9]+)\s*[-–—]\s*([A-Za-z0-9]+)/g,
    "$1–$2",
  );
}

/**
 * True when a page value denotes a range (contains a hyphen/en-dash/em-dash
 * between two parts), e.g. "45-60" — used to pick "pp." over "p." in IEEE.
 * A single page such as "B7" or "42" is not a range.
 */
export function isPageRange(pages: string): boolean {
  return /^.+\s*[-–—]\s*.+$/.test(clean(pages));
}
