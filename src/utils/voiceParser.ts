import type {
  Category,
  DetectedLanguage,
  HistoryTimeRange,
  ParsedVoiceResult,
  PendingExpense,
  SpeechLocale,
  TabId,
} from '../types';
import { getDateOffsetISO, getTodayISO } from './dateUtils';
import { getLocaleMessages } from './i18n';
import { hasIndicScript, transliterateIndicToLatin } from './indianTransliterate';

// Unicode zero code points for Indian scripts (each has contiguous 0..9 digits)
const INDIAN_DIGIT_BASES = [
  0x0966, // Devanagari (Hindi / Marathi) ०-९
  0x09e6, // Bengali ০-৯
  0x0a66, // Gurmukhi (Punjabi) ੦-੯
  0x0ae6, // Gujarati ૦-૯
  0x0be6, // Tamil ௦-௯
  0x0c66, // Telugu ౦-౯
  0x0ce6, // Kannada ೦-೯
  0x0d66, // Malayalam ൦-൯
] as const;

function convertIndianDigitsToAscii(text: string): string {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    let replaced = false;
    for (const base of INDIAN_DIGIT_BASES) {
      if (code >= base && code <= base + 9) {
        out += String(code - base);
        replaced = true;
        break;
      }
    }
    if (!replaced) {
      out += text[i];
    }
  }
  return out;
}

const FILLER_WORDS = new Set([
  'arre',
  'arey',
  'are',
  'umm',
  'uhh',
  'uh',
  'um',
  'haanji',
  'hanji',
  'accha',
  'acha',
  'achha',
  'dekho',
  'bhai',
  'bhaiya',
  'didi',
  'yaar',
  'matlab',
  'basically',
  'actually',
  'please',
  'ji',
  'toh',
  'to',
  'woh',
  'vo',
  'hello',
  'suno',
  'bolo',
  'aaj',
  'aaje',
  'today',
  'kal',
  'yesterday',
]);

const UNIT_NUMBERS: Record<string, number> = {
  zero: 0,
  shunya: 0,
  ek: 1,
  one: 1,
  do: 2,
  two: 2,
  be: 2,
  teen: 3,
  tin: 3,
  three: 3,
  tran: 3,
  char: 4,
  chaar: 4,
  four: 4,
  paanch: 5,
  panch: 5,
  five: 5,
  chhe: 6,
  che: 6,
  chhah: 6,
  six: 6,
  saat: 7,
  sat: 7,
  seven: 7,
  aath: 8,
  ath: 8,
  eight: 8,
  nau: 9,
  no: 9,
  nine: 9,
  das: 10,
  dus: 10,
  ten: 10,
  gyarah: 11,
  eleven: 11,
  barah: 12,
  twelve: 12,
  terah: 13,
  thirteen: 13,
  chaudah: 14,
  fourteen: 14,
  pandrah: 15,
  pandra: 15,
  fifteen: 15,
  solah: 16,
  sixteen: 16,
  satrah: 17,
  seventeen: 17,
  atharah: 18,
  eighteen: 18,
  unnis: 19,
  nineteen: 19,
  bees: 20,
  bis: 20,
  twenty: 20,
  ikkees: 21,
  baees: 22,
  tees: 30,
  tis: 30,
  thirty: 30,
  chalis: 40,
  chaalis: 40,
  forty: 40,
  pachas: 50,
  pachaas: 50,
  fifty: 50,
  saath: 60,
  sath: 60,
  sixty: 60,
  sattar: 70,
  seventy: 70,
  assi: 80,
  eighty: 80,
  nabbe: 90,
  ninety: 90,
  pachattar: 75,
  pachis: 25,
  pachhis: 25,
  pachchees: 25,
  paintalis: 45,
  pachpan: 55,
  painsath: 65,
  pachasi: 85,
  pichanve: 95,
};

const SCALE_NUMBERS: Record<string, number> = {
  sau: 100,
  so: 100,
  hundred: 100,
  hazaar: 1000,
  hazar: 1000,
  thousand: 1000,
  lakh: 100000,
  lac: 100000,
};

