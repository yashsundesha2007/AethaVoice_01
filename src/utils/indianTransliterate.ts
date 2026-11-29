const INDIC_BLOCK_BASES = [
  0x0900, // Devanagari (Hindi / Marathi)
  0x0980, // Bengali
  0x0a00, // Gurmukhi (Punjabi)
  0x0a80, // Gujarati
  0x0b80, // Tamil
  0x0c00, // Telugu
  0x0c80, // Kannada
  0x0d00, // Malayalam
] as const;

const INDEPENDENT_VOWELS: Record<number, string> = {
  0x05: 'a',
  0x06: 'aa',
  0x07: 'i',
  0x08: 'ee',
  0x09: 'u',
  0x0a: 'oo',
  0x0b: 'ri',
  0x0d: 'e',
  0x0e: 'e',
  0x0f: 'e',
  0x10: 'ai',
  0x11: 'o',
  0x12: 'o',
  0x13: 'o',
  0x14: 'au',
};

const CONSONANTS: Record<number, string> = {
  0x15: 'k',
  0x16: 'kh',
  0x17: 'g',
  0x18: 'gh',
  0x19: 'ng',
  0x1a: 'ch',
  0x1b: 'chh',
  0x1c: 'j',
  0x1d: 'jh',
  0x1e: 'ny',
  0x1f: 't',
  0x20: 'th',
  0x21: 'd',
  0x22: 'dh',
  0x23: 'n',
  0x24: 't',
  0x25: 'th',
  0x26: 'd',
  0x27: 'dh',
  0x28: 'n',
  0x29: 'n',
  0x2a: 'p',
  0x2b: 'ph',
  0x2c: 'b',
  0x2d: 'bh',
  0x2e: 'm',
  0x2f: 'y',
  0x30: 'r',
  0x31: 'r',
  0x32: 'l',
  0x33: 'l',
  0x34: 'l',
  0x35: 'v',
  0x36: 'sh',
  0x37: 'sh',
  0x38: 's',
  0x39: 'h',
};

const VOWEL_SIGNS: Record<number, string> = {
  0x3e: 'aa',
  0x3f: 'i',
  0x40: 'ee',
  0x41: 'u',
  0x42: 'oo',
  0x43: 'ri',
  0x45: 'e',
  0x46: 'e',
  0x47: 'e',
  0x48: 'ai',
  0x49: 'o',
  0x4a: 'o',
  0x4b: 'o',
  0x4c: 'au',
};

function findBlockOffset(charCode: number): { base: number; offset: number } | null {
  for (const base of INDIC_BLOCK_BASES) {
    if (charCode >= base && charCode <= base + 0x7f) {
      return { base, offset: charCode - base };
    }
  }
  return null;
}

export function hasIndicScript(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    if (findBlockOffset(text.charCodeAt(i))) return true;
  }
  return false;
}

/**
 * Converts Indic Unicode text (Gujarati, Marathi, Hindi, Tamil, Telugu, Bengali,
 * Kannada, Malayalam, Punjabi) into readable phonetic Latin so browsers lacking a
 * native regional OS speech synthesis voice can still speak it aloud cleanly.
 */
export function transliterateIndicToLatin(text: string): string {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    const info = findBlockOffset(code);
    if (!info) {
      out += text[i];
      continue;
    }

    const { offset } = info;
    if (offset >= 0x66 && offset <= 0x6f) {
      out += String(offset - 0x66);
      continue;
    }
    if (offset === 0x02 || offset === 0x01) {
      out += 'n';
      continue;
    }
    if (offset === 0x03) {
      out += 'h';
      continue;
    }
    if (offset === 0x64 || offset === 0x65) {
      out += '.';
      continue;
    }
    if (INDEPENDENT_VOWELS[offset]) {
      out += INDEPENDENT_VOWELS[offset];
      continue;
    }
    const cons = CONSONANTS[offset];
    if (cons) {
      out += cons;
      const nextInfo = i + 1 < text.length ? findBlockOffset(text.charCodeAt(i + 1)) : null;
      const nextOffset = nextInfo?.offset;
      const hasExplicitSign =
        nextOffset === 0x4d ||
        (nextOffset !== undefined && VOWEL_SIGNS[nextOffset] !== undefined) ||
        nextOffset === 0x3c;
      const isWordEnd = !nextInfo || nextOffset === 0x64 || nextOffset === 0x65;
      if (!hasExplicitSign && !isWordEnd) {
        out += 'a';
      }
      continue;
    }
    if (VOWEL_SIGNS[offset]) {
      out += VOWEL_SIGNS[offset];
      continue;
    }
    // Virama (0x4d), nukta (0x3c), etc.: intentionally emit nothing
  }
  return out.replace(/\s+/g, ' ').trim();
}

