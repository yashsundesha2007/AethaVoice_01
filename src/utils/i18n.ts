import type { SpeechLocale, TabId } from '../types';
import {
  hasIndicScript,
  sanitizeForEnglishTts,
  transliterateIndicToLatin,
} from './indianTransliterate';

export interface LocaleMessages {
  greetingWord: string;
  currencyWord: string;
  navTabs: Record<TabId, string>;
  tabGuides: Record<TabId, { shortHint: string; spokenGuide: string }>;
  saved: string;
  cancelled: string;
  repeatWords: string;
  lowClarity: string;
  clarifyIntent: string;
  guideOn: string;
  guideOff: string;
  langSwitched: string;
  reportOpened: string;
  openedTabSuffix: string;
  confirmSuffix: string;
  voiceGuideOn: string;
  voiceGuideOff: string;
  listeningLabel: string;
  speakingLabel: string;
  tapMicLabel: string;
  sampleExample: string;
  todaySpendLabel: string;
  monthSpendLabel: string;
  quietModeTitle: string;
  saveButton: string;
  cancelButton: string;
  rupeesWord: string;
  totalSpendPrefix: string;
  todayPrefix: string;
  weekPrefix: string;
  monthPrefix: string;
  budgetAlertExceeded: (cat: string) => string;
  budgetAlertWarning: (cat: string, pct: number) => string;
}

export interface LocaleUiLabels {
  hearGuideBtn: string;
  guideOnBtn: string;
  guideOffBtn: string;
  stopBtn: string;
  listenBtn: string;
  showAllBtn: string;
  quickInputPlaceholder: string;
  historyTitle: string;
  budgetsTitle: string;
  reportsTitle: string;
  readReportBtn: string;
  stopReportBtn: string;
  totalSpentCard: string;
  remainingBudgetCard: string;
  topCategoryCard: string;
  remainingWord: string;
  overWord: string;
}

export type FullLocaleMessages = LocaleMessages & LocaleUiLabels;