// Map common Hindi Devanagari words to Romanized equivalents for unified parsing
const DEVANAGARI_WORD_MAP: Record<string, string> = {
  'अरे': 'arre',
  'आज': 'aaj',
  'कल': 'kal',
  'सब्जी': 'sabzi',
  'सब्ज़ी': 'sabzi',
  'भाजी': 'bhaji',
  'साग': 'saag',
  'शाक': 'shaak',
  'ऑटो': 'auto',
  'रिक्शा': 'riksha',
  'दवाई': 'dawai',
  'दवा': 'dawa',
  'डॉक्टर': 'doctor',
  'दूध': 'doodh',
  'राशन': 'rashan',
  'किराना': 'kirana',
  'बिजली': 'bijli',
  'किराया': 'kiraya',
  'पानी': 'paani',
  'चाय': 'chai',
  'रोटी': 'roti',
  'खाना': 'khana',
  'फल': 'fruit',
  'पेट्रोल': 'petrol',
  'बस': 'bus',
  'मेट्रो': 'metro',
  'टैक्सी': 'taxi',
  'रिचार्ज': 'recharge',
  'रुपये': 'rupaye',
  'रुपए': 'rupaye',
  'पे': 'pe',
  'पर': 'pe',
  'का': 'ka',
  'के': 'ke',
  'की': 'ki',
  'में': 'me',
  'दिया': 'diya',
  'दिए': 'diye',
  'खर्च': 'kharch',
  'खर्चा': 'kharch',
  'हुआ': 'hua',
  'लगा': 'laga',
  'और': 'aur',
  'हाँ': 'haan',
  'हां': 'haan',
  'नहीं': 'nahi',
  'नही': 'nahi',
  'था': 'tha',
  'सही': 'sahi',
  'है': 'hai',
  'ठीक': 'theek',
  'बजट': 'budget',
  'खोलो': 'kholo',
  'दिखाओ': 'dikhao',
  'हिस्ट्री': 'history',
  'रिपोर्ट': 'report',
  'सुना': 'suna',
  'दो': 'do',
  'कितना': 'kitna',
  'बचा': 'bacha',
  'हफ्ते': 'hafte',
  'इस': 'is',
  'महीने': 'mahine',
  'एक': 'ek',
  'सौ': 'sau',
  'बीस': 'bees',
  'तीस': 'tees',
  'चालीस': 'chalis',
  'पचास': 'pachas',
  'साठ': 'saath',
  'सत्तर': 'sattar',
  'अस्सी': 'assi',
  'नब्बे': 'nabbe',
  'हजार': 'hazar',
  'हज़ार': 'hazar',
  'ढाई': 'dhai',
  'डेढ़': 'dedh',
  'सवा': 'sawa',
  'पौने': 'paune',
  'सेव': 'save',
  'करो': 'karo',
  'रद्द': 'cancel',
  'पिछले': 'pichle',
  'पिछला': 'pichla',
  'बीते': 'beete',
  'दिन': 'din',
  'दिनों': 'dino',
  'कैशफ्लो': 'cashflow',
  'हफ्ता': 'hafta',
  'महीना': 'mahina',
  'मदद': 'madad',
  'हटाओ': 'hatao',
  'डिलीट': 'delete',
  'लॉग': 'log',
  'आखिरी': 'aakhri',
  'सिर्फ': 'sirf',
  'सब': 'sab',
  'रोको': 'roko',
  'लॉगआउट': 'logout',
  'मेरा': 'mera',
  'नाम': 'naam',
  'जी': 'ji',
  'नमस्ते': 'namaste',
  'मैं': 'main',
  'हूँ': 'hoon',
  'हूं': 'hoon',
  'एट': 'at',
  'ऐट': 'at',
  'डॉट': 'dot',
  'जीमेल': 'gmail',
  'कॉम': 'com',
  'याहू': 'yahoo',
  'इन': 'in',
  'रुपया': 'rupaye',
  'रूपये': 'rupaye',
  'रूपए': 'rupaye',
  'रुपैया': 'rupaye',
  'खरीदा': 'kharida',
  'खरीदी': 'kharida',
  'खरीदे': 'kharida',
  'लिया': 'liya',
  'ली': 'li',
  'पी': 'pi',
  'पिया': 'piya',
  'भरवाया': 'bharwaya',
  'भरवाई': 'bharwaya',
  'भरा': 'bhara',
  'भरे': 'bhara',
  'किया': 'kiya',
  'दिये': 'diye',
  'हुई': 'hui',
  'हुए': 'hue',
  'लगी': 'lagi',
  'लगे': 'lage',
  'गया': 'gaya',
  'गए': 'gaye',
  'कॉफी': 'coffee',
  'कॉफ़ी': 'coffee',
  'नाश्ता': 'nashta',
  'कपड़े': 'kapde',
  'शॉपिंग': 'shopping',
  'ट्रेन': 'train',
  'टिकट': 'ticket',
  'डीजल': 'diesel',
  'मोबाइल': 'mobile',
  'गैस': 'gas',
  'स्कूल': 'school',
  'फीस': 'fees',
  'अस्पताल': 'hospital',
  'फूड': 'food',
  'ग्रोसरी': 'groceries',
  'ग्रोसरीज': 'groceries',
  'ट्रांसपोर्ट': 'transport',
  'हेल्थ': 'health',
  'बिल्स': 'bills',
  'सेटिंग्स': 'settings',
  'होम': 'home',
  'को': 'ko',
  'ने': 'ne',
  'से': 'se',
  'लिए': 'liye',
  'मेरी': 'meri',
  'ये': 'ye',
  'यह': 'ye',
  'सारे': 'sab',
  'रखो': 'rakho',
  'जोड़ो': 'jodo',
  'डालो': 'daalo',
  'बनाओ': 'banao',
  'शून्य': 'shunya',
  'जीरो': 'zero',
  'तीन': 'teen',
  'चार': 'char',
  'पांच': 'paanch',
  'पाँच': 'paanch',
  'छह': 'chhe',
  'छे': 'chhe',
  'छः': 'chhe',
  'सात': 'saat',
  'आठ': 'aath',
  'नौ': 'nau',
  'दस': 'das',
  'ग्यारह': 'gyarah',
  'बारह': 'barah',
  'तेरह': 'terah',
  'चौदह': 'chaudah',
  'पंद्रह': 'pandrah',
  'सोलह': 'solah',
  'सत्रह': 'satrah',
  'अठारह': 'atharah',
  'उन्नीस': 'unnis',
  'पच्चीस': 'pachis',
  'पैंतालीस': 'paintalis',
  'पचपन': 'pachpan',
  'पैंसठ': 'painsath',
  'पचहत्तर': 'pachattar',
  'पचासी': 'pachasi',
  'पचानवे': 'pichanve',
  'लाख': 'lakh',
  'लख': 'lakh',
  'लास्ट': 'last',
  'पास्ट': 'past',
  'प्रीवियस': 'previous',
  'वीक': 'week',
  'वीकली': 'weekly',
  'मंथ': 'month',
  'मंथली': 'monthly',
  'डे': 'days',
  'डेज': 'days',
  'टुडे': 'today',
  'यस्टरडे': 'yesterday',
  'दिस': 'this',
  'पिछली': 'pichle',
  'हिसाब': 'hisab',
  'मेडिकल': 'medical',
  'एंटरटेनमेंट': 'entertainment',
  'अदर्स': 'others',
  'लिमिट': 'limit',
  'सेट': 'set',
  'अपडेट': 'update',
  'टोटल': 'total',
  'बैलेंस': 'remaining',
  'बाकी': 'baki',
  'बची': 'bacha',
  'बचे': 'bacha',
  'रिमेनिंग': 'remaining',
  'लेफ्ट': 'left',
  'स्पेंड': 'spend',
  'स्पेंट': 'spent',
  'स्टेटस': 'status',
  'चेक': 'check',
  'बताओ': 'batao',
  'बता': 'bata',
  'बताइए': 'batao',
  'बताएं': 'batao',
  'कितनी': 'kitni',
  'कितने': 'kitne',
  'फिल्टर': 'filter',
  'ओनली': 'only',
  'सभी': 'sabhi',
  'शो': 'show',
  'एंट्री': 'entry',
  'रिमूव': 'remove',
  'मिटा': 'mita',
  'मिटाओ': 'mitao',
  'लेटेस्ट': 'latest',
  'रीसेंट': 'recent',
  'रेंट': 'rent',
  'बिल': 'bill',
  'इलेक्ट्रिसिटी': 'electricity',
  'रिकरिंग': 'recurring',
  'ऐड': 'add',
  'एड': 'add',
  'भर': 'bhar',
  'भरदो': 'bhar',
  'इंटरनेट': 'internet',
  'वाईफाई': 'wifi',
  'वाइफाइ': 'wifi',
  'मकान': 'makaan',
  'बजट्स': 'budgets',
  'ट्रांजैक्शन': 'transactions',
  'ट्रांजैक्शन्स': 'transactions',
  'लेजर': 'ledger',
  'रिपोर्ट्स': 'reports',
  'चार्ट': 'chart',
  'चार्ट्स': 'charts',
  'सेटिंग': 'setting',
  'प्रोफाइल': 'profile',
  'अकाउंट': 'account',
  'ओपन': 'open',
  'देखो': 'dekho',
  'जाओ': 'jao',
  'चलो': 'chalo',
  'गो': 'go',
  'वापस': 'wapas',
  'खोलिए': 'kholo',
  'दिखाइए': 'dikhao',
  'सुनाओ': 'sunao',
  'सुनाइए': 'sunao',
  'बोलो': 'bol',
  'बोल': 'bol',
  'बोलें': 'bol',
  'पढ़ो': 'read',
  'रीड': 'read',
  'हेल्प': 'help',
  'गाइड': 'guide',
  'सहायता': 'sahayata',
  'कैसे': 'kaise',
  'क्या': 'kya',
  'बोलू': 'bolu',
  'बोलूं': 'bolu',
  'करें': 'karein',
  'स्टॉप': 'stop',
  'चुप': 'chup',
  'बंद': 'band',
  'बन्द': 'band',
  'ऑफ': 'off',
  'ऑन': 'on',
  'चालू': 'chalu',
  'स्टार्ट': 'start',
  'वॉइस': 'voice',
  'आवाज': 'awaz',
  'साइन': 'sign',
  'आउट': 'out',
  'बाहर': 'bahar',
  'निकलो': 'niklo',
  'यस': 'yes',
  'ओके': 'ok',
  'कन्फर्म': 'confirm',
  'कनफर्म': 'confirm',
  'पक्का': 'pakka',
  'कर': 'kar',
  'मत': 'mat',
  'नो': 'no',
  'गलत': 'galat',
  'रॉन्ग': 'wrong',
  'छोड़ो': 'chhodo',
  'कैंसिल': 'cancel',
  'कैंसल': 'cancel',
  'चेंज': 'change',
  'बदलो': 'badlo',
  'डैशबोर्ड': 'dashboard',
  'भाषा': 'bhasha',
  'लैंग्वेज': 'language',
  'हिंदी': 'hindi',
  'हिन्दी': 'hindi',
  'हिंग्लिश': 'hinglish',
  'इंग्लिश': 'english',
  'अंग्रेजी': 'english',
  'गुजराती': 'gujarati',
  'मराठी': 'marathi',
  'तमिल': 'tamil',
  'तेलुगु': 'telugu',
  'तेलुगू': 'telugu',
  'बंगाली': 'bengali',
  'बांग्ला': 'bangla',
  'कन्नड़': 'kannada',
  'कन्नड': 'kannada',
  'मलयालम': 'malayalam',
  'पंजाबी': 'punjabi',
  'बात': 'baat',
  'स्विच': 'switch',
  'स्पीक': 'speak',
  'सेलेक्ट': 'select',
  'कैटेगरी': 'category',
  'नया': 'new',
  'नई': 'new',
  'नए': 'new',
  'एजुकेशन': 'education',
  'ट्रैवल': 'travel',
  'फिटनेस': 'fitness',
  'फुड': 'food',
  'फूद': 'food',
  'बजेट': 'budget',
  'बजते': 'budget',
  'हिस्टरी': 'history',
  'केश': 'cash',
  'फ्लो': 'flow',
  'फलो': 'flow',
  'विक': 'week',
  'इंगलिश': 'english',
  'इंग्लीश': 'english',
  'हिदी': 'hindi',
  'शोपिंग': 'shopping',
  'केटेगरी': 'category',
  'कैटिगरी': 'category',
  'रीमूव': 'remove',
  'दिलीट': 'delete',
  'सेटिग्स': 'settings',
  'सेटिंग्ज': 'settings',
  'रीपोर्ट': 'report',
  'एड्ड': 'add',
  'सबजी': 'sabzi',
  'सब्जि': 'sabzi',
  'दिखाये': 'dikhao',
  'बोलिए': 'bolo',
  'शुभ': 'shubh',
  'हैं': 'hai',
  'मेल': 'mail',
  'पॉइंट': 'point',
  'अंडरस्कोर': 'underscore',
  'डैश': 'dash',
};