const HINGLISH_WORD_TO_DEVANAGARI: Record<string, string> = {
  namaste: 'नमस्ते',
  swagat: 'स्वागत',
  artha: 'अर्थ',
  aap: 'आप',
  aapka: 'आपका',
  aapke: 'आपके',
  apna: 'अपना',
  par: 'पर',
  pe: 'पे',
  mein: 'में',
  hai: 'है',
  hain: 'हैं',
  hua: 'हुआ',
  hue: 'हुए',
  ho: 'हो',
  gaya: 'गया',
  gayi: 'गई',
  gaye: 'गए',
  kharch: 'खर्च',
  likhne: 'लिखने',
  ke: 'के',
  ka: 'का',
  ki: 'की',
  ko: 'को',
  liye: 'लिए',
  bolein: 'बोलें',
  bolo: 'बोलो',
  bolna: 'बोलना',
  bol: 'बोल',
  jaise: 'जैसे',
  sabzi: 'सब्ज़ी',
  sabji: 'सब्ज़ी',
  doodh: 'दूध',
  dawai: 'दवाई',
  auto: 'ऑटो',
  diya: 'दिया',
  ya: 'या',
  hisab: 'हिसाब',
  poochne: 'पूछने',
  poochna: 'पूछना',
  dikhao: 'दिखाओ',
  suno: 'सुनो',
  sunne: 'सुनने',
  suna: 'सुना',
  sunao: 'सुनाओ',
  do: 'दो',
  chalu: 'चालू',
  band: 'बंद',
  kar: 'कर',
  karo: 'करो',
  kholo: 'खोलो',
  khul: 'खुल',
  radd: 'रद्द',
  theek: 'ठीक',
  sahi: 'सही',
  galat: 'ग़लत',
  haan: 'हाँ',
  nahi: 'नहीं',
  kripya: 'कृपया',
  dobara: 'दोबारा',
  phir: 'फिर',
  se: 'से',
  maaf: 'माफ़',
  kijiye: 'कीजिए',
  awaaz: 'आवाज़',
  saaf: 'साफ़',
  aayi: 'आई',
  samajh: 'समझ',
  aaya: 'आया',
  darj: 'दर्ज',
  ab: 'अब',
  naam: 'नाम',
  bheja: 'भेजा',
  rupaye: 'रुपये',
  chetavni: 'चेतावनी',
  savdhaan: 'सावधान',
  poora: 'पूरा',
  chuka: 'चुका',
  pratishat: 'प्रतिशत',
  bacha: 'बचा',
  bache: 'बचे',
  bhasha: 'भाषा',
  aur: 'और',
  set: 'सेट',
  save: 'सेव',
  cashflow: 'कैश फ्लो',
  cash: 'कैश',
  flow: 'फ़्लो',
  hafte: 'हफ़्ते',
  mahine: 'महीने',
  aaj: 'आज',
  kal: 'कल',
  kul: 'कुल',
  kitna: 'कितना',
  jyada: 'ज़्यादा',
  zyada: 'ज़्यादा',
  sabse: 'सबसे',
  sabhi: 'सभी',
  sirf: 'सिर्फ़',
  poori: 'पूरी',
  kya: 'क्या',
  chahte: 'चाहते',
  shabd: 'शब्द',
  badal: 'बदल',
  safalta: 'सफलता',
  naye: 'नए',
  naya: 'नया',
  sakte: 'सकते',
  ankon: 'अंकों',
  yahan: 'यहाँ',
  last: 'लास्ट',
  week: 'वीक',
  voice: 'वॉइस',
  home: 'होम',
  history: 'हिस्ट्री',
  budgets: 'बजट',
  budget: 'बजट',
  reports: 'रिपोर्ट्स',
  report: 'रिपोर्ट',
  settings: 'सेटिंग्स',
  mobile: 'मोबाइल',
  number: 'नंबर',
  pin: 'पिन',
  otp: 'ओ टी पी',
  email: 'ईमेल',
  food: 'फूड',
  transport: 'ट्रांसपोर्ट',
  medical: 'मेडिकल',
  bills: 'बिल्स',
  bill: 'बिल',
  groceries: 'ग्रॉसरी',
  others: 'अदर्स',
  arthavoice: 'अर्थ वॉइस',
  vidhi: 'विधी',
  yash: 'यश',
  english: 'इंग्लिश',
  hindi: 'हिंदी',
  hinglish: 'हिंग्लिश',
  gujarati: 'गुजराती',
  marathi: 'मराठी',
  tamil: 'तमिल',
  telugu: 'तेलुगु',
  bengali: 'बंगाली',
  kannada: 'कन्नड़',
  malayalam: 'मलयालम',
  punjabi: 'पंजाबी',
  category: 'कैटेगरी',
  categories: 'कैटेगरीज़',
  dikh: 'दिख',
  rahi: 'रही',
  raha: 'रहा',
  hoon: 'हूँ',
  riksha: 'रिक्शा',
  chai: 'चाय',
  roti: 'रोटी',
  rashan: 'राशन',
  kiraya: 'किराया',
  bijli: 'बिजली',
  petrol: 'पेट्रोल',
  doctor: 'डॉक्टर',
  delete: 'डिलीट',
  cancel: 'कैंसल',
  entry: 'एंट्री',
  entries: 'एंट्रीज़',
  total: 'टोटल',
  today: 'टुडे',
  month: 'मंथ',
  monthly: 'मंथली',
  all: 'ऑल',
  limit: 'लिमिट',
  guide: 'गाइड',
  login: 'लॉगिन',
  logout: 'लॉगआउट',
  registered: 'रजिस्टर्ड',
  reset: 'रीसेट',
  digit: 'डिजिट',
  address: 'एड्रेस',
  saath: 'साथ',
  koi: 'कोई',
  mila: 'मिला',
  mili: 'मिली',
  karna: 'करना',
  karke: 'करके',
  abhi: 'अभी',
  tak: 'तक',
  added: 'ऐडेड',
  removed: 'रिमूव्ड',
  updated: 'अपडेटेड',
  hata: 'हटा',
  di: 'दी',
  rok: 'रोक',
  surakshit: 'सुरक्षित',
  was: 'वाज़',
  not: 'नॉट',
  found: 'फ़ाउंड',
  shopping: 'शॉपिंग',
  education: 'एजुकेशन',
  travel: 'ट्रैवल',
  fitness: 'फ़िटनेस',
  vegetables: 'वेजिटेबल्स',
  milk: 'मिल्क',
  rent: 'रेंट',
  electricity: 'इलेक्ट्रिसिटी',
  remaining: 'रिमेनिंग',
  spent: 'स्पेंट',
  expense: 'एक्सपेंस',
  expenses: 'एक्सपेंसेस',
  saved: 'सेव्ड',
  cancelled: 'कैंसल्ड',
  deleted: 'डिलीटेड',
  hatao: 'हटाओ',
  filter: 'फ़िल्टर',
};