const LOCALE_MESSAGES: Record<SpeechLocale, LocaleMessages> = {
  'hi-IN': {
    greetingWord: 'Namaste',
    currencyWord: 'rupaye',
    navTabs: {
      home: 'Voice Home',
      history: 'History',
      budgets: 'Budgets',
      reports: 'Reports',
      settings: 'Settings',
    },
    tabGuides: {
      home: {
        shortHint:
          'Say an expense ("Sabzi 120 aur auto 60"), ask cash flow ("Last week cash flow"), or say "Madad".',
        spokenGuide:
          'Aap Voice Home par hain. Kharch likhne ke liye bolein jaise, Sabzi pe 120 rupaye diya. Ya hisab poochne ke liye bolein, Last week cash flow dikhao.',
      },
      history: {
        shortHint:
          'Say "Last 10 days cash flow", "Sirf Food dikhao", "Sab dikhao", or "Aakhri kharch delete karo".',
        spokenGuide:
          'History khul gayi hai. Aap Last week cash flow, Last 10 days cash flow, Sirf Food dikhao, ya Aakhri kharch delete karo bol sakte hain.',
      },
      budgets: {
        shortHint:
          'Say "Food budget 5000 karo", "Doodh log karo", "Rent log karo", or "Home kholo".',
        spokenGuide:
          'Budgets aur Recurring khul gaye hain. Aap Food budget 5000 karo, ya Doodh log karo bol sakte hain.',
      },
      reports: {
        shortHint: 'Say "Report suna do" to hear the breakdown, "Roko" to stop, or "Home kholo".',
        spokenGuide:
          'Reports khul gayi hai. Poori report sunne ke liye Report suna do bolein, ya Home kholo bolein.',
      },
      settings: {
        shortHint: 'Edit your name, email, mobile number, change 4-digit PIN, or switch language.',
        spokenGuide:
          'Settings khul gayi hai. Yahan aap apna naam, email, mobile number, PIN aur bhasha badal sakte hain.',
      },
    },
    saved: 'Save ho gaya.',
    cancelled: 'Theek hai, radd kar diya.',
    repeatWords: 'Theek hai, kripya apne shabd dobara bolein.',
    lowClarity: 'Maaf kijiye, awaaz saaf nahi aayi. Kripya phir se bolein.',
    clarifyIntent: 'Kya aap kharch likhna chahte hain ya hisab poochna chahte hain?',
    guideOn: 'Voice guide chalu ho gaya.',
    guideOff: 'Voice guide band kar diya.',
    langSwitched: 'Bhasha Hindi aur Hinglish par set ho gayi hai.',
    reportOpened: 'Report khol diya aur suna raha hoon.',
    openedTabSuffix: 'khol diya.',
    confirmSuffix: 'Sahi hai? Haan ya Nahi bolein.',
    voiceGuideOn: 'ON (Chalu)',
    voiceGuideOff: 'OFF (Band)',
    listeningLabel: 'Sun raha hoon... Boliye (Listening...)',
    speakingLabel: 'Bol raha hoon... (Speaking...)',
    tapMicLabel: 'Tap Mic & Speak (Bolne ke liye dabayein)',
    sampleExample: 'Example: "Arre aaj sabzi pe 120 aur auto ka 60 diya"',
    todaySpendLabel: "Today's Spend (Aaj)",
    monthSpendLabel: 'This Month (Is Mahine)',
    quietModeTitle: 'Speak via Text / Quick Voice Phrases (Quiet Room Mode)',
    saveButton: 'Haan, Save Karo',
    cancelButton: 'Radd Karein',
    rupeesWord: 'rupaye',
    totalSpendPrefix: 'Aapka kul kharch',
    todayPrefix: 'Aaj aapka kul kharch',
    weekPrefix: 'Is hafte aapka kul kharch',
    monthPrefix: 'Is mahine aapka kul kharch',
    budgetAlertExceeded: (cat) => `Chetavni! Aapka ${cat} budget poora ho chuka hai.`,
    budgetAlertWarning: (cat, pct) => `Savdhaan! Aapka ${cat} budget ${pct} pratishat kharch ho chuka hai.`,
  },
  'en-IN': {
    greetingWord: 'Hello',
    currencyWord: 'rupees',
    navTabs: {
      home: 'Voice Home',
      history: 'History',
      budgets: 'Budgets',
      reports: 'Reports',
      settings: 'Settings',
    },
    tabGuides: {
      home: {
        shortHint: 'Say an expense ("Vegetables 120 and auto 60"), ask spending, or say "Help".',
        spokenGuide:
          'You are on Voice Home. Speak an expense like, Vegetables 120, or ask Last week cash flow.',
      },
      history: {
        shortHint: 'Say "Last 10 days cash flow", "Show only Food", or "Delete last entry".',
        spokenGuide:
          'History is open. You can say Last week cash flow, Show only Food, or Delete last entry.',
      },
      budgets: {
        shortHint: 'Say "Set Food budget 5000", "Log milk", or "Open home".',
        spokenGuide:
          'Budgets and Recurring expenses are open. Say Set Food budget 5000 or Log milk.',
      },
      reports: {
        shortHint: 'Say "Read report" to hear the summary, "Stop" to pause, or "Open home".',
        spokenGuide: 'Reports is open. Say Read report to hear the breakdown, or Open home.',
      },
      settings: {
        shortHint: 'Update profile details, change PIN, or choose your preferred Indian language.',
        spokenGuide:
          'Settings is open. Here you can update your profile, change your 4-digit PIN, or pick your language.',
      },
    },
    saved: 'Saved successfully.',
    cancelled: 'Okay, cancelled.',
    repeatWords: 'Okay, please repeat your words clearly.',
    lowClarity: 'Sorry, your voice was unclear. Please speak again.',
    clarifyIntent: 'Would you like to log an expense or ask about your spending?',
    guideOn: 'Voice guide is now enabled.',
    guideOff: 'Voice guide has been turned off.',
    langSwitched: 'Language switched to English (India).',
    reportOpened: 'Opening Reports and reading it out.',
    openedTabSuffix: 'opened.',
    confirmSuffix: 'Is this correct? Say Yes or No.',
    voiceGuideOn: 'ON',
    voiceGuideOff: 'OFF',
    listeningLabel: 'Listening... Please speak',
    speakingLabel: 'Speaking...',
    tapMicLabel: 'Tap Mic & Speak',
    sampleExample: 'Example: "Vegetables 120 and auto 60"',
    todaySpendLabel: "Today's Spend",
    monthSpendLabel: 'This Month Spend',
    quietModeTitle: 'Speak via Text / Quick Voice Phrases',
    saveButton: 'Yes, Save',
    cancelButton: 'Cancel',
    rupeesWord: 'rupees',
    totalSpendPrefix: 'Total spend is',
    todayPrefix: 'Today total spend is',
    weekPrefix: 'This week total spend is',
    monthPrefix: 'This month total spend is',
    budgetAlertExceeded: (cat) => `Alert! Your ${cat} budget has been exceeded.`,
    budgetAlertWarning: (cat, pct) => `Heads up! Your ${cat} budget is ${pct} percent used.`,
  },
  'gu-IN': {
    greetingWord: 'નમસ્તે',
    currencyWord: 'રૂપિયા',
    navTabs: {
      home: 'વોઇસ હોમ',
      history: 'હિસ્ટ્રી',
      budgets: 'બજેટ',
      reports: 'રિપોર્ટ્સ',
      settings: 'સેટિંગ્સ',
    },
    tabGuides: {
      home: {
        shortHint: 'ખર્ચ બોલો ("શાક ૧૨૦ અને ઓટો ૬૦"), હિસાબ પૂછો, અથવા "મદદ" કહો.',
        spokenGuide:
          'તમે વોઇસ હોમ પર છો. ખર્ચ લખવા માટે બોલો જેમ કે, શાક ૧૨૦ રૂપિયા. અથવા છેલ્લા અઠવાડિયાનો હિસાબ પૂછો.',
      },
      history: {
        shortHint: '"લાસ્ટ વીક કેશફ્લો", "ફક્ત ફૂડ બતાવો", અથવા "છેલ્લો ખર્ચ કાઢી નાખો" બોલો.',
        spokenGuide:
          'હિસ્ટ્રી ખુલી ગઈ છે. તમે છેલ્લા અઠવાડિયાનો હિસાબ અથવા કેટેગરી ફિલ્ટર બોલી શકો છો.',
      },
      budgets: {
        shortHint: '"ફૂડ બજેટ ૫૦૦૦ કરો", "દૂધ ઉમેરો", અથવા "હોમ ખોલો" બોલો.',
        spokenGuide: 'બજેટ અને નિયમિત ખર્ચ ખુલી ગયા છે. તમે ફૂડ બજેટ ૫૦૦૦ કરો બોલી શકો છો.',
      },
      reports: {
        shortHint: 'વિગત સાંભળવા "રિપોર્ટ સંભળાવો" બોલો અથવા "હોમ ખોલો" કહો.',
        spokenGuide: 'રિપોર્ટ્સ ખુલી ગઈ છે. રિપોર્ટ સાંભળવા માટે રિપોર્ટ સંભળાવો બોલો.',
      },
      settings: {
        shortHint: 'તમારું નામ, ઈમેલ, મોબાઇલ નંબર, પિન અથવા ભાષા બદલો.',
        spokenGuide: 'સેટિંગ્સ ખુલી ગઈ છે. અહીં તમે તમારી પ્રોફાઇલ, પિન અને ભાષા બદલી શકો છો.',
      },
    },
    saved: 'સેવ થઈ ગયું.',
    cancelled: 'સારું, રદ કર્યું.',
    repeatWords: 'સારું, કૃપા કરીને તમારા શબ્દો ફરીથી બોલો.',
    lowClarity: 'માફ કરશો, અવાજ સ્પષ્ટ સંભળાયો નહીં. ફરીથી બોલો.',
    clarifyIntent: 'શું તમે ખર્ચ લખવા માંગો છો કે હિસાબ પૂછવા માંગો છો?',
    guideOn: 'વોઇસ ગાઇડ ચાલુ થઈ ગયો છે.',
    guideOff: 'વોઇસ ગાઇડ બંધ કરી દીધો છે.',
    langSwitched: 'ભાષા ગુજરાતી પર સેટ થઈ ગઈ છે.',
    reportOpened: 'રિપોર્ટ ખોલીને સંભળાવું છું.',
    openedTabSuffix: 'ખુલી ગયું.',
    confirmSuffix: 'શું આ સાચું છે? હા અથવા ના બોલો.',
    voiceGuideOn: 'ચાલુ (ON)',
    voiceGuideOff: 'બંધ (OFF)',
    listeningLabel: 'સાંભળું છું... બોલો',
    speakingLabel: 'બોલું છું...',
    tapMicLabel: 'માઇક દબાવીને બોલો',
    sampleExample: 'ઉદાહરણ: "શાક ૧૨૦ અને ઓટો ૬૦"',
    todaySpendLabel: 'આજનો ખર્ચ',
    monthSpendLabel: 'આ મહિનાનો ખર્ચ',
    quietModeTitle: 'લખીને અથવા ઝડપી વોઇસ વાક્યથી બોલો',
    saveButton: 'હા, સેવ કરો',
    cancelButton: 'રદ કરો',
    rupeesWord: 'રૂપિયા',
    totalSpendPrefix: 'કુલ ખર્ચ',
    todayPrefix: 'આજનો કુલ ખર્ચ',
    weekPrefix: 'આ અઠવાડિયાનો કુલ ખર્ચ',
    monthPrefix: 'આ મહિનાનો કુલ ખર્ચ',
    budgetAlertExceeded: (cat) => `ચેતવણી! તમારું ${cat} બજેટ પૂરું થઈ ગયું છે.`,
    budgetAlertWarning: (cat, pct) => `સાવધાન! તમારું ${cat} બજેટ ${pct} ટકા વપરાઈ ગયું છે.`,
  },
  'mr-IN': {
    greetingWord: 'नमस्कार',
    currencyWord: 'रुपये',
    navTabs: {
      home: 'व्हॉइस होम',
      history: 'इतिहास',
      budgets: 'बजेट',
      reports: 'अहवाल',
      settings: 'सेटिंग्ज',
    },
    tabGuides: {
      home: {
        shortHint: 'खर्च बोला ("भाजी १२० आणि ऑटो ६०"), हिशोब विचारा किंवा "मदत" म्हणा.',
        spokenGuide: 'तुम्ही व्हॉइस होमवर आहात. खर्च नोंदवण्यासाठी बोला जसे, भाजी १२० रुपये.',
      },
      history: {
        shortHint: '"मागील आठवड्याचा खर्च", "फक्त फूड दाखवा" किंवा "शेवटचा खर्च हटवा" बोला.',
        spokenGuide: 'इतिहास उघडला आहे. तुम्ही मागील आठवड्याचा हिशोब विचारू शकता.',
      },
      budgets: {
        shortHint: '"फूड बजेट ५००० करा", "दूध नोंदवा" किंवा "होम उघडा" बोला.',
        spokenGuide: 'बजेट पान उघडले आहे. तुम्ही फूड बजेट ५००० करा असे बोलू शकता.',
      },
      reports: {
        shortHint: 'संपूर्ण अहवाल ऐकण्यासाठी "रिपोर्ट वाचून दाखवा" बोला.',
        spokenGuide: 'अहवाल उघडले आहेत. अहवाल ऐकण्यासाठी रिपोर्ट वाचून दाखवा बोला.',
      },
      settings: {
        shortHint: 'तुमचे नाव, ईमेल, मोबाईल, पिन किंवा भाषा बदला.',
        spokenGuide: 'सेटिंग्ज उघडल्या आहेत. येथे तुम्ही प्रोफाइल, पिन आणि भाषा बदलू शकता.',
      },
    },
    saved: 'सेव्ह झाले.',
    cancelled: 'ठीक आहे, रद्द केले.',
    repeatWords: 'ठीक आहे, कृपया तुमचे शब्द पुन्हा बोला.',
    lowClarity: 'माफ करा, आवाज स्पष्ट आला नाही. कृपया पुन्हा बोला.',
    clarifyIntent: 'तुम्हाला खर्च नोंदवायचा आहे का हिशोब विचारायचा आहे?',
    guideOn: 'व्हॉइस गाईड सुरू झाले आहे.',
    guideOff: 'व्हॉइस गाईड बंद केले आहे.',
    langSwitched: 'भाषा मराठीवर सेट केली आहे.',
    reportOpened: 'अहवाल उघडून वाचून दाखवत आहे.',
    openedTabSuffix: 'उघडले.',
    confirmSuffix: 'बरोबर आहे का? हो किंवा नाही बोला.',
    voiceGuideOn: 'सुरू (ON)',
    voiceGuideOff: 'बंद (OFF)',
    listeningLabel: 'ऐकत आहे... बोला',
    speakingLabel: 'बोलत आहे...',
    tapMicLabel: 'माइक दाबून बोला',
    sampleExample: 'उदाहरण: "भाजी १२० आणि ऑटो ६०"',
    todaySpendLabel: 'आजचा खर्च',
    monthSpendLabel: 'या महिन्याचा खर्च',
    quietModeTitle: 'टाइप करून खर्च किंवा कमांड पाठवा',
    saveButton: 'हो, सेव्ह करा',
    cancelButton: 'रद्द करा',
    rupeesWord: 'रुपये',
    totalSpendPrefix: 'एकूण खर्च',
    todayPrefix: 'आजचा एकूण खर्च',
    weekPrefix: 'या आठवड्याचा एकूण खर्च',
    monthPrefix: 'या महिन्याचा एकूण खर्च',
    budgetAlertExceeded: (cat) => `इशारा! तुमचे ${cat} बजेट पूर्ण झाले आहे.`,
    budgetAlertWarning: (cat, pct) => `सावधान! तुमचे ${cat} बजेट ${pct} टक्के वापरले आहे.`,
  },
  'ta-IN': {
    greetingWord: 'வணக்கம்',
    currencyWord: 'ரூபாய்',
    navTabs: {
      home: 'குரல் முகப்பு',
      history: 'வரலாறு',
      budgets: 'பட்ஜெட்',
      reports: 'அறிக்கைகள்',
      settings: 'அமைப்புகள்',
    },
    tabGuides: {
      home: {
        shortHint: 'செலவை சொல்லுங்கள் ("காய்கறி 120 மற்றும் ஆட்டோ 60") அல்லது உதவி கேளுங்கள்.',
        spokenGuide: 'நீங்கள் குரல் முகப்பில் உள்ளீர்கள். செலவைப் பதிவு செய்ய பேசுங்கள்.',
      },
      history: {
        shortHint: 'கடந்த வார செலவு அல்லது வகை வடிகட்டலை சொல்லுங்கள்.',
        spokenGuide: 'வரலாறு திறக்கப்பட்டது. கடந்த வார செலவை கேட்கலாம்.',
      },
      budgets: {
        shortHint: 'உணவு பட்ஜெட் 5000 என சொல்லுங்கள் அல்லது முகப்புக்கு செல்லுங்கள்.',
        spokenGuide: 'பட்ஜெட் பக்கம் திறக்கப்பட்டது.',
      },
      reports: {
        shortHint: 'அறிக்கை கேட்க "Read report" அல்லது "Report suna do" என சொல்லுங்கள்.',
        spokenGuide: 'அறிக்கைகள் திறக்கப்பட்டுள்ளன.',
      },
      settings: {
        shortHint: 'பெயர், மின்னஞ்சல், எண், பின் அல்லது மொழியை மாற்றவும்.',
        spokenGuide: 'அமைப்புகள் திறக்கப்பட்டுள்ளன. இங்கே உங்கள் விவரங்களையும் மொழியையும் மாற்றலாம்.',
      },
    },
    saved: 'சேமிக்கப்பட்டது.',
    cancelled: 'சரி, ரத்து செய்யப்பட்டது.',
    repeatWords: 'தயவுசெய்து மீண்டும் தெளிவாகச் சொல்லுங்கள்.',
    lowClarity: 'மன்னிக்கவும், குரல் தெளிவாக இல்லை. மீண்டும் சொல்லுங்கள்.',
    clarifyIntent: 'செலவு சேர்க்க வேண்டுமா அல்லது கணக்கு பார்க்க வேண்டுமா?',
    guideOn: 'குரல் வழிகாட்டி இயக்கப்பட்டது.',
    guideOff: 'குரல் வழிகாட்டி நிறுத்தப்பட்டது.',
    langSwitched: 'மொழி தமிழுக்கு மாற்றப்பட்டது.',
    reportOpened: 'அறிக்கை திறக்கப்பட்டு வாசிக்கப்படுகிறது.',
    openedTabSuffix: 'திறக்கப்பட்டது.',
    confirmSuffix: 'சரியா? ஆம் அல்லது இல்லை என்று சொல்லுங்கள்.',
    voiceGuideOn: 'இயக்கத்தில்',
    voiceGuideOff: 'நிறுத்தப்பட்டது',
    listeningLabel: 'கேட்கிறது... பேசுங்கள்',
    speakingLabel: 'பேசுகிறது...',
    tapMicLabel: 'மைக்கை அழுத்திப் பேசுங்கள்',
    sampleExample: 'உதாரணம்: "Sabzi 120 and auto 60"',
    todaySpendLabel: 'இன்றைய செலவு',
    monthSpendLabel: 'இந்த மாத செலவு',
    quietModeTitle: 'உரை வழியாக கட்டளையை அனுப்பவும்',
    saveButton: 'ஆம், சேமி',
    cancelButton: 'ரத்து',
    rupeesWord: 'ரூபாய்',
    totalSpendPrefix: 'மொத்த செலவு',
    todayPrefix: 'இன்றைய மொத்த செலவு',
    weekPrefix: 'இந்த வார மொத்த செலவு',
    monthPrefix: 'இந்த மாத மொத்த செலவு',
    budgetAlertExceeded: (cat) => `எச்சரிக்கை! உங்கள் ${cat} பட்ஜெட் முடிந்துவிட்டது.`,
    budgetAlertWarning: (cat, pct) => `கவனம்! உங்கள் ${cat} பட்ஜெட் ${pct} சதவீதம் பயன்படுத்தப்பட்டது.`,
  },
  'te-IN': {
    greetingWord: 'నమస్కారం',
    currencyWord: 'రూపాయలు',
    navTabs: {
      home: 'వాయిస్ హోమ్',
      history: 'చరిత్ర',
      budgets: 'బడ్జెట్',
      reports: 'నివేదికలు',
      settings: 'సెట్టింగ్స్',
    },
    tabGuides: {
      home: {
        shortHint: 'ఖర్చు చెప్పండి ("Sabzi 120 and auto 60") లేదా సహాయం అడగండి.',
        spokenGuide: 'మీరు వాయిస్ హోమ్‌లో ఉన్నారు. ఖర్చు నమోదు చేయడానికి మాట్లాడండి.',
      },
      history: {
        shortHint: 'గత వారం ఖర్చు లేదా ఫిల్టర్ చెప్పండి.',
        spokenGuide: 'చరిత్ర తెరవబడింది.',
      },
      budgets: {
        shortHint: 'బడ్జెట్ మార్చడానికి మాట్లాడండి.',
        spokenGuide: 'బడ్జెట్ పేజీ తెరవబడింది.',
      },
      reports: {
        shortHint: 'నివేదిక వినడానికి మాట్లాడండి.',
        spokenGuide: 'నివేదికలు తెరవబడ్డాయి.',
      },
      settings: {
        shortHint: 'పేరు, ఇమెయిల్, మొబైల్, పిన్ లేదా భాషను మార్చండి.',
        spokenGuide: 'సెట్టింగ్స్ తెరవబడ్డాయి. ఇక్కడ మీ వివరాలు మరియు భాషను మార్చవచ్చు.',
      },
    },
    saved: 'సేవ్ చేయబడింది.',
    cancelled: 'సరే, రద్దు చేయబడింది.',
    repeatWords: 'దయచేసి మళ్ళీ స్పష్టంగా చెప్పండి.',
    lowClarity: 'క్షమించండి, మాట స్పష్టంగా వినిపించలేదు. మళ్ళీ చెప్పండి.',
    clarifyIntent: 'మీరు ఖర్చు రాయాలనుకుంటున్నారా లేదా లెక్క చూడాలనుకుంటున్నారా?',
    guideOn: 'వాయిస్ గైడ్ ప్రారంభమైంది.',
    guideOff: 'వాయిస్ గైడ్ ఆఫ్ చేయబడింది.',
    langSwitched: 'భాష తెలుగులోకి మార్చబడింది.',
    reportOpened: 'నివేదిక తెరిచి చదువుతున్నాను.',
    openedTabSuffix: 'తెరవబడింది.',
    confirmSuffix: 'ఇది సరైనదేనా? అవును లేదా కాదు అని చెప్పండి.',
    voiceGuideOn: 'ఆన్ (ON)',
    voiceGuideOff: 'ఆఫ్ (OFF)',
    listeningLabel: 'వింటున్నాను... మాట్లాడండి',
    speakingLabel: 'మాట్లాడుతున్నాను...',
    tapMicLabel: 'మైక్ నొక్కి మాట్లాడండి',
    sampleExample: 'ఉదాహరణ: "Sabzi 120 and auto 60"',
    todaySpendLabel: 'నేటి ఖర్చు',
    monthSpendLabel: 'ఈ నెల ఖర్చు',
    quietModeTitle: 'టెక్స్ట్ ద్వారా వాయిస్ కమాండ్ పంపండి',
    saveButton: 'అవును, సేవ్ చేయి',
    cancelButton: 'రద్దు చేయి',
    rupeesWord: 'రూపాయలు',
    totalSpendPrefix: 'మొత్తం ఖర్చు',
    todayPrefix: 'ఈ రోజు మొత్తం ఖర్చు',
    weekPrefix: 'ఈ వారం మొత్తం ఖర్చు',
    monthPrefix: 'ఈ నెల మొత్తం ఖర్చు',
    budgetAlertExceeded: (cat) => `హెచ్చరిక! మీ ${cat} బడ్జెట్ పూర్తయింది.`,
    budgetAlertWarning: (cat, pct) => `జాగ్రత్త! మీ ${cat} బడ్జెట్ ${pct} శాతం ఖర్చయింది.`,
  },
  'bn-IN': {
    greetingWord: 'নমস্কার',
    currencyWord: 'টাকা',
    navTabs: {
      home: 'ভয়েস হোম',
      history: 'ইতিহাস',
      budgets: 'বাজেট',
      reports: 'রিপোর্ট',
      settings: 'সেটিংস',
    },
    tabGuides: {
      home: {
        shortHint: 'খরচ বলুন ("Sabzi 120 and auto 60") বা হিসাব জিজ্ঞাসা করুন।',
        spokenGuide: 'আপনি ভয়েস হোমে আছেন। খরচ লিখতে মাইকে কথা বলুন।',
      },
      history: {
        shortHint: 'গত সপ্তাহের খরচ বা ক্যাটাগরি ফিল্টার বলুন।',
        spokenGuide: 'ইতিহাস খোলা হয়েছে।',
      },
      budgets: {
        shortHint: 'বাজেট সেট করতে বা দুধ যোগ করতে বলুন।',
        spokenGuide: 'বাজেট খোলা হয়েছে।',
      },
      reports: {
        shortHint: 'রিপোর্ট শুনতে বলুন বা হোমে ফিরে যান।',
        spokenGuide: 'রিপোর্ট খোলা হয়েছে।',
      },
      settings: {
        shortHint: 'নাম, ইমেল, মোবাইল, পিন বা ভাষা পরিবর্তন করুন।',
        spokenGuide: 'সেটিংস খোলা হয়েছে। এখানে আপনার প্রোফাইল ও ভাষা পরিবর্তন করতে পারেন।',
      },
    },
    saved: 'সেভ হয়েছে।',
    cancelled: 'ঠিক আছে, বাতিল করা হয়েছে।',
    repeatWords: 'অনুগ্রহ করে আবার পরিষ্কার করে বলুন।',
    lowClarity: 'দুঃখিত, কথা স্পষ্ট শোনা যায়নি। আবার বলুন।',
    clarifyIntent: 'আপনি কি খরচ লিখতে চান নাকি হিসাব দেখতে চান?',
    guideOn: 'ভয়েস গাইড চালু হয়েছে।',
    guideOff: 'ভয়েস গাইড বন্ধ করা হয়েছে।',
    langSwitched: 'ভাষা বাংলায় সেট করা হয়েছে।',
    reportOpened: 'রিপোর্ট খুলে পড়ে শোনাচ্ছি।',
    openedTabSuffix: 'খোলা হয়েছে।',
    confirmSuffix: 'ঠিক আছে? হ্যাঁ বা না বলুন।',
    voiceGuideOn: 'চালু (ON)',
    voiceGuideOff: 'বন্ধ (OFF)',
    listeningLabel: 'শুনছি... বলুন',
    speakingLabel: 'বলছি...',
    tapMicLabel: 'মাইক টিপে বলুন',
    sampleExample: 'উদাহরণ: "Sabzi 120 and auto 60"',
    todaySpendLabel: 'আজকের খরচ',
    monthSpendLabel: 'এই মাসের খরচ',
    quietModeTitle: 'লিখে কমান্ড পাঠান',
    saveButton: 'হ্যাঁ, সেভ করুন',
    cancelButton: 'বাতিল করুন',
    rupeesWord: 'টাকা',
    totalSpendPrefix: 'মোট খরচ',
    todayPrefix: 'আজকের মোট খরচ',
    weekPrefix: 'এই সপ্তাহের মোট খরচ',
    monthPrefix: 'এই মাসের মোট খরচ',
    budgetAlertExceeded: (cat) => `সতর্কতা! আপনার ${cat} বাজেট শেষ হয়ে গেছে।`,
    budgetAlertWarning: (cat, pct) => `সাবধান! আপনার ${cat} বাজেটের ${pct} শতাংশ খরচ হয়েছে।`,
  },
  'kn-IN': {
    greetingWord: 'ನಮಸ್ಕಾರ',
    currencyWord: 'ರೂಪಾಯಿ',
    navTabs: {
      home: 'ವಾಯ್ಸ್ ಹೋಮ್',
      history: 'ಇತಿಹಾಸ',
      budgets: 'ಬಜೆಟ್',
      reports: 'ವರದಿಗಳು',
      settings: 'ಸೆಟ್ಟಿಂಗ್ಸ್',
    },
    tabGuides: {
      home: {
        shortHint: 'ಖರ್ಚನ್ನು ಹೇಳಿ ("Sabzi 120 and auto 60") ಅಥವಾ ಲೆಕ್ಕ ಕೇಳಿ.',
        spokenGuide: 'ನೀವು ವಾಯ್ಸ್ ಹೋಮ್‌ನಲ್ಲಿದ್ದೀರಿ. ಖರ್ಚು ದಾಖಲಿಸಲು ಮಾತನಾಡಿ.',
      },
      history: {
        shortHint: 'ಕಳೆದ ವಾರದ ಖರ್ಚು ಅಥವಾ ಫಿಲ್ಟರ್ ಹೇಳಿ.',
        spokenGuide: 'ಇತಿಹಾಸ ತೆರೆಯಲಾಗಿದೆ.',
      },
      budgets: {
        shortHint: 'ಬಜೆಟ್ ಹೊಂದಿಸಲು ಮಾತನಾಡಿ.',
        spokenGuide: 'ಬಜೆಟ್ ಪುಟ ತೆರೆಯಲಾಗಿದೆ.',
      },
      reports: {
        shortHint: 'ವರದಿ ಕೇಳಲು ಮಾತನಾಡಿ.',
        spokenGuide: 'ವರದಿಗಳು ತೆರೆಯಲಾಗಿದೆ.',
      },
      settings: {
        shortHint: 'ಹೆಸರು, ಇಮೇಲ್, ಮೊಬೈಲ್, ಪಿನ್ ಅಥವಾ ಭಾಷೆ ಬದಲಿಸಿ.',
        spokenGuide: 'ಸೆಟ್ಟಿಂಗ್ಸ್ ತೆರೆಯಲಾಗಿದೆ. ಇಲ್ಲಿ ನಿಮ್ಮ ವಿವರ ಮತ್ತು ಭಾಷೆ ಬದಲಿಸಬಹುದು.',
      },
    },
    saved: 'ಉಳಿಸಲಾಗಿದೆ.',
    cancelled: 'ಸರಿ, ರದ್ದು ಮಾಡಲಾಗಿದೆ.',
    repeatWords: 'ದಯವಿಟ್ಟು ಮತ್ತೆ ಸ್ಪಷ್ಟವಾಗಿ ಹೇಳಿ.',
    lowClarity: 'ಕ್ಷಮಿಸಿ, ಧ್ವನಿ ಸ್ಪಷ್ಟವಾಗಿ ಕೇಳಿಸಲಿಲ್ಲ. ಮತ್ತೆ ಹೇಳಿ.',
    clarifyIntent: 'ಖರ್ಚು ಸೇರಿಸಬೇಕೇ ಅಥವಾ ಲೆಕ್ಕ ಕೇಳಬೇಕೇ?',
    guideOn: 'ಧ್ವನಿ ಮಾರ್ಗದರ್ಶಿ ಆನ್ ಆಗಿದೆ.',
    guideOff: 'ಧ್ವನಿ ಮಾರ್ಗದರ್ಶಿ ಆಫ್ ಮಾಡಲಾಗಿದೆ.',
    langSwitched: 'ಭಾಷೆಯನ್ನು ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಲಾಗಿದೆ.',
    reportOpened: 'ವರದಿ ತೆರೆದು ಓದುತ್ತಿದ್ದೇನೆ.',
    openedTabSuffix: 'ತೆರೆಯಲಾಗಿದೆ.',
    confirmSuffix: 'ಸರಿಯಾಗಿದೆಯೇ? ಹೌದು ಅಥವಾ ಇಲ್ಲ ಎಂದು ಹೇಳಿ.',
    voiceGuideOn: 'ಆನ್ (ON)',
    voiceGuideOff: 'ಆಫ್ (OFF)',
    listeningLabel: 'ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದೆ... ಮಾತನಾಡಿ',
    speakingLabel: 'ಮಾತನಾಡುತ್ತಿದೆ...',
    tapMicLabel: 'ಮೈಕ್ ಒತ್ತಿ ಮಾತನಾಡಿ',
    sampleExample: 'ಉದಾಹರಣೆ: "Sabzi 120 and auto 60"',
    todaySpendLabel: 'ಇಂದಿನ ಖರ್ಚು',
    monthSpendLabel: 'ಈ ತಿಂಗಳ ಖರ್ಚು',
    quietModeTitle: 'ಟೈಪ್ ಮಾಡಿ ಕಳುಹಿಸಿ',
    saveButton: 'ಹೌದು, ಉಳಿಸಿ',
    cancelButton: 'ರದ್ದು ಮಾಡಿ',
    rupeesWord: 'ರೂಪಾಯಿ',
    totalSpendPrefix: 'ಒಟ್ಟು ಖರ್ಚು',
    todayPrefix: 'ಇಂದಿನ ಒಟ್ಟು ಖರ್ಚು',
    weekPrefix: 'ಈ ವಾರದ ಒಟ್ಟು ಖರ್ಚು',
    monthPrefix: 'ಈ ತಿಂಗಳ ಒಟ್ಟು ಖರ್ಚು',
    budgetAlertExceeded: (cat) => `ಎಚ್ಚರಿಕೆ! ನಿಮ್ಮ ${cat} ಬಜೆಟ್ ಮೀರಿದೆ.`,
    budgetAlertWarning: (cat, pct) => `ಗಮನಿಸಿ! ನಿಮ್ಮ ${cat} ಬಜೆಟ್ ${pct} ಶೇಕಡಾ ಬಳಕೆಯಾಗಿದೆ.`,
  },
  'ml-IN': {
    greetingWord: 'നമസ്കാരം',
    currencyWord: 'രൂപ',
    navTabs: {
      home: 'വോയ്സ് ഹോം',
      history: 'ചരിത്രം',
      budgets: 'ബജറ്റ്',
      reports: 'റിപ്പോർട്ടുകൾ',
      settings: 'സെറ്റിംഗ്സ്',
    },
    tabGuides: {
      home: {
        shortHint: 'ചെലവ് പറയുക ("Sabzi 120 and auto 60") അല്ലെങ്കിൽ കണക്ക് ചോദിക്കുക.',
        spokenGuide: 'നിങ്ങൾ വോയ്സ് ഹോമിലാണ്. ചെലവ് ചേർക്കാൻ സംസാരിക്കുക.',
      },
      history: {
        shortHint: 'കഴിഞ്ഞ ആഴ്ചയിലെ ചെലവ് അല്ലെങ്കിൽ ഫിൽട്ടർ പറയുക.',
        spokenGuide: 'ചരിത്രം തുറന്നിരിക്കുന്നു.',
      },
      budgets: {
        shortHint: 'ബജറ്റ് മാറ്റാൻ സംസാരിക്കുക.',
        spokenGuide: 'ബജറ്റ് പേജ് തുറന്നിരിക്കുന്നു.',
      },
      reports: {
        shortHint: 'റിപ്പോർട്ട് കേൾക്കാൻ സംസാരിക്കുക.',
        spokenGuide: 'റിപ്പോർട്ടുകൾ തുറന്നിരിക്കുന്നു.',
      },
      settings: {
        shortHint: 'പേര്, ഇമെയിൽ, മൊബൈൽ, പിൻ അല്ലെങ്കിൽ ഭാഷ മാറ്റുക.',
        spokenGuide: 'സെറ്റിംഗ്സ് തുറന്നിരിക്കുന്നു. ഇവിടെ പ്രൊഫൈലും ഭാഷയും മാറ്റാം.',
      },
    },
    saved: 'സേവ് ചെയ്തു.',
    cancelled: 'ശരി, റദ്ദാക്കി.',
    repeatWords: 'ദയവായി വീണ്ടും വ്യക്തമായി പറയുക.',
    lowClarity: 'ക്ഷമിക്കണം, ശബ്ദം വ്യക്തമായില്ല. വീണ്ടും പറയുക.',
    clarifyIntent: 'ചെലവ് ചേർക്കണോ അതോ കണക്ക് ചോദിക്കണോ?',
    guideOn: 'വോയ്സ് ഗൈഡ് ഓൺ ആക്കി.',
    guideOff: 'വോയ്സ് ഗൈഡ് ഓഫ് ആക്കി.',
    langSwitched: 'ഭാഷ മലയാളത്തിലേക്ക് മാറ്റി.',
    reportOpened: 'റിപ്പോർട്ട് തുറന്ന് വായിക്കുന്നു.',
    openedTabSuffix: 'തുറന്നു.',
    confirmSuffix: 'ശരിയാണോ? അതെ അല്ലെങ്കിൽ അല്ല എന്ന് പറയുക.',
    voiceGuideOn: 'ഓൺ (ON)',
    voiceGuideOff: 'ഓഫ് (OFF)',
    listeningLabel: 'കേൾക്കുന്നു... സംസാരിക്കുക',
    speakingLabel: 'സംസാരിക്കുന്നു...',
    tapMicLabel: 'മൈക്ക് അമർത്തി സംസാരിക്കുക',
    sampleExample: 'ഉദാഹരണം: "Sabzi 120 and auto 60"',
    todaySpendLabel: 'ഇന്നത്തെ ചെലവ്',
    monthSpendLabel: 'ഈ മാസത്തെ ചെലവ്',
    quietModeTitle: 'ടൈപ്പ് ചെയ്ത് അയയ്ക്കുക',
    saveButton: 'അതെ, സേവ് ചെയ്യുക',
    cancelButton: 'റദ്ദാക്കുക',
    rupeesWord: 'രൂപ',
    totalSpendPrefix: 'ആകെ ചെലവ്',
    todayPrefix: 'ഇന്നത്തെ ആകെ ചെലവ്',
    weekPrefix: 'ഈ ആഴ്ചയിലെ ചെലവ്',
    monthPrefix: 'ഈ മാസത്തെ ചെലവ്',
    budgetAlertExceeded: (cat) => `മുന്നറിയിപ്പ്! നിങ്ങളുടെ ${cat} ബജറ്റ് കഴിഞ്ഞു.`,
    budgetAlertWarning: (cat, pct) => `ശ്രദ്ധിക്കുക! ${cat} ബജറ്റിന്റെ ${pct} ശതമാനം ഉപയോഗിച്ചു.`,
  },
  'pa-IN': {
    greetingWord: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ',
    currencyWord: 'ਰੁਪਏ',
    navTabs: {
      home: 'ਵੌਇਸ ਹੋਮ',
      history: 'ਹਿਸਟਰੀ',
      budgets: 'ਬਜਟ',
      reports: 'ਰਿਪੋਰਟਾਂ',
      settings: 'ਸੈਟਿੰਗਜ਼',
    },
    tabGuides: {
      home: {
        shortHint: 'ਖਰਚ ਬੋਲੋ ("Sabzi 120 and auto 60") ਜਾਂ ਹਿਸਾਬ ਪੁੱਛੋ।',
        spokenGuide: 'ਤੁਸੀਂ ਵੌਇਸ ਹੋਮ ਤੇ ਹੋ। ਖਰਚ ਲਿਖਣ ਲਈ ਬੋਲੋ।',
      },
      history: {
        shortHint: 'ਪਿਛਲੇ ਹਫ਼ਤੇ ਦਾ ਖਰਚ ਜਾਂ ਫਿਲਟਰ ਬੋਲੋ।',
        spokenGuide: 'ਹਿਸਟਰੀ ਖੁੱਲ੍ਹ ਗਈ ਹੈ।',
      },
      budgets: {
        shortHint: 'ਬਜਟ ਸੈੱਟ ਕਰਨ ਲਈ ਬੋਲੋ।',
        spokenGuide: 'ਬਜਟ ਪੰਨਾ ਖੁੱਲ੍ਹ ਗਿਆ ਹੈ।',
      },
      reports: {
        shortHint: 'ਰਿਪੋਰਟ ਸੁਣਨ ਲਈ ਬੋਲੋ।',
        spokenGuide: 'ਰਿਪੋਰਟਾਂ ਖੁੱਲ੍ਹ ਗਈਆਂ ਹਨ।',
      },
      settings: {
        shortHint: 'ਨਾਮ, ਈਮੇਲ, ਮੋਬਾਈਲ, ਪਿੰਨ ਜਾਂ ਭਾਸ਼ਾ ਬਦਲੋ।',
        spokenGuide: 'ਸੈਟਿੰਗਜ਼ ਖੁੱਲ੍ਹ ਗਈਆਂ ਹਨ। ਇੱਥੇ ਤੁਸੀਂ ਪ੍ਰੋਫਾਈਲ ਅਤੇ ਭਾਸ਼ਾ ਬਦਲ ਸਕਦੇ ਹੋ।',
      },
    },
    saved: 'ਸੇਵ ਹੋ ਗਿਆ।',
    cancelled: 'ਠੀਕ ਹੈ, ਰੱਦ ਕਰ ਦਿੱਤਾ।',
    repeatWords: 'ਕਿਰਪਾ ਕਰਕੇ ਆਪਣੇ ਸ਼ਬਦ ਦੁਬਾਰਾ ਬੋਲੋ।',
    lowClarity: 'ਮਾਫ਼ ਕਰਨਾ, ਆਵਾਜ਼ ਸਾਫ਼ ਨਹੀਂ ਆਈ। ਦੁਬਾਰਾ ਬੋਲੋ।',
    clarifyIntent: 'ਕੀ ਤੁਸੀਂ ਖਰਚ ਲਿਖਣਾ ਚਾਹੁੰਦੇ ਹੋ ਜਾਂ ਹਿਸਾਬ ਪੁੱਛਣਾ ਚਾਹੁੰਦੇ ਹੋ?',
    guideOn: 'ਵੌਇਸ ਗਾਈਡ ਚਾਲੂ ਹੋ ਗਿਆ ਹੈ।',
    guideOff: 'ਵੌਇਸ ਗਾਈਡ ਬੰਦ ਕਰ ਦਿੱਤਾ ਹੈ।',
    langSwitched: 'ਭਾਸ਼ਾ ਪੰਜਾਬੀ ਤੇ ਸੈੱਟ ਹੋ ਗਈ ਹੈ।',
    reportOpened: 'ਰਿਪੋਰਟ ਖੋਲ੍ਹ ਕੇ ਸੁਣਾ ਰਿਹਾ ਹਾਂ।',
    openedTabSuffix: 'ਖੁੱਲ੍ਹ ਗਿਆ।',
    confirmSuffix: 'ਸਹੀ ਹੈ? ਹਾਂ ਜਾਂ ਨਹੀਂ ਬੋਲੋ।',
    voiceGuideOn: 'ਚਾਲੂ (ON)',
    voiceGuideOff: 'ਬੰਦ (OFF)',
    listeningLabel: 'ਸੁਣ ਰਿਹਾ ਹਾਂ... ਬੋਲੋ',
    speakingLabel: 'ਬੋਲ ਰਿਹਾ ਹਾਂ...',
    tapMicLabel: 'ਮਾਈਕ ਦਬਾ ਕੇ ਬੋਲੋ',
    sampleExample: 'ਉਦਾਹਰਨ: "Sabzi 120 and auto 60"',
    todaySpendLabel: 'ਅੱਜ ਦਾ ਖਰਚ',
    monthSpendLabel: 'ਇਸ ਮਹੀਨੇ ਦਾ ਖਰਚ',
    quietModeTitle: 'ਲਿਖ ਕੇ ਕਮਾਂਡ ਭੇਜੋ',
    saveButton: 'ਹਾਂ, ਸੇਵ ਕਰੋ',
    cancelButton: 'ਰੱਦ ਕਰੋ',
    rupeesWord: 'ਰੁਪਏ',
    totalSpendPrefix: 'ਕੁੱਲ ਖਰਚ',
    todayPrefix: 'ਅੱਜ ਦਾ ਕੁੱਲ ਖਰਚ',
    weekPrefix: 'ਇਸ ਹਫ਼ਤੇ ਦਾ ਖਰਚ',
    monthPrefix: 'ਇਸ ਮਹੀਨੇ ਦਾ ਖਰਚ',
    budgetAlertExceeded: (cat) => `ਚੇਤਾਵਨੀ! ਤੁਹਾਡਾ ${cat} ਬਜਟ ਪੂਰਾ ਹੋ ਗਿਆ ਹੈ।`,
    budgetAlertWarning: (cat, pct) => `ਧਿਆਨ ਦਿਓ! ਤੁਹਾਡਾ ${cat} ਬਜਟ ${pct} ਫੀਸਦੀ ਵਰਤਿਆ ਗਿਆ ਹੈ।`,
  },
};