const GUJARATI_WORD_MAP: Record<string, string> = {
  'આજે': 'aaj',
  'કાલે': 'kal',
  'શાક': 'shaak',
  'શાકભાજી': 'sabzi',
  'દૂધ': 'doodh',
  'દવા': 'dawai',
  'દવાઈ': 'dawai',
  'ડૉક્ટર': 'doctor',
  'ઓટો': 'auto',
  'રિક્ષા': 'riksha',
  'વીજળી': 'bijli',
  'ભાડું': 'kiraya',
  'ચા': 'chai',
  'રોટલી': 'roti',
  'જમવાનું': 'khana',
  'પેટ્રોલ': 'petrol',
  'રૂપિયા': 'rupaye',
  'ખર્ચ': 'kharch',
  'ખર્ચો': 'kharch',
  'આપ્યા': 'diya',
  'થયા': 'hua',
  'અને': 'aur',
  'હા': 'haan',
  'ના': 'nahi',
  'બજેટ': 'budget',
  'હિસ્ટ્રી': 'history',
  'રિપોર્ટ': 'report',
  'ખોલો': 'kholo',
  'બતાવો': 'dikhao',
  'કેટલા': 'kitna',
  'બાકી': 'bacha',
  'બચ્યા': 'bacha',
  'રદ': 'cancel',
  'સેવ': 'save',
  'કરો': 'karo',
};

const CATEGORY_KEYWORDS: Record<Category, string[]> = {
  Food: [
    'sabzi',
    'sabji',
    'shaak',
    'saag',
    'tarkari',
    'bhaji',
    'bhaaji',
    'roti',
    'dal',
    'daal',
    'chawal',
    'khana',
    'khaana',
    'nashta',
    'chai',
    'tea',
    'coffee',
    'tiffin',
    'hotel',
    'dhaba',
    'restaurant',
    'samosa',
    'kachori',
    'mithai',
    'sweets',
    'fruit',
    'fruits',
    'fal',
    'aam',
    'kela',
    'seb',
    'paneer',
    'dahi',
    'lunch',
    'dinner',
    'breakfast',
    'snacks',
    'food',
    'biryani',
    'thali',
    'poha',
    'idli',
    'dosa',
    'paratha',
    'puri',
    'bhel',
    'chat',
    'chaat',
    'juice',
    'lassi',
    'icecream',
  ],
  Transport: [
    'auto',
    'riksha',
    'rickshaw',
    'erikshaw',
    'bus',
    'metro',
    'train',
    'ticket',
    'cab',
    'uber',
    'ola',
    'rapido',
    'petrol',
    'diesel',
    'fuel',
    'cng',
    'parking',
    'toll',
    'taxi',
    'tempo',
    'tonga',
    'bhada',
    'travel',
    'transport',
    'safar',
    'gaadi',
    'bike',
    'scooter',
  ],
  Medical: [
    'dawai',
    'dava',
    'dawa',
    'medicine',
    'medicines',
    'tablet',
    'tablets',
    'goli',
    'doctor',
    'dr',
    'hospital',
    'clinic',
    'checkup',
    'blood',
    'xray',
    'pharmacy',
    'chemist',
    'medical',
    'ilaj',
    'chashma',
    'health',
    'test',
    'lab',
    'syrup',
  ],
  Bills: [
    'bijli',
    'electricity',
    'light',
    'gas',
    'cylinder',
    'lpg',
    'recharge',
    'mobile',
    'phone',
    'wifi',
    'internet',
    'broadband',
    'rent',
    'kiraya',
    'makaan',
    'maintenance',
    'cable',
    'dish',
    'dth',
    'emi',
    'bill',
    'bills',
    'fees',
    'school',
    'water',
    'paani',
  ],
  Groceries: [
    'doodh',
    'dudh',
    'milk',
    'atta',
    'aata',
    'rashan',
    'ration',
    'kirana',
    'groceries',
    'grocery',
    'tel',
    'oil',
    'ghee',
    'sugar',
    'cheeni',
    'namak',
    'masala',
    'sabun',
    'soap',
    'detergent',
    'surf',
    'bread',
    'anda',
    'eggs',
    'chana',
    'besan',
    'chawal',
    'supermarket',
    'dmart',
    'butter',
    'makkhan',
  ],
  Others: [],
};

const STOP_ITEM_WORDS = new Set([
  'pe',
  'par',
  'ka',
  'ke',
  'ki',
  'ko',
  'na',
  'ne',
  'me',
  'mein',
  'diya',
  'diye',
  'kharch',
  'kharcha',
  'hua',
  'hui',
  'hue',
  'laga',
  'lage',
  'lagi',
  'rupaye',
  'rupees',
  'rupee',
  'rs',
  'inr',
  'paid',
  'spent',
  'spend',
  'for',
  'on',
  'at',
  'in',
  'tha',
  'thi',
  'the',
  'karo',
  'kardo',
  'hai',
  'cost',
  'of',
  'only',
  'kharida',
  'kharidi',
  'kharide',
  'liya',
  'li',
  'pi',
  'piya',
  'bharwaya',
  'bhara',
  'kiya',
  'se',
  'liye',
  'gaya',
  'gaye',
  'jodo',
  'daalo',
  'banao',
  'mera',
  'meri',
]);

export function detectLanguage(rawText: string): DetectedLanguage {
  if (/[\u0A80-\u0AFF]/.test(rawText)) {
    return 'Gujarati';
  }
  if (/[\u0B80-\u0BFF]/.test(rawText)) {
    return 'Tamil';
  }
  if (/[\u0C00-\u0C7F]/.test(rawText)) {
    return 'Telugu';
  }
  if (/[\u0980-\u09FF]/.test(rawText)) {
    return 'Bengali';
  }
  if (/[\u0C80-\u0CFF]/.test(rawText)) {
    return 'Kannada';
  }
  if (/[\u0D00-\u0D7F]/.test(rawText)) {
    return 'Malayalam';
  }
  if (/[\u0A00-\u0A7F]/.test(rawText)) {
    return 'Punjabi';
  }
  if (/[\u0900-\u097F]/.test(rawText)) {
    return /\b(आणि|किती|झाला|खर्च|पैसे|बचत)\b/.test(rawText) ? 'Marathi' : 'Hindi';
  }
  const lower = rawText.toLowerCase();
  if (/\b(shaak|ketla|aaje|rokda|na|che|chhe)\b/.test(lower)) {
    return 'Gujarati';
  }
  if (/\b(saag|tarkari|ghano|khato|marwari|mhare)\b/.test(lower)) {
    return 'Rajasthani';
  }
  const hindiSignals =
    /\b(arre|aaj|kal|pe|ka|ki|ke|diya|kharch|hua|rupaye|sabzi|dawai|bijli|doodh|haan|nahi|tha|kitna|bacha|hafte|mahine|kholo|dikhao|suna|theek|sahi)\b/.test(
      lower,
    );
  if (hindiSignals) {
    return 'Hinglish';
  }
  return 'English';
}

function normalizeScriptAndDigits(input: string): string {
  let text = convertIndianDigitsToAscii(input);
  text = text.replace(/₹/g, ' ').replace(/(\d),(?=\d)/g, '$1');

  // Replace known Devanagari / Gujarati tokens into unified phonetic words
  if (/[\u0900-\u097F\u0A80-\u0AFF]/.test(text)) {
    text = text
      .split(/\s+/)
      .map((tok) => {
        const clean = tok.replace(/[।,?!.]/g, '');
        const deNuqta = clean.normalize('NFD').replace(/\u093C/g, '').normalize('NFC');
        return (
          DEVANAGARI_WORD_MAP[clean] ??
          DEVANAGARI_WORD_MAP[deNuqta] ??
          GUJARATI_WORD_MAP[clean] ??
          tok
        );
      })
      .join(' ');
  }

  return text;
}

/**
 * Converts Indian/English phonetic number sequences inside a token array into numeric strings.
 * E.g. ["ek", "sau", "bees"] -> ["120"], ["dhai", "sau"] -> ["250"], ["sawa", "sau"] -> ["125"]
 */