const HINDI_0_TO_99 = [
  'शून्य', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ',
  'दस', 'ग्यारह', 'बारह', 'तेरह', 'चौदह', 'पंद्रह', 'सोलह', 'सत्रह', 'अठारह', 'उन्नीस',
  'बीस', 'इक्कीस', 'बाईस', 'तेईस', 'चौबीस', 'पच्चीस', 'छब्बीस', 'सत्ताईस', 'अट्ठाईस', 'उनतीस',
  'तीस', 'इकतीस', 'बत्तीस', 'तैंतीस', 'चौंतीस', 'पैंतीस', 'छत्तीस', 'सैंतीस', 'अड़तीस', 'उनतालीस',
  'चालीस', 'इकतालीस', 'बयालीस', 'तैंतालीस', 'चवालीस', 'पैंतालीस', 'छियालीस', 'सैंतालीस', 'अड़तालीस', 'उनचास',
  'पचास', 'इक्यावन', 'बावन', 'तिरेपन', 'चौवन', 'पचपन', 'छप्पन', 'सत्तावन', 'अट्ठावन', 'उनसठ',
  'साठ', 'इकसठ', 'बासठ', 'तिरेसठ', 'चौंसठ', 'पैंसठ', 'छियासठ', 'सड़सठ', 'अड़सठ', 'उनहत्तर',
  'सत्तर', 'इकहत्तर', 'बहत्तर', 'तिहत्तर', 'चौहत्तर', 'पचहत्तर', 'छिहत्तर', 'सतहत्तर', 'अठहत्तर', 'उनासी',
  'अस्सी', 'इक्यासी', 'बयासी', 'तिरासी', 'चौरासी', 'पचासी', 'छियासी', 'सत्तासी', 'अट्ठासी', 'नवासी',
  'नब्बे', 'इक्यानवे', 'बानवे', 'तिरानवे', 'चौरानवे', 'पचानवे', 'छियानवे', 'सत्तानवे', 'अट्ठानवे', 'निन्यानवे',
] as const;