const UI_LABELS: Record<SpeechLocale, LocaleUiLabels> = {
  'hi-IN': {
    hearGuideBtn: 'Guide Suno',
    guideOnBtn: 'Guide ON',
    guideOffBtn: 'Guide OFF',
    stopBtn: 'Stop',
    listenBtn: 'Sunein',
    showAllBtn: 'Show All',
    quickInputPlaceholder: 'Kuch bhi bolein ya likhein (e.g. "Food budget 5000 karo", "Doodh log karo", "Home kholo")',
    historyTitle: 'Expense History (Hisab Kitaab)',
    budgetsTitle: 'Monthly Budgets (Mahine ka Budget)',
    reportsTitle: 'Visual Reports (Kharch ki Report)',
    readReportBtn: 'Report Suna Do (Read Aloud)',
    stopReportBtn: 'Rokein (Stop Reading)',
    totalSpentCard: 'Total Spent (Kul Kharch)',
    remainingBudgetCard: 'Remaining Budget (Bacha Budget)',
    topCategoryCard: 'Top Category (Sabse Zyada)',
    remainingWord: 'bacha hai',
    overWord: 'zyada!',
  },
  'en-IN': {
    hearGuideBtn: 'Hear Guide',
    guideOnBtn: 'Guide ON',
    guideOffBtn: 'Guide OFF',
    stopBtn: 'Stop',
    listenBtn: 'Listen',
    showAllBtn: 'Show All',
    quickInputPlaceholder: 'Say or type a command (e.g. "Set Food budget 5000", "Log milk", "Open home")',
    historyTitle: 'Expense History',
    budgetsTitle: 'Monthly Budgets',
    reportsTitle: 'Visual Reports',
    readReportBtn: 'Read Report Aloud',
    stopReportBtn: 'Stop Reading',
    totalSpentCard: 'Total Spent',
    remainingBudgetCard: 'Remaining Budget',
    topCategoryCard: 'Top Category',
    remainingWord: 'remaining',
    overWord: 'over budget!',
  },
  'gu-IN': {
    hearGuideBtn: 'માર્ગદર્શન સાંભળો',
    guideOnBtn: 'ગાઇડ ચાલુ',
    guideOffBtn: 'ગાઇડ બંધ',
    stopBtn: 'રોકો',
    listenBtn: 'સાંભળો',
    showAllBtn: 'બધું બતાવો',
    quickInputPlaceholder: 'કોઈપણ આદેશ બોલો અથવા લખો (જેમ કે "ફૂડ બજેટ ૫૦૦૦ કરો", "હોમ ખોલો")',
    historyTitle: 'ખર્ચ ઇતિહાસ',
    budgetsTitle: 'માસિક બજેટ',
    reportsTitle: 'વિઝ્યુઅલ રિપોર્ટ્સ',
    readReportBtn: 'રિપોર્ટ સંભળાવો',
    stopReportBtn: 'વાંચવાનું બંધ કરો',
    totalSpentCard: 'કુલ ખર્ચ',
    remainingBudgetCard: 'બાકી બજેટ',
    topCategoryCard: 'ટોચની કેટેગરી',
    remainingWord: 'બાકી છે',
    overWord: 'વધારે!',
  },
  'mr-IN': {
    hearGuideBtn: 'मार्गदर्शन ऐका',
    guideOnBtn: 'गाईड सुरू',
    guideOffBtn: 'गाईड बंद',
    stopBtn: 'थांबा',
    listenBtn: 'ऐका',
    showAllBtn: 'सर्व दाखवा',
    quickInputPlaceholder: 'कमांड बोला किंवा टाइप करा (उदा. "फूड बजेट ५००० करा", "होम उघडा")',
    historyTitle: 'खर्च इतिहास',
    budgetsTitle: 'मासिक बजेट',
    reportsTitle: 'व्हिज्युअल अहवाल',
    readReportBtn: 'अहवाल वाचून दाखवा',
    stopReportBtn: 'वाचन थांबवा',
    totalSpentCard: 'एकूण खर्च',
    remainingBudgetCard: 'उर्वरित बजेट',
    topCategoryCard: 'सर्वोच्च श्रेणी',
    remainingWord: 'शिल्लक',
    overWord: 'जास्त!',
  },
  'ta-IN': {
    hearGuideBtn: 'வழிகாட்டி கேளுங்கள்',
    guideOnBtn: 'வழிகாட்டி ஆன்',
    guideOffBtn: 'வழிகாட்டி ஆஃப்',
    stopBtn: 'நிறுத்து',
    listenBtn: 'கேளுங்கள்',
    showAllBtn: 'அனைத்தும் காட்டு',
    quickInputPlaceholder: 'கட்டளையைச் சொல்லவும் அல்லது தட்டச்சு செய்யவும்',
    historyTitle: 'செலவு வரலாறு',
    budgetsTitle: 'மாதாந்திர பட்ஜெட்',
    reportsTitle: 'காட்சி அறிக்கைகள்',
    readReportBtn: 'அறிக்கை வாசிக்கவும்',
    stopReportBtn: 'வாசிப்பை நிறுத்து',
    totalSpentCard: 'மொத்த செலவு',
    remainingBudgetCard: 'மீதமுள்ள பட்ஜெட்',
    topCategoryCard: 'அதிக செலவு வகை',
    remainingWord: 'மீதம்',
    overWord: 'அதிகம்!',
  },
  'te-IN': {
    hearGuideBtn: 'గైడ్ వినండి',
    guideOnBtn: 'గైడ్ ఆన్',
    guideOffBtn: 'గైడ్ ఆఫ్',
    stopBtn: 'ఆపు',
    listenBtn: 'వినండి',
    showAllBtn: 'అన్నీ చూపు',
    quickInputPlaceholder: 'ఏదైనా కమాండ్ చెప్పండి లేదా టైప్ చేయండి',
    historyTitle: 'ఖర్చు చరిత్ర',
    budgetsTitle: 'నెలవారీ బడ్జెట్',
    reportsTitle: 'దృశ్య నివేదికలు',
    readReportBtn: 'నివేదిక వినిపించు',
    stopReportBtn: 'చదవడం ఆపు',
    totalSpentCard: 'మొత్తం ఖర్చు',
    remainingBudgetCard: 'మిగిలిన బడ్జెట్',
    topCategoryCard: 'అత్యధిక వర్గం',
    remainingWord: 'మిగిలింది',
    overWord: 'ఎక్కువ!',
  },
  'bn-IN': {
    hearGuideBtn: 'গাইড শুনুন',
    guideOnBtn: 'গাইড চালু',
    guideOffBtn: 'গাইড বন্ধ',
    stopBtn: 'থামুন',
    listenBtn: 'শুনুন',
    showAllBtn: 'সব দেখান',
    quickInputPlaceholder: 'যেকোনো কমান্ড বলুন বা লিখুন',
    historyTitle: 'খরচের ইতিহাস',
    budgetsTitle: 'মাসিক বাজেট',
    reportsTitle: 'ভিজ্যুয়াল রিপোর্ট',
    readReportBtn: 'রিপোর্ট পড়ে শোনান',
    stopReportBtn: 'পড়া বন্ধ করুন',
    totalSpentCard: 'মোট খরচ',
    remainingBudgetCard: 'বাকি বাজেট',
    topCategoryCard: 'সর্বোচ্চ বিভাগ',
    remainingWord: 'বাকি আছে',
    overWord: 'বেশি!',
  },
  'kn-IN': {
    hearGuideBtn: 'ಮಾರ್ಗದರ್ಶಿ ಕೇಳಿ',
    guideOnBtn: 'ಗೈಡ್ ಆನ್',
    guideOffBtn: 'ಗೈಡ್ ಆಫ್',
    stopBtn: 'ನಿಲ್ಲಿಸಿ',
    listenBtn: 'ಕೇಳಿ',
    showAllBtn: 'ಎಲ್ಲಾ ತೋರಿಸಿ',
    quickInputPlaceholder: 'ಯಾವುದೇ ಆಜ್ಞೆಯನ್ನು ಹೇಳಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ',
    historyTitle: 'ಖರ್ಚು ಇತಿಹಾಸ',
    budgetsTitle: 'ತಿಂಗಳ ಬಜೆಟ್',
    reportsTitle: 'ದೃಶ್ಯ ವರದಿಗಳು',
    readReportBtn: 'ವರದಿ ಓದಿ ಹೇಳಿ',
    stopReportBtn: 'ಓದುವುದನ್ನು ನಿಲ್ಲಿಸಿ',
    totalSpentCard: 'ಒಟ್ಟು ಖರ್ಚು',
    remainingBudgetCard: 'ಉಳಿದ ಬಜೆಟ್',
    topCategoryCard: 'ಅಗ್ರ ವರ್ಗ',
    remainingWord: 'ಉಳಿದಿದೆ',
    overWord: 'ಹೆಚ್ಚಾಗಿದೆ!',
  },
  'ml-IN': {
    hearGuideBtn: 'ഗൈഡ് കേൾക്കുക',
    guideOnBtn: 'ഗൈഡ് ഓൺ',
    guideOffBtn: 'ഗൈഡ് ഓഫ്',
    stopBtn: 'നിർത്തുക',
    listenBtn: 'കേൾക്കുക',
    showAllBtn: 'എല്ലാം കാണിക്കുക',
    quickInputPlaceholder: 'കമാൻഡ് പറയുക അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യുക',
    historyTitle: 'ചെലവ് ചരിത്രം',
    budgetsTitle: 'മാസ ബജറ്റ്',
    reportsTitle: 'വിഷ്വൽ റിപ്പോർട്ടുകൾ',
    readReportBtn: 'റിപ്പോർട്ട് വായിക്കുക',
    stopReportBtn: 'വായന നിർത്തുക',
    totalSpentCard: 'ആകെ ചെലവ്',
    remainingBudgetCard: 'ബാക്കി ബജറ്റ്',
    topCategoryCard: 'കൂടുതൽ ചെലവ് വിഭാഗം',
    remainingWord: 'ബാക്കിയുണ്ട്',
    overWord: 'കൂടുതലാണ്!',
  },
  'pa-IN': {
    hearGuideBtn: 'ਗਾਈਡ ਸੁਣੋ',
    guideOnBtn: 'ਗਾਈਡ ਚਾਲੂ',
    guideOffBtn: 'ਗਾਈਡ ਬੰਦ',
    stopBtn: 'ਰੋਕੋ',
    listenBtn: 'ਸੁਣੋ',
    showAllBtn: 'ਸਭ ਦਿਖਾਓ',
    quickInputPlaceholder: 'ਕੋਈ ਵੀ ਕਮਾਂਡ ਬੋਲੋ ਜਾਂ ਟਾਈਪ ਕਰੋ',
    historyTitle: 'ਖਰਚ ਹਿਸਟਰੀ',
    budgetsTitle: 'ਮਹੀਨਾਵਾਰ ਬਜਟ',
    reportsTitle: 'ਵਿਜ਼ੂਅਲ ਰਿਪੋਰਟਾਂ',
    readReportBtn: 'ਰਿਪੋਰਟ ਸੁਣਾਓ',
    stopReportBtn: 'ਪੜ੍ਹਨਾ ਬੰਦ ਕਰੋ',
    totalSpentCard: 'ਕੁੱਲ ਖਰਚ',
    remainingBudgetCard: 'ਬਾਕੀ ਬਜਟ',
    topCategoryCard: 'ਸਿਖਰ ਸ਼੍ਰੇਣੀ',
    remainingWord: 'ਬਾਕੀ ਹੈ',
    overWord: 'ਵੱਧ!',
  },
};