export function normalizeNumberWords(text: string): string {
  const tokens = text
    .toLowerCase()
    .replace(/(\d),(?=\d)/g, '$1')
    .replace(/([a-z])([0-9])/gi, '$1 $2')
    .replace(/([0-9])([a-z])/gi, '$1 $2')
    .replace(/[?!.,;:()]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const out: string[] = [];
  let i = 0;

  while (i < tokens.length) {
    const t = tokens[i];

    // Special Hindi fractional prefixes: sawa (1.25), dedh (1.5), dhai (2.5), paune (N-0.25), sadhe (N+0.5)
    if (t === 'sawa' || t === 'dedh' || t === 'dhai' || t === 'paune' || t === 'sadhe' || t === 'saade') {
      const next = tokens[i + 1];
      const nextNext = tokens[i + 2];

      if (t === 'dedh' && (next === 'sau' || next === 'so' || next === 'hundred')) {
        out.push('150');
        i += 2;
        continue;
      }
      if (t === 'dedh' && (next === 'hazar' || next === 'hazaar' || next === 'thousand')) {
        out.push('1500');
        i += 2;
        continue;
      }
      if (t === 'dhai' && (next === 'sau' || next === 'so' || next === 'hundred')) {
        out.push('250');
        i += 2;
        continue;
      }
      if (t === 'dhai' && (next === 'hazar' || next === 'hazaar' || next === 'thousand')) {
        out.push('2500');
        i += 2;
        continue;
      }
      if (t === 'sawa' && (next === 'sau' || next === 'so' || next === 'hundred')) {
        out.push('125');
        i += 2;
        continue;
      }
      if (t === 'paune' && (next === 'sau' || next === 'so' || next === 'hundred')) {
        out.push('75');
        i += 2;
        continue;
      }
      if (
        (t === 'sadhe' || t === 'saade') &&
        next &&
        UNIT_NUMBERS[next] !== undefined &&
        (nextNext === 'sau' || nextNext === 'so' || nextNext === 'hundred')
      ) {
        out.push(String(UNIT_NUMBERS[next] * 100 + 50));
        i += 3;
        continue;
      }
      if (
        t === 'paune' &&
        next &&
        UNIT_NUMBERS[next] !== undefined &&
        (nextNext === 'sau' || nextNext === 'so' || nextNext === 'hundred')
      ) {
        out.push(String(UNIT_NUMBERS[next] * 100 - 25));
        i += 3;
        continue;
      }
    }

    // Standalone "sau" / "so" (meaning 100) or followed by a unit like "sau bees" -> 120
    if (t === 'sau' || t === 'so') {
      const next = tokens[i + 1];
      if (next && UNIT_NUMBERS[next] !== undefined && UNIT_NUMBERS[next] < 100) {
        out.push(String(100 + UNIT_NUMBERS[next]));
        i += 2;
        continue;
      }
      out.push('100');
      i += 1;
      continue;
    }

    // Standard multi-word number phrase (e.g. "ek sau bees", "do hazaar paanch sau")
    if (UNIT_NUMBERS[t] !== undefined || /^\d+$/.test(t)) {
      let total = 0;
      let current = 0;
      let consumed = 0;
      let j = i;

      while (j < tokens.length) {
        const w = tokens[j];
        if (w === 'and' && j > i && (UNIT_NUMBERS[tokens[j + 1]] !== undefined || /^\d+$/.test(tokens[j + 1] ?? ''))) {
          j++;
          consumed++;
          continue;
        }
        if (/^\d+$/.test(w)) {
          // If we already accumulated a standalone digit without a scale, stop so "120 aur 60" doesn't merge
          if (consumed > 0 && current > 0 && tokens[j - 1] && SCALE_NUMBERS[tokens[j - 1]] === undefined) {
            break;
          }
          current += Number(w);
          consumed++;
          j++;
          continue;
        }
        if (UNIT_NUMBERS[w] !== undefined) {
          // Note: "no" means 9 ONLY if followed by scale word or preceded by number; otherwise could be English "no"
          if (w === 'no' && consumed === 0 && SCALE_NUMBERS[tokens[j + 1] ?? ''] === undefined) {
            break;
          }
          // "do" in "suna do" / "kar do" -> not a number unless followed by scale/rupaye/item
          if (w === 'do' && consumed === 0 && ['suna', 'kar', 'bata', 'de', 'dikha'].includes(tokens[i - 1] ?? '')) {
            break;
          }
          current += UNIT_NUMBERS[w];
          consumed++;
          j++;
          continue;
        }
        if (SCALE_NUMBERS[w] !== undefined) {
          const scale = SCALE_NUMBERS[w];
          if (current === 0) current = 1;
          if (scale >= 1000) {
            total += current * scale;
            current = 0;
          } else {
            current = current * scale;
          }
          consumed++;
          j++;
          continue;
        }
        break;
      }

      if (consumed > 0) {
        out.push(String(total + current));
        i += consumed;
        continue;
      }
    }

    out.push(t);
    i++;
  }

  return out.join(' ');
}

export function inferCategory(text: string): Category {
  const lower = text.toLowerCase();
  const words = lower.split(/\s+/);

  for (const cat of ['Medical', 'Transport', 'Bills', 'Groceries', 'Food'] as const) {
    const keywords = CATEGORY_KEYWORDS[cat];
    for (const word of words) {
      if (keywords.includes(word)) {
        return cat;
      }
    }
    for (const kw of keywords) {
      if (kw.length >= 4 && lower.includes(kw)) {
        return cat;
      }
    }
  }
  return 'Others';
}

function toTitleCase(str: string): string {
  return str
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

function detectCategoryMention(text: string): Category | undefined {
  const lower = text.toLowerCase();
  if (/\b(food|khana|sabzi|khane)\b/.test(lower)) return 'Food';
  if (/\b(transport|travel|auto|safar)\b/.test(lower)) return 'Transport';
  if (/\b(medical|medicine|dawai|health)\b/.test(lower)) return 'Medical';
  if (/\b(bill|bills|bijli|rent|kiraya)\b/.test(lower)) return 'Bills';
  if (/\b(grocer|groceries|grocery|rashan|kirana|doodh)\b/.test(lower)) return 'Groceries';
  if (/\b(others|other|anya)\b/.test(lower)) return 'Others';
  return undefined;
}

const BUDGET_COMMAND_NOISE = new Set([
  'set',
  'add',
  'create',
  'remove',
  'delete',
  'hatao',
  'mita',
  'mitao',
  'new',
  'naya',
  'nayi',
  'naye',
  'budget',
  'budgets',
  'category',
  'categories',
  'limit',
  'total',
  'kul',
  'poora',
  'divide',
  'split',
  'equal',
  'smart',
  'sabhi',
  'across',
  'into',
  'monthly',
  'month',
  'my',
  'mera',
  'meri',
  'ka',
  'ke',
  'ki',
  'ko',
  'me',
  'mein',
  'pe',
  'par',
  'to',
  'for',
  'of',
  'as',
  'in',
  'on',
  'a',
  'an',
  'the',
  'rupaye',
  'rupees',
  'rupee',
  'rs',
  'inr',
  'karo',
  'kardo',
  'kar',
  'rakho',
  'jodo',
  'banao',
  'daalo',
  'kholo',
  'open',
  'dikhao',
  'show',
  'dekho',
  'batao',
  'tell',
  'check',
  'please',
  'all',
  'sab',
]);

function extractBudgetCategoryCandidate(lower: string, allowCustom: boolean): Category | undefined {
  const builtIn = detectCategoryMention(lower);
  if (builtIn) return builtIn;
  if (!allowCustom) return undefined;

  const words = lower
    .replace(/\d+/g, ' ')
    .replace(/[?!.,;:()₹]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2 && !BUDGET_COMMAND_NOISE.has(w) && !FILLER_WORDS.has(w));

  if (words.length >= 1 && words.length <= 2) {
    return toTitleCase(words.join(' '));
  }
  return undefined;
}

function extractItemAndAmount(segment: string, dateISO: string, index: number): PendingExpense | null {
  const words = segment
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(Boolean);

  let amount: number | null = null;
  const itemWords: string[] = [];

  for (const w of words) {
    if (/^\d+(?:\.\d+)?$/.test(w)) {
      const val = Number(w);
      if (val > 0 && amount === null) {
        amount = Math.round(val);
        continue;
      }
    }
    if (!FILLER_WORDS.has(w) && !STOP_ITEM_WORDS.has(w)) {
      itemWords.push(w);
    }
  }

  if (amount === null || amount <= 0) {
    return null;
  }

  const rawItem = itemWords.join(' ').trim();
  const itemName = rawItem ? toTitleCase(rawItem) : 'Expense';
  const category = inferCategory(rawItem || segment);

  return {
    tempId: `pending-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    item: itemName,
    amount,
    category,
    date: dateISO,
  };
}

function parseCashflowTimeRange(lower: string, trimmed: string): HistoryTimeRange | null {
  // 1) Last N days: "last 10 days", "pichle 15 din", "10 days cashflow", "last ten days"
  const lastNDaysMatch =
    lower.match(/\b(?:last|past|pichle|pichhle|pichla|beete)\s+(\d+)\s*(?:days?|din|dino|dinon)\b/) ??
    lower.match(/\b(\d+)\s*(?:days?|din|dino|dinon)\s+(?:ka\s+)?(?:cashflow|cash\s*flow|hisab|kharch|spend|spent|history)\b/);
  if (lastNDaysMatch) {
    const days = Number(lastNDaysMatch[1]);
    if (days > 0 && days <= 3650) {
      return { kind: 'last_n_days', days };
    }
  }

  // 2) Last week: "last week", "pichle hafte", "previous week"
  if (/\b(?:last|past|previous|pichle|pichhle|pichla|beete)\s+(?:week|hafta|hafte)\b/.test(lower)) {
    return { kind: 'last_week' };
  }

  // 3) Last month: "last month", "pichle mahine", "previous month"
  if (/\b(?:last|past|previous|pichle|pichhle|pichla|beete)\s+(?:month|mahina|mahine)\b/.test(lower)) {
    return { kind: 'last_month' };
  }

  const hasCashflowOrHistoryAsk =
    trimmed.includes('?') ||
    /\b(cashflow|cash\s*flow|hisab|history|dikhao|show|batao|tell|kitna|kitni|how much|kharch hua|spent|spend)\b/.test(
      lower,
    );

  // 4) Yesterday query/cashflow (do NOT intercept "kal sabzi pe 120 diya" expense logging!)
  const looksLikeLoggedAmount = /\d/.test(lower) && /\b(pe|ka|ke|ki|diya|diye|spent|paid)\b/.test(lower);
  if (/\b(yesterday|kal)\b/.test(lower) && hasCashflowOrHistoryAsk && !looksLikeLoggedAmount) {
    return { kind: 'yesterday' };
  }

  // 5) Explicit cashflow / history with today / this week / this month
  const hasExplicitCashflowOrHistory =
    /\b(cashflow|cash\s*flow)\b/.test(lower) ||
    (/\b(history|hisab)\b/.test(lower) && /\b(dikhao|show|batao|kholo|open)\b/.test(lower));

  if (hasExplicitCashflowOrHistory) {
    if (/\b(today|aaj|aaje)\b/.test(lower)) return { kind: 'today' };
    if (/\b(this week|is hafte|week|hafte)\b/.test(lower)) return { kind: 'this_week' };
    if (/\b(this month|is mahine|month|mahine)\b/.test(lower)) return { kind: 'this_month' };
    if (/\b(cashflow|cash\s*flow)\b/.test(lower)) return { kind: 'this_month' };
  }

  return null;
}

const LANGUAGE_SWITCH_TABLE: ReadonlyArray<readonly [SpeechLocale, RegExp]> = [
  ['hi-IN', /\b(?:hindi|hinglish)\b/],
  ['en-IN', /\b(?:english|angrezi|angreji)\b/],
  ['gu-IN', /\b(?:gujarati|gujrati)\b|ગુજરાતી/],
  ['mr-IN', /\bmarathi\b|मराठी/],
  ['ta-IN', /\btamil\b|தமிழ்/],
  ['te-IN', /\btelugu\b|తెలుగు/],
  ['bn-IN', /\b(?:bengali|bangla)\b|বাংলা/],
  ['kn-IN', /\bkannada\b|ಕನ್ನಡ/],
  ['ml-IN', /\bmalayalam\b|മലയാളം/],
  ['pa-IN', /\b(?:punjabi|panjabi)\b|ਪੰਜਾਬੀ/],
];

function detectLanguageSwitchCommand(lower: string, rawTrimmed: string): SpeechLocale | null {
  if (/\d/.test(lower)) return null;

  let matchedLocale: SpeechLocale | null = null;
  for (const [locale, pattern] of LANGUAGE_SWITCH_TABLE) {
    if (pattern.test(lower) || pattern.test(rawTrimmed)) {
      matchedLocale = locale;
      break;
    }
  }
  if (!matchedLocale) return null;

  const hasLangCue =
    /\b(?:language|lang|bhasha|speak|bol|bolo|baat|switch|change|badlo|set|select|choose|convert|use|karo|kardo|kar|rakho|chalu|mode|voice|me|mein|to|in|please)\b/.test(
      lower,
    ) || /भाषा|બોલો|बोला|பேசு|మాట్లాడు|বলুন|ಮಾತನಾಡಿ|സംസാരിക്കുക|ਬੋਲੋ/.test(rawTrimmed);

  const isShortDirectName = rawTrimmed.split(/\s+/).length <= 2 || lower.split(/\s+/).length <= 2;
  return hasLangCue || isShortDirectName ? matchedLocale : null;
}

function normalizeMobilePhoneticStt(text: string): string {
  return text
    .replace(/\bhis\s+tree\b/gi, 'history')
    .replace(/\bis\s+tree\b/gi, 'history')
    .replace(/\bcash\s+follow\b/gi, 'cashflow')
    .replace(/\b(?:bajat|bajate|budge\s+it)\b/gi, 'budget')
    .replace(/\b(?:kolo|khalo)\b/gi, 'kholo')
    .replace(/\bbudget\s+(?:polo|hello)\b/gi, 'budget kholo')
    .replace(/\bhistory\s+(?:polo|hello|the\s+cow)\b/gi, 'history dikhao')
    .replace(/\b(?:subji|sabji|sabjee)\b/gi, 'sabzi');
}

export function parseVoiceInput(
  rawTranscript: string,
  options?: { awaitingConfirmation?: boolean; now?: Date },
): ParsedVoiceResult {
  const trimmed = rawTranscript.trim();
  const language = detectLanguage(trimmed);

  if (!trimmed) {
    return { kind: 'unclear_noise', reason: 'empty', language };
  }

  const normalizedScript = normalizeScriptAndDigits(trimmed);
  const normalized = normalizeMobilePhoneticStt(normalizeNumberWords(normalizedScript));
  const lower = normalized.toLowerCase();

  // Check confirmation loop intents first when awaiting confirmation
  if (options?.awaitingConfirmation) {
    if (
      /^(haan|ha|han|haanji|hanji|ho|hoy|yes|yeah|yep|save|save karo|save kar do|kar do|theek hai|thik hai|sahi hai|ok|okay|pakka|ji|ji haan|confirm|हो|होय|ஆம்|అవును|হ্যাঁ|ಹೌದು|അതെ|ਹਾਂ)$/.test(
        lower,
      ) ||
      (/\b(haan|yes|save|sahi hai|theek hai|confirm|hoy)\b/.test(lower) && !/\b(nahi|no|cancel|nako)\b/.test(lower) && !/\d/.test(lower))
    ) {
      return { kind: 'confirm_yes', language };
    }

    if (/\b(cancel|radd|mat karo|hatao|chhodo|chodo|abort|dismiss)\b/.test(lower) || /रद्द|રદ|ரத்து|రద్దు|বাতিল/.test(trimmed)) {
      return { kind: 'confirm_cancel', language };
    }

    // Bare "No" / "Nahi" / "Wrong" without a corrected amount -> ask user to repeat their words
    if (
      /^(no|noo+|nahi|nahin|na|nako|galat|galat hai|wrong|not right|sahi nahi|sahi nahi hai|nope|ना|नको|இல்லை|కాదు|না|ಇಲ್ಲ|അല്ല|ਨਹੀਂ)$/.test(
        lower,
      ) ||
      (/\b(no|nahi|nahin|nako|galat|wrong)\b/.test(lower) && !/\d/.test(lower))
    ) {
      return { kind: 'confirm_repeat', language };
    }

    // Correction pattern: "nahi sabzi 150 tha" or "no auto 80" or "sabzi 150 karo" or "nahi 150"
    if (/\b(nahi|nahin|no|galat|change|badlo|update|tha|karo)\b/.test(lower) && /\d/.test(lower)) {
      const cleanedCorr = lower
        .replace(/\b(nahi|nahin|no|galat|change|badlo|update|tha|thi|the|karo|kardo|to|pe|ka|ke|ki|rupaye|rupees|rs)\b/g, ' ')
        .trim();
      const amountMatch = cleanedCorr.match(/\d+/);
      const amount = amountMatch ? Number(amountMatch[0]) : undefined;
      const itemWords = cleanedCorr
        .replace(/\d+/g, ' ')
        .split(/\s+/)
        .filter((w) => w && !FILLER_WORDS.has(w) && !STOP_ITEM_WORDS.has(w));
      const itemName = itemWords.length > 0 ? toTitleCase(itemWords.join(' ')) : undefined;
      const category = itemName ? inferCategory(itemName) : undefined;
      return {
        kind: 'confirm_correction',
        itemName,
        amount,
        category: category && category !== 'Others' ? category : undefined,
        language,
      };
    }
  }

  // Help / Stop / Guide toggle / Logout commands
  if (/^(madad|help|guide|guide me|kya bolu|kaise use karein|sahayata)\b/.test(lower) || /\b(madad karo|help me|kya bol sakta|kya bol sakte)\b/.test(lower)) {
    return { kind: 'voice_help', language };
  }

  if (/^(roko|stop|chup|stop speaking|bas|band karo|bus karo)$/.test(lower) || /\b(bolna band|awaz band|stop reading)\b/.test(lower)) {
    return { kind: 'stop_speaking', language };
  }

  if (/\b(voice guide|guide)\b/.test(lower) && /\b(on|chalu|start|enable)\b/.test(lower)) {
    return { kind: 'toggle_guide', enabled: true, language };
  }
  if (/\b(voice guide|guide)\b/.test(lower) && /\b(off|band|stop|disable)\b/.test(lower)) {
    return { kind: 'toggle_guide', enabled: false, language };
  }

  if (/\b(logout|log out|sign out|bahar niklo)\b/.test(lower)) {
    return { kind: 'logout', language };
  }

  const targetLocale = detectLanguageSwitchCommand(lower, trimmed);
  if (targetLocale) {
    return { kind: 'change_language', locale: targetLocale, language };
  }

  // Set budget or add custom budget category by voice:
  // e.g. "Food budget 5000 karo", "Shopping budget 3000 karo", "Add budget category Education"
  if (/\b(budget|limit|category)\b/.test(lower) && !/\b(kitna|bacha|remaining|how much|left|status|delete|hatao|remove)\b/.test(lower)) {
    const hasAmount = /\d+/.test(lower);
    const hasNewCategoryVerb = /\b(add|create|new|banao|jodo|daalo|set|karo|rakho)\b/.test(lower);
    const isNavWord = /\b(kholo|open|dikhao|show|dekho|batao)\b/.test(lower);

    if (hasAmount) {
      const amtMatch = lower.match(/\d+/);
      const amount = amtMatch ? Number(amtMatch[0]) : NaN;
      const explicitCategory = detectCategoryMention(lower);
      if (!explicitCategory && /\b(monthly|total|kul|all|poora|divide|split|equal)\b/.test(lower)) {
        if (!Number.isNaN(amount) && amount >= 0) {
          return {
            kind: 'set_total_budget',
            amount: Math.round(amount),
            mode: /\bequal\b/.test(lower) ? 'equal' : 'smart',
            language,
          };
        }
      }
      const budgetCat = explicitCategory ?? extractBudgetCategoryCandidate(lower, true);
      if (budgetCat && !Number.isNaN(amount) && amount >= 0) {
        return { kind: 'set_budget', category: budgetCat, amount: Math.round(amount), language };
      }
    } else if (hasNewCategoryVerb && !isNavWord && /\bcategory\b/.test(lower)) {
      const newCat = extractBudgetCategoryCandidate(lower, true);
      if (newCat) {
        return { kind: 'set_budget', category: newCat, amount: 0, isNewCategory: true, language };
      }
    }
  }

  // Add recurring shortcut by voice: e.g. "Add recurring Milk 60", "Recurring Wi-Fi 500 add karo"
  if (
    /\b(?:recurring|shortcut)\b/.test(lower) &&
    /\d+/.test(lower) &&
    !/\b(delete|hatao|remove|mita|mitao)\b/.test(lower)
  ) {
    const amtMatch = lower.match(/\d+/);
    const amount = amtMatch ? Number(amtMatch[0]) : NaN;
    const labelWords = lower
      .replace(/\d+/g, ' ')
      .replace(/\b(?:recurring|shortcut|expense|expenses|add|new|create|save|karo|kardo|kar|jodo|banao|set|for|of|ka|ke|ki|ko|mein|me|rupaye|rupees|rs|inr|please)\b/g, ' ')
      .trim()
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !FILLER_WORDS.has(w) && !STOP_ITEM_WORDS.has(w));
    if (labelWords.length > 0 && !Number.isNaN(amount) && amount > 0) {
      const label = toTitleCase(labelWords.join(' '));
      return {
        kind: 'add_recurring',
        label,
        amount: Math.round(amount),
        category: inferCategory(label),
        language,
      };
    }
  }

  // Remove recurring shortcut by voice: e.g. "Remove Milk recurring", "Delete recurring Rent", "Milk recurring hatao"
  if (
    /\b(?:recurring|shortcut)\b/.test(lower) &&
    /\b(delete|hatao|remove|mita|mitao)\b/.test(lower)
  ) {
    const kwWords = lower
      .replace(/\b(?:recurring|shortcut|expense|expenses|delete|hatao|remove|mita|mitao|karo|kardo|from|se|ka|ke|ki|ko|please)\b/g, ' ')
      .trim();
    if (kwWords) {
      return { kind: 'remove_recurring', keyword: kwWords, language };
    }
  }

  // Log recurring expense by voice: e.g. "Doodh log karo", "Rent add karo", "Bijli bill bhar do"
  if (
    /\b(log|recurring|bhar|add)\b/.test(lower) &&
    !/\d/.test(lower) &&
    !/\b(delete|hatao|remove|mita|mitao)\b/.test(lower) &&
    /\b(doodh|milk|rent|kiraya|makaan|bijli|electricity|recharge|mobile|phone|wifi|internet|broadband|gas|paani|water)\b/.test(lower)
  ) {
    const kwMatch = lower.match(/\b(doodh|milk|rent|kiraya|makaan|bijli|electricity|recharge|mobile|phone|wifi|internet|broadband|gas|paani|water)\b/);
    if (kwMatch) {
      return { kind: 'log_recurring', keyword: kwMatch[1], language };
    }
  }

  // Filter History by category: "Sirf Food dikhao", "Show only Transport", "Sab dikhao"
  if (/\b(sab dikhao|show all|all categories|saare dikhao|sabhi dikhao|filter hatao)\b/.test(lower)) {
    return { kind: 'filter_history_category', category: 'All', language };
  }
  if (/\b(sirf|only|filter)\b/.test(lower) && detectCategoryMention(lower)) {
    const filterCat = detectCategoryMention(lower);
    if (filterCat) {
      return { kind: 'filter_history_category', category: filterCat, language };
    }
  }

  // Remove a budget category by voice: e.g. "Remove Shopping budget category", "Delete Education category", "Others budget hatao"
  if (
    /\b(budget|category)\b/.test(lower) &&
    /\b(delete|hatao|remove|mita|mitao)\b/.test(lower) &&
    !/\b(entry|transaction|kharch|aakhri|akhri|last|recent)\b/.test(lower)
  ) {
    const removeCat = extractBudgetCategoryCandidate(lower, true);
    if (removeCat) {
      return { kind: 'remove_budget_category', category: removeCat, language };
    }
  }

  // Delete entry in History by voice: "Aakhri kharch delete karo", "Delete last entry", "Sabzi delete karo"
  if (/\b(delete|hatao|remove|mita|mitao)\b/.test(lower)) {
    if (/\b(aakhri|akhri|last|latest|recent)\b/.test(lower)) {
      return { kind: 'delete_history_item', target: 'last', language };
    }
    const targetWords = lower
      .replace(/\b(delete|hatao|remove|mita|mitao|karo|kardo|entry|kharch|history|se|ko|ka|please)\b/g, ' ')
      .trim();
    return {
      kind: 'delete_history_item',
      target: targetWords || 'last',
      language,
    };
  }

  // Time-period cashflow queries (opens History tab + replies with period cashflow)
  const cashflowRange = parseCashflowTimeRange(lower, trimmed);
  if (cashflowRange) {
    return { kind: 'cashflow_history', timeRange: cashflowRange, language };
  }

  // Conversational financial queries (check before nav so "Food budget batao" highlights Food budget)
  const isQuestion =
    trimmed.includes('?') ||
    /\b(kitna|kitni|kitne|how much|bacha|remaining|baki|left|total|status|batao|bata|tell|check)\b/.test(lower);

  if (isQuestion) {
    const category = detectCategoryMention(lower);
    if (category && /\b(budget|bacha|remaining|baki|left|limit)\b/.test(lower)) {
      return { kind: 'query', queryType: 'category_budget', category, language };
    }
    if (category && /\b(kharch|spend|spent|hua)\b/.test(lower)) {
      return { kind: 'query', queryType: 'category_spend', category, language };
    }
    if (/\b(hafta|hafte|week|weekly|7 days|saat din)\b/.test(lower)) {
      return { kind: 'query', queryType: 'week', language };
    }
    if (/\b(aaj|today|aaje)\b/.test(lower)) {
      return { kind: 'query', queryType: 'today', language };
    }
    if (/\b(mahina|mahine|month|monthly)\b/.test(lower) && !/\b(report|reports|chart|charts)\b/.test(lower)) {
      return { kind: 'query', queryType: 'month', language };
    }
    if (/\b(budget|bacha|remaining|left)\b/.test(lower)) {
      return { kind: 'query', queryType: 'total_budget', language };
    }
    if (/\b(kharch|spend|spent|hua|hisab)\b/.test(lower)) {
      return { kind: 'query', queryType: 'week', language };
    }
  }

  // Navigation commands (also handles "Report batao", "Report suna do", "Budget dikhao", "History")
  const navTab: TabId | null =
    ((/\b(budget|budgets)\b/.test(lower) && /\b(kholo|open|dikhao|show|dekho|tab|check|jao|chalo|go)\b/.test(lower)) ||
      /^(budget|budgets|budget tab)$/.test(lower))
      ? 'budgets'
      : ((/\b(history|hisab|ledger|transactions)\b/.test(lower) && /\b(kholo|open|dikhao|show|dekho|tab|batao|jao|chalo|go)\b/.test(lower)) ||
          /^(history|hisab|transactions|history tab)$/.test(lower))
        ? 'history'
        : /\b(report|reports|chart|charts)\b/.test(lower)
          ? 'reports'
          : ((/\b(settings|setting|profile|account)\b/.test(lower) && /\b(kholo|open|dikhao|show|dekho|tab|jao|chalo|go)\b/.test(lower)) ||
              /^(settings|setting|profile|account|settings tab)$/.test(lower))
            ? 'settings'
            : ((/\b(home|dashboard|wapas)\b/.test(lower) && /\b(kholo|open|jao|chalo|go|dikhao|show)\b/.test(lower)) ||
                /^(home|dashboard|home tab)$/.test(lower))
              ? 'home'
              : null;

  if (navTab) {
    const readReport = navTab === 'reports' && /\b(suna|sunao|read|bol|speak|batao)\b/.test(lower);
    return { kind: 'navigate', tab: navTab, readReport, language };
  }

  // Expense extraction
  const now = options?.now ?? new Date();
  const isYesterday = /\b(kal|yesterday)\b/.test(lower) && !/\b(aaj|today|aaje)\b/.test(lower);
  const dateISO = isYesterday ? getDateOffsetISO(-1, now) : getTodayISO(now);

  // Clean fillers while keeping numbers & item words
  const tokensWithoutFillers = normalized
    .split(/\s+/)
    .filter((w) => !FILLER_WORDS.has(w))
    .join(' ');

  // Split multi-item segments on "aur", "and", "phir", "fir", "plus", ",", "&"
  const rawSegments = tokensWithoutFillers
    .split(/\b(?:aur|and|phir|fir|plus|tatha|evam)\b|[,;&+]/i)
    .map((s) => s.trim())
    .filter(Boolean);

  const items: PendingExpense[] = [];
  rawSegments.forEach((seg, idx) => {
    const parsed = extractItemAndAmount(seg, dateISO, idx);
    if (parsed) {
      items.push(parsed);
    }
  });

  if (items.length > 0) {
    return {
      kind: 'expenses',
      items,
      language,
      cleanedText: tokensWithoutFillers,
    };
  }

  // If user mentioned a known item/expense word without any amount, treat as cut-off/noisy speech (do NOT guess!)
  const hasKnownCategoryWord =
    inferCategory(lower) !== 'Others' || /\b(kharch|diya|rupaye|spent|paid)\b/.test(lower);

  if (hasKnownCategoryWord && !/\d/.test(lower)) {
    return { kind: 'unclear_noise', reason: 'missing_amount', language };
  }

  // Very short / gibberish / single filler
  const meaningfulWords = lower
    .split(/\s+/)
    .filter((w) => w.length > 1 && !FILLER_WORDS.has(w) && !STOP_ITEM_WORDS.has(w));
  if (meaningfulWords.length === 0) {
    return { kind: 'unclear_noise', reason: 'noisy', language };
  }

  return { kind: 'unrecognized', language };
}

export function buildConfirmationSpeech(
  items: PendingExpense[],
  locale: SpeechLocale = 'hi-IN',
): string {
  const msgs = getLocaleMessages(locale);
  const parts = items.map((it) => `${it.item}, ${Math.round(it.amount)} ${msgs.currencyWord}.`);
  return `${parts.join(' ')} ${msgs.confirmSuffix}`;
}

export type LoginVoiceStep = 'mobile' | 'pin' | 'name' | 'email' | 'otp' | 'new_pin';

export type LoginVoiceIntent =
  | { kind: 'mobile'; mobile: string }
  | { kind: 'pin'; pin: string }
  | { kind: 'name'; name: string }
  | { kind: 'email'; email: string }
  | { kind: 'otp'; otp: string }
  | { kind: 'new_pin'; pin: string }
  | { kind: 'change_name' }
  | { kind: 'change_email' }
  | { kind: 'forgot_pin' }
  | { kind: 'back_to_login' }
  | { kind: 'resend_otp' }
  | { kind: 'help' }
  | { kind: 'unclear' };

const EMAIL_DOMAIN_FIXES: Record<string, string> = {
  gmial: 'gmail',
  gamil: 'gmail',
  gmal: 'gmail',
  gmaill: 'gmail',
  gmai: 'gmail',
  gmailo: 'gmail',
  'g-mail': 'gmail',
  jimail: 'gmail',
  jmail: 'gmail',
  geemail: 'gmail',
  gemail: 'gmail',
  jeemail: 'gmail',
  gamel: 'gmail',
  gamail: 'gmail',
  gemial: 'gmail',
  gmeal: 'gmail',
  zeemail: 'gmail',
  cmail: 'gmail',
  googlemail: 'gmail',
  yaho: 'yahoo',
  yhoo: 'yahoo',
  yaahoo: 'yahoo',
  yahho: 'yahoo',
  ymail: 'yahoo',
  hotmial: 'hotmail',
  hotmal: 'hotmail',
  hotmaill: 'hotmail',
  outlok: 'outlook',
  outllok: 'outlook',
  autlook: 'outlook',
  rediff: 'rediffmail',
  redifmail: 'rediffmail',
  rediffmal: 'rediffmail',
  icluod: 'icloud',
  icoud: 'icloud',
};

const EMAIL_DIGIT_WORDS: Record<string, string> = {
  zero: '0',
  oh: '0',
  one: '1',
  ek: '1',
  two: '2',
  do: '2',
  three: '3',
  teen: '3',
  four: '4',
  char: '4',
  five: '5',
  paanch: '5',
  panch: '5',
  six: '6',
  chhe: '6',
  seven: '7',
  saat: '7',
  eight: '8',
  aath: '8',
  nine: '9',
  nau: '9',
  ten: '10',
  das: '10',
  eleven: '11',
  twelve: '12',
  thirteen: '13',
  fourteen: '14',
  fifteen: '15',
  sixteen: '16',
  seventeen: '17',
  eighteen: '18',
  nineteen: '19',
  twenty: '20',
  bees: '20',
  thirty: '30',
  tees: '30',
  forty: '40',
  chalis: '40',
  fifty: '50',
  pachas: '50',
  sixty: '60',
  seventy: '70',
  eighty: '80',
  ninety: '90',
};

function expandEmailSpokenMultipliers(tokens: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if ((tok === 'double' || tok === 'triple') && tokens[i + 1]) {
      const repeat = tok === 'double' ? 2 : 3;
      const next = EMAIL_DIGIT_WORDS[tokens[i + 1]] ?? tokens[i + 1];
      out.push(next.repeat(repeat));
      i += 1;
      continue;
    }
    out.push(EMAIL_DIGIT_WORDS[tok] ?? tok);
  }
  return out;
}

function transliterateIndianNameOrEmail(text: string): string {
  if (!hasIndicScript(text)) return text;
  return text
    .split(/\s+/)
    .map((tok) =>
      hasIndicScript(tok)
        ? transliterateIndicToLatin(tok)
            .replace(/aa/gi, 'a')
            .replace(/ee(?=\b)/gi, 'i')
            .replace(/oo/gi, 'u')
        : tok,
    )
    .join(' ');
}

export function normalizeSpokenEmail(raw: string): string | null {
  let base = normalizeScriptAndDigits(raw)
    .trim()
    .toLowerCase()
    .replace(
      /^(?:mera email|mera mail|my email id is|my email is|email address is|email id is|email is|email id|mail id|email|mail|id)\s+/i,
      '',
    )
    .replace(/\s+(?:hai|he|hain|please|ok|okay|karo|kardo|bhejo|send)$/i, '');

  base = transliterateIndianNameOrEmail(base).toLowerCase();

  let cleaned = base
    .replace(/\b(?:at the rate of|at the rate|at rate|add the rate|add rate|@ the rate|@ rate|at)\b/g, ' @ ')
    .replace(/\batgmail\b/g, '@gmail')
    .replace(/\batyahoo\b/g, '@yahoo')
    .replace(/\b(?:dotcom)\b/g, '.com')
    .replace(/\b(?:dotin)\b/g, '.in')
    .replace(/\b(?:dotco)\b/g, '.co')
    .replace(/\b(?:underscore|under score)\b/g, '_')
    .replace(/\b(?:hyphen|dash|minus)\b/g, '-')
    .replace(/\b(?:dot|daught|daad|point|comma)\b/g, '.')
    .replace(/,/g, '.');

  cleaned = expandEmailSpokenMultipliers(cleaned.split(/\s+/).filter(Boolean))
    .join('')
    .replace(/\s+/g, '');

  // Normalize missing dot before known TLD right after a known email provider (e.g. "yash@gmailcom" or "yash gmail com")
  cleaned = cleaned.replace(
    /(gmail|gamil|gmial|yahoo|yaho|hotmail|outlook|rediffmail|icloud|protonmail)(co\.in|com|in|org|net|edu)$/i,
    '$1.$2',
  );

  // If speech missed '@' right before a known provider domain, insert it
  if (!cleaned.includes('@')) {
    cleaned = cleaned.replace(
      /(gmail|gamil|gmial|jmail|gamel|gamail|yahoo|yaho|hotmail|outlook|rediffmail|rediff|icloud|protonmail)\./,
      '@$1.',
    );
  }

  const atParts = cleaned.split('@');
  if (atParts.length !== 2 || !atParts[0] || !atParts[1]) {
    return null;
  }

  const localPart = atParts[0].replace(/[^a-z0-9._+-]/g, '');
  let domainPart = atParts[1].replace(/[^a-z0-9.-]/g, '').replace(/\.{2,}/g, '.');

  // Fix common Indian speech-to-text domain typos (e.g. gmial.com -> gmail.com)
  const domainSegments = domainPart.split('.');
  if (domainSegments[0] && EMAIL_DOMAIN_FIXES[domainSegments[0]]) {
    domainSegments[0] = EMAIL_DOMAIN_FIXES[domainSegments[0]];
  }
  // Fix missing dot inside co.in (e.g. yahoo.coin -> yahoo.co.in) or TLD typos
  const lastIdx = domainSegments.length - 1;
  if (domainSegments[lastIdx] === 'con' || domainSegments[lastIdx] === 'comm' || domainSegments[lastIdx] === 'cmo') {
    domainSegments[lastIdx] = 'com';
  } else if (domainSegments[lastIdx] === 'coin') {
    domainSegments[lastIdx] = 'co.in';
  }
  domainPart = domainSegments.join('.');

  const candidate = `${localPart}@${domainPart}`;
  if (/^[a-z0-9._+-]+@[a-z0-9-]+(?:\.[a-z0-9-]{2,})+$/.test(candidate)) {
    return candidate;
  }
  return null;
}

const NAME_PREFIX_REGEX =
  /^(?:namaste|hello|hi|arre|arey|umm|uhh|haan|haanji|ji|yes|ok|okay|please|mera|meri|shubh|naam|my|name|is|hai|he|hain|i|am|im|i'm|this|side|myself|main|call|me|its|it's|that|the|called|shri|shree|mr|mrs|ms|dr|sir|madam|bhai)\b[\s,:-]*/i;
const NAME_SUFFIX_REGEX =
  /[\s,]+(?:hai|he|hain|hoon|hu|ji|sir|madam|please|ok|okay|karo|kardo|bol raha hoon|bol rahi hoon|bol rha hoon|speaking)$/i;

function extractIndianName(raw: string): string | null {
  let text = normalizeScriptAndDigits(raw)
    .replace(/[0-9?!,।;:"'()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  text = transliterateIndianNameOrEmail(text);

  // Repeatedly strip polite intro phrases ("Namaste ji mera naam Harshvardhan hai")
  let prev = '';
  while (text && text !== prev) {
    prev = text;
    text = text.replace(NAME_PREFIX_REGEX, '').trim();
    text = text.replace(NAME_SUFFIX_REGEX, '').trim();
  }

  // Clean trailing dots except initials like "S. K. Verma"
  text = text.replace(/\.+$/, '').trim();
  if (text.length < 2) return null;

  return toTitleCase(text);
}

export function parseLoginVoiceCommand(
  rawTranscript: string,
  context: {
    hasMobile: boolean;
    hasPin: boolean;
    hasName: boolean;
    hasEmail: boolean;
    hasOtpSent: boolean;
    forgotMode?: boolean;
    hasOtpInput?: boolean;
  },
): LoginVoiceIntent {
  const trimmed = rawTranscript.trim();
  if (!trimmed) return { kind: 'unclear' };

  const normalizedScript = normalizeScriptAndDigits(trimmed);
  const normalized = normalizeNumberWords(normalizedScript).toLowerCase();

  if (/\b(help|madad|guide|kya bolu)\b/.test(normalized)) {
    return { kind: 'help' };
  }

  if (/\b(change name|wrong name|naam badlo|galat naam|name change)\b/.test(normalized)) {
    return { kind: 'change_name' };
  }
  if (/\b(change email|wrong email|email badlo|galat email|mail badlo|email change)\b/.test(normalized)) {
    return { kind: 'change_email' };
  }

  if (
    /\b(forgot pin|forget pin|forgot password|forget password|pin bhool|password bhool|reset pin|reset password|change pin|change password|pin badalna|pin badlo)\b/.test(
      normalized,
    )
  ) {
    return { kind: 'forgot_pin' };
  }

  if (
    context.forgotMode &&
    /\b(back to login|cancel reset|login screen|wapas login|pin reset cancel)\b/.test(normalized)
  ) {
    return { kind: 'back_to_login' };
  }

  const digitsOnly = normalized.replace(/\D/g, '');

  // Forgot PIN voice flow: mobile -> email -> otp -> new_pin
  if (context.forgotMode) {
    if (!context.hasMobile) {
      if (digitsOnly.length === 10) {
        return { kind: 'mobile', mobile: digitsOnly };
      }
      return { kind: 'unclear' };
    }
    if (!context.hasOtpSent) {
      const email = normalizeSpokenEmail(normalizedScript);
      if (email) {
        return { kind: 'email', email };
      }
      return { kind: 'unclear' };
    }
    if (/\b(resend|dobara bhejo|new otp|naya otp|phir se bhejo)\b/.test(normalized)) {
      return { kind: 'resend_otp' };
    }
    if (!context.hasOtpInput) {
      if (digitsOnly.length === 6) {
        return { kind: 'otp', otp: digitsOnly };
      }
      return { kind: 'unclear' };
    }
    if (digitsOnly.length === 4) {
      return { kind: 'new_pin', pin: digitsOnly };
    }
    return { kind: 'unclear' };
  }

  // Ask & accept ONLY ONE value per step:
  // Step 1: 10-digit mobile number
  if (!context.hasMobile) {
    if (digitsOnly.length === 10) {
      return { kind: 'mobile', mobile: digitsOnly };
    }
    return { kind: 'unclear' };
  }

  // Step 2: 4-digit PIN
  if (!context.hasPin) {
    if (digitsOnly.length === 4) {
      return { kind: 'pin', pin: digitsOnly };
    }
    return { kind: 'unclear' };
  }

  // Step 3: User Name (handles complicated Indian names & multi-word polite intros)
  if (!context.hasName) {
    if (digitsOnly.length > 0 && trimmed.replace(/\d/g, '').trim().length < 2) {
      return { kind: 'unclear' };
    }
    const extracted = extractIndianName(trimmed);
    if (extracted) {
      return { kind: 'name', name: extracted };
    }
    return { kind: 'unclear' };
  }

  // Step 4: Email Address (handles spoken "at"/"dot", commas like @gmial,com, and domain typos)
  if (!context.hasEmail) {
    const email = normalizeSpokenEmail(normalizedScript);
    if (email) {
      return { kind: 'email', email };
    }
    return { kind: 'unclear' };
  }

  // Step 5: 6-digit real Email OTP verification
  if (context.hasOtpSent) {
    if (/\b(resend|dobara bhejo|new otp|naya otp|phir se bhejo)\b/.test(normalized)) {
      return { kind: 'resend_otp' };
    }
    if (digitsOnly.length === 6) {
      return { kind: 'otp', otp: digitsOnly };
    }
    return { kind: 'unclear' };
  }

  return { kind: 'unclear' };
}