function numberToHindiWords(num: number): string {
  if (!Number.isFinite(num) || num < 0) return String(num);
  const n = Math.floor(num);
  if (n < 100) return HINDI_0_TO_99[n] ?? String(n);
  if (n < 1000) {
    const hundreds = Math.floor(n / 100);
    const rem = n % 100;
    return rem === 0
      ? `${HINDI_0_TO_99[hundreds]} सौ`
      : `${HINDI_0_TO_99[hundreds]} सौ ${HINDI_0_TO_99[rem]}`;
  }
  if (n < 100000) {
    const thousands = Math.floor(n / 1000);
    const rem = n % 1000;
    const thPart = `${numberToHindiWords(thousands)} हज़ार`;
    return rem === 0 ? thPart : `${thPart} ${numberToHindiWords(rem)}`;
  }
  if (n < 10000000) {
    const lakhs = Math.floor(n / 100000);
    const rem = n % 100000;
    const lkPart = `${numberToHindiWords(lakhs)} लाख`;
    return rem === 0 ? lkPart : `${lkPart} ${numberToHindiWords(rem)}`;
  }
  return String(n);
}

const LATIN_INDEPENDENT_VOWELS: Array<[string, string]> = [
  ['aa', 'आ'],
  ['ee', 'ई'],
  ['ii', 'ई'],
  ['oo', 'ऊ'],
  ['uu', 'ऊ'],
  ['ai', 'ऐ'],
  ['au', 'औ'],
  ['ou', 'औ'],
  ['a', 'अ'],
  ['i', 'इ'],
  ['u', 'उ'],
  ['e', 'ए'],
  ['o', 'ओ'],
];

const LATIN_MATRA_VOWELS: Array<[string, string]> = [
  ['aa', 'ा'],
  ['ee', 'ी'],
  ['ii', 'ी'],
  ['oo', 'ू'],
  ['uu', 'ू'],
  ['ai', 'ै'],
  ['au', 'ौ'],
  ['ou', 'ौ'],
  ['a', ''],
  ['i', 'ि'],
  ['u', 'ु'],
  ['e', 'े'],
  ['o', 'ो'],
];

const LATIN_CONSONANTS: Array<[string, string]> = [
  ['chh', 'छ'],
  ['ksh', 'क्ष'],
  ['kh', 'ख'],
  ['gh', 'घ'],
  ['ch', 'च'],
  ['jh', 'झ'],
  ['th', 'थ'],
  ['dh', 'ध'],
  ['ph', 'फ'],
  ['bh', 'भ'],
  ['sh', 'श'],
  ['ng', 'ंग'],
  ['k', 'क'],
  ['g', 'ग'],
  ['j', 'ज'],
  ['t', 'त'],
  ['d', 'द'],
  ['n', 'न'],
  ['p', 'प'],
  ['f', 'फ़'],
  ['b', 'ब'],
  ['m', 'म'],
  ['y', 'य'],
  ['r', 'र'],
  ['l', 'ल'],
  ['v', 'व'],
  ['w', 'व'],
  ['s', 'स'],
  ['h', 'ह'],
  ['c', 'क'],
  ['q', 'क'],
  ['z', 'ज़'],
  ['x', 'क्स'],
];

function matchPrefix(str: string, pos: number, table: Array<[string, string]>): [string, number] | null {
  for (const [pat, out] of table) {
    if (str.startsWith(pat, pos)) {
      return [out, pat.length];
    }
  }
  return null;
}

/**
 * Phonetically transliterates any remaining English/Romanized word (names, food items, etc.)
 * into Devanagari so `hi-IN` TTS (`Google हिन्दी`) never sees unknown Latin tokens
 * and never spells them out letter-by-letter.
 */