export function getLocaleMessages(locale: SpeechLocale = 'hi-IN'): FullLocaleMessages {
  const base = LOCALE_MESSAGES[locale] ?? LOCALE_MESSAGES['hi-IN'];
  const ui = UI_LABELS[locale] ?? UI_LABELS['hi-IN'];
  return { ...base, ...ui };
}

const LOGIN_HINGLISH_TO_EN: Array<[string, string]> = [
  [
    'Namaste! ArthaVoice mein swagat hai. Kripya apna 10-digit mobile number bolein.',
    'Welcome to ArthaVoice! Please say your 10-digit mobile number.',
  ],
  [
    'Maaf kijiye, samajh nahi aaya. Kripya apna 10-digit mobile number dobara bolein.',
    'Sorry, I did not catch that. Please say your 10-digit mobile number again.',
  ],
  [
    'Mobile number darj ho gaya. Ab kripya apna 4-digit PIN bolein.',
    'Mobile number entered. Now please say your 4-digit PIN.',
  ],
  [
    'Maaf kijiye, samajh nahi aaya. Kripya apna 4-digit PIN dobara bolein.',
    'Sorry, I did not catch that. Please say your 4-digit PIN again.',
  ],
  [
    'Galat PIN hai. Kripya apna sahi 4-digit PIN dobara bolein.',
    'Incorrect PIN. Please say your 4-digit PIN again.',
  ],
  [
    'PIN darj ho gaya. Ab kripya apna naam bolein.',
    'PIN entered. Now please say your name.',
  ],
  [
    'Naam darj ho gaya. Ab OTP paane ke liye apna email address bolein.',
    'Name entered. Now please say your email address to receive an OTP.',
  ],
  [
    'PIN reset karne ke liye apna registered 10-digit mobile number bolein.',
    'Please say your registered 10-digit mobile number to reset your PIN.',
  ],
  [
    'Ab PIN reset OTP paane ke liye apna registered email address bolein.',
    'Please say your registered email address to receive the PIN reset OTP.',
  ],
  [
    'Kripya email mein aaya 6-digit OTP bolein.',
    'Please say the 6-digit OTP sent to your email.',
  ],
  [
    'OTP darj ho gaya. Ab apna naya 4-digit PIN bolein.',
    'OTP entered. Now please say your new 4-digit PIN.',
  ],
  [
    'Aapka PIN safalta se badal gaya hai! Ab aap naye PIN se login kar sakte hain.',
    'Your PIN has been changed! You can now log in with your new PIN.',
  ],
];