export function latinWordToDevanagari(rawWord: string): string {
  const lower = rawWord.toLowerCase();
  const dictHit = HINGLISH_WORD_TO_DEVANAGARI[lower];
  if (dictHit) return dictHit;

  let out = '';
  let i = 0;
  let prevWasConsonant = false;

  while (i < lower.length) {
    const vowelMatch = matchPrefix(lower, i, prevWasConsonant ? LATIN_MATRA_VOWELS : LATIN_INDEPENDENT_VOWELS);
    if (vowelMatch) {
      out += vowelMatch[0];
      i += vowelMatch[1];
      prevWasConsonant = false;
      continue;
    }

    const consMatch = matchPrefix(lower, i, LATIN_CONSONANTS);
    if (consMatch) {
      if (prevWasConsonant && i < lower.length - consMatch[1]) {
        // Insert virama for consonant clusters (e.g. sw -> स्व)
        out += '्';
      }
      out += consMatch[0];
      i += consMatch[1];
      prevWasConsonant = true;
      continue;
    }

    out += lower[i];
    i += 1;
    prevWasConsonant = false;
  }

  return out;
}

/**
 * Converts ALL Latin/Hinglish words (and natural amounts/counts) in a sentence into
 * Devanagari script so Google/Microsoft Hindi TTS (`hi-IN`) never encounters unknown
 * `[A-Za-z]` tokens or reads numbers like `120` digit-by-digit ("one two zero").
 */
export function convertHinglishToDevanagari(text: string): string {
  const withDevanagariWords = text.replace(/[A-Za-z]+/g, (word) => latinWordToDevanagari(word));
  return withDevanagariWords.replace(/\b(\d{1,5})\b/g, (digits) => {
    const val = Number(digits);
    return Number.isFinite(val) ? numberToHindiWords(val) : digits;
  });
}

const HINGLISH_PHRASE_OR_WORD_TO_EN: Array<[RegExp, string]> = [
  [/\bArthaVoice mein swagat hai\b/gi, 'Welcome to ArthaVoice'],
  [/\bsave ho gaya\b/gi, 'saved'],
  [/\bset ho gaya\b/gi, 'updated'],
  [/\bdelete ho gaya\b/gi, 'deleted'],
  [/\bkhul gayi hai\b/gi, 'is open'],
  [/\bkhul gaye hain\b/gi, 'are open'],
  [/\bchalu ho gaya\b/gi, 'enabled'],
  [/\bband kar diya\b/gi, 'turned off'],
  [/\bradd kar diya\b/gi, 'cancelled'],
  [/\bdarj ho gaya\b/gi, 'entered'],
  [/\bSahi hai\?\s*Haan ya Nahi bolein\.?/gi, 'Is this correct? Say Yes or No.'],
  [/\bHaan ya Nahi bolein\.?/gi, 'Say Yes or No.'],
  [/\bcashflow\b/gi, 'cash flow'],
  [/\bnamaste\b/gi, 'Hello'],
  [/\bkripya\b/gi, 'please'],
  [/\bdobara bolein\b/gi, 'please say again'],
  [/\bphir se bolein\b/gi, 'please speak again'],
  [/\brupaye\b/gi, 'rupees'],
  [/\bpratishat\b/gi, 'percent'],
  [/\baapka\b/gi, 'your'],
  [/\baapke\b/gi, 'your'],
  [/\baap\b/gi, 'you'],
  [/\bkharch\b/gi, 'spending'],
  [/\bbolein\b/gi, 'say'],
  [/\bnikal\b/gi, ''],
  [/\bhain\b/gi, ''],
  [/\bhai\b/gi, ''],
  [/\bmaaf kijiye\b/gi, 'Sorry'],
  [/\btheek hai\b/gi, 'Okay'],
  [/\bgalat\b/gi, 'Incorrect'],
  [/\bkholo\b/gi, 'open'],
  [/\bdikhao\b/gi, 'show'],
];

/**
 * Normalizes Hinglish or unspaced terms into clean English-pronounceable text
 * for desktop browsers that only have English (`en-US` / `en-GB`) TTS voices.
 */
export function sanitizeForEnglishTts(text: string): string {
  let out = text;
  for (const [pattern, replacement] of HINGLISH_PHRASE_OR_WORD_TO_EN) {
    out = out.replace(pattern, replacement);
  }
  return out.replace(/\s+/g, ' ').replace(/\s+([.,!?])/g, '$1').trim();
}