/**
 * Converts Hinglish/regional prompts to crisp English for fallback TTS when the
 * user's browser has NO Indian voice installed (e.g. only `en-US` Microsoft David),
 * avoiding awkward letter-by-letter spelling like "K-H-A-R-C-H".
 */
export function findEnglishSpeechMatch(rawText: string): string {
  let result = rawText;

  // Replace greeting prefix while keeping only first name so rare surnames aren't spelled letter-by-letter
  result = result.replace(/^(?:Namaste|Hello)\s+([^!]+?)!/i, (_m, fullName: string) => {
    const firstName = fullName.trim().split(/\s+/)[0] || '';
    return firstName ? `Hello ${firstName}!` : 'Hello!';
  });

  // Normalize unspaced `cashflow` -> `cash flow` first so exact guide replacements match
  result = result.replace(/\bcashflow\b/gi, 'cash flow');

  for (const [hinglish, en] of LOGIN_HINGLISH_TO_EN) {
    if (result.includes(hinglish)) {
      result = result.replace(hinglish, en);
    }
  }

  const hi = LOCALE_MESSAGES['hi-IN'];
  const en = LOCALE_MESSAGES['en-IN'];
  const tabs: TabId[] = ['home', 'history', 'budgets', 'reports', 'settings'];
  for (const tab of tabs) {
    if (result.includes(hi.tabGuides[tab].spokenGuide)) {
      result = result.replace(hi.tabGuides[tab].spokenGuide, en.tabGuides[tab].spokenGuide);
    }
  }

  const pairs: Array<[string, string]> = [
    [hi.saved, en.saved],
    [hi.cancelled, en.cancelled],
    [hi.repeatWords, en.repeatWords],
    [hi.lowClarity, en.lowClarity],
    [hi.clarifyIntent, en.clarifyIntent],
    [hi.guideOn, en.guideOn],
    [hi.guideOff, en.guideOff],
    [hi.langSwitched, en.langSwitched],
    [hi.reportOpened, en.reportOpened],
    [hi.confirmSuffix, en.confirmSuffix],
  ];
  for (const [src, dst] of pairs) {
    if (result.includes(src)) {
      result = result.replace(src, dst);
    }
  }

  if (hasIndicScript(result)) {
    result = transliterateIndicToLatin(result);
  }
  return sanitizeForEnglishTts(result);
}
