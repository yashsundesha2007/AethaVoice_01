import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, History, LogOut, Mic, Settings, Wallet } from 'lucide-react';
import { BudgetsTab } from './components/BudgetsTab';
import { HistoryTab } from './components/HistoryTab';
import { LoginScreen } from './components/LoginScreen';
import { ReportsTab } from './components/ReportsTab';
import { SettingsTab } from './components/SettingsTab';
import { VoiceGuideBar } from './components/VoiceGuideBar';
import { VoiceHomeTab } from './components/VoiceHomeTab';
import { getAllExpenseCategories } from './constants';
import { useVoiceEngine } from './hooks/useVoiceEngine';
import type {
  CashflowSummary,
  Category,
  DetectedLanguage,
  HistoryTimeRange,
  PendingExpense,
  QueryAnswer,
  RecurringExpense,
  SpeechLocale,
  TabId,
  Transaction,
  UserData,
  UserProfile,
} from './types';
import {
  allocateMonthlyBudgetAcrossCategories,
  answerFinancialQuery,
  computeTimeRangeCashflow,
  evaluateBudgetAlerts,
  getMonthTotalSpend,
  getTodayTotalSpend,
} from './utils/budgetAndQueries';
import { formatDayName, formatTime12h, getTodayISO } from './utils/dateUtils';
import { sendEmailOtp, verifyEmailOtp } from './utils/emailOtp';
import {
  changeAccountPin,
  createInitialUserData,
  getAccountSummaryByMobile,
  getStoredSession,
  loadUserData,
  loginWithMobilePin,
  resetAccountPin,
  saveSession,
  saveUserData,
  updateUserProfile,
  verifyMobilePinCredentials,
} from './utils/storage';
import { getLocaleMessages } from './utils/i18n';
import {
  buildOtpSentSpeech,
  getTabGuidePrompt,
  LOGIN_GUIDE_PROMPTS,
} from './utils/voiceGuidePrompts';
import {
  buildConfirmationSpeech,
  parseLoginVoiceCommand,
  parseVoiceInput,
} from './utils/voiceParser';

export function App() {
  const [profile, setProfile] = useState<UserProfile | null>(() => getStoredSession());
  const [userData, setUserData] = useState<UserData>(() =>
    profile ? loadUserData(profile.id) : createInitialUserData(false),
  );
  const [activeTab, setActiveTab] = useState<TabId>('home');

  // Voice conversation state
  const [pendingItems, setPendingItems] = useState<PendingExpense[]>([]);
  const [lastTranscript, setLastTranscript] = useState('');
  const [detectedLanguage, setDetectedLanguage] = useState<DetectedLanguage | null>(null);
  const [assistantMessage, setAssistantMessage] = useState('');
  const [noiseWarning, setNoiseWarning] = useState(false);
  const [queryAnswer, setQueryAnswer] = useState<QueryAnswer | null>(null);
  const [autoReadTrigger, setAutoReadTrigger] = useState(0);
  const [historyTimeRange, setHistoryTimeRange] = useState<HistoryTimeRange>({ kind: 'all' });
  const [historyCategoryFilter, setHistoryCategoryFilter] = useState<Category | 'All'>('All');
  const [highlightedBudgetCategory, setHighlightedBudgetCategory] = useState<Category | null>(null);
  const [budgetQueryAnswer, setBudgetQueryAnswer] = useState<QueryAnswer | null>(null);
  const [voiceGuideEnabled, setVoiceGuideEnabled] = useState(true);
  const [pendingDeleteTx, setPendingDeleteTx] = useState<Transaction | null>(null);

  // Voice-guided login state
  const [loginMobile, setLoginMobile] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [loginName, setLoginName] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginOtpInput, setLoginOtpInput] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [staticOtpCode, setStaticOtpCode] = useState<string | null>(null);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginVoiceFeedback, setLoginVoiceFeedback] = useState('');
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotOtpInput, setForgotOtpInput] = useState('');
  const [forgotOtpSent, setForgotOtpSent] = useState(false);
  const [forgotNewPin, setForgotNewPin] = useState('');
  const [forgotConfirmPin, setForgotConfirmPin] = useState('');
  const [forgotSuccessMsg, setForgotSuccessMsg] = useState<string | null>(null);

  // Refs for stable voice callbacks
  const pendingRef = useRef<PendingExpense[]>([]);
  const userDataRef = useRef<UserData>(userData);
  const profileRef = useRef<UserProfile | null>(profile);
  const activeTabRef = useRef<TabId>(activeTab);
  const voiceGuideRef = useRef(voiceGuideEnabled);
  const pendingDeleteRef = useRef<Transaction | null>(pendingDeleteTx);
  const loginStateRef = useRef({
    mobile: loginMobile,
    pin: loginPin,
    name: loginName,
    email: loginEmail,
    otpInput: loginOtpInput,
    otpSent,
    forgotMode,
    forgotEmail,
    forgotOtpInput,
    forgotOtpSent,
    forgotNewPin,
    forgotConfirmPin,
  });

  useEffect(() => {
    pendingRef.current = pendingItems;
    userDataRef.current = userData;
    profileRef.current = profile;
    activeTabRef.current = activeTab;
    voiceGuideRef.current = voiceGuideEnabled;
    pendingDeleteRef.current = pendingDeleteTx;
    loginStateRef.current = {
      mobile: loginMobile,
      pin: loginPin,
      name: loginName,
      email: loginEmail,
      otpInput: loginOtpInput,
      otpSent,
      forgotMode,
      forgotEmail,
      forgotOtpInput,
      forgotOtpSent,
      forgotNewPin,
      forgotConfirmPin,
    };
  }, [
    pendingItems,
    userData,
    profile,
    activeTab,
    voiceGuideEnabled,
    pendingDeleteTx,
    loginMobile,
    loginPin,
    loginName,
    loginEmail,
    loginOtpInput,
    otpSent,
    forgotMode,
    forgotEmail,
    forgotOtpInput,
    forgotOtpSent,
    forgotNewPin,
    forgotConfirmPin,
  ]);

  useEffect(() => {
    if (profile) {
      saveUserData(profile.id, userData);
    }
  }, [profile, userData]);

  const todayTotal = useMemo(
    () => getTodayTotalSpend(userData.transactions),
    [userData.transactions],
  );

  const monthTotal = useMemo(
    () => getMonthTotalSpend(userData.transactions),
    [userData.transactions],
  );

  const handleLowClarity = useCallback(() => {
    if (!profileRef.current) {
      const st = loginStateRef.current;
      const hasValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(st.email.trim());
      const loginPrompt =
        st.otpSent
          ? LOGIN_GUIDE_PROMPTS.repeatOtp
          : st.mobile.length < 10
            ? LOGIN_GUIDE_PROMPTS.repeatMobile
            : st.pin.length < 4
              ? LOGIN_GUIDE_PROMPTS.repeatPin
              : st.name.trim().length < 2
                ? LOGIN_GUIDE_PROMPTS.repeatName
                : !hasValidEmail
                  ? LOGIN_GUIDE_PROMPTS.repeatEmail
                  : LOGIN_GUIDE_PROMPTS.repeatOtp;
      setLoginVoiceFeedback(loginPrompt);
      voiceSpeakRef.current(loginPrompt, { listenAfter: true });
      return;
    }
    setNoiseWarning(true);
    const msg = getLocaleMessages(recognitionLangRef.current).lowClarity;
    setAssistantMessage(msg);
    voiceSpeakRef.current(msg);
  }, []);

  const recognitionLangRef = useRef<SpeechLocale>('hi-IN');
  const voiceSpeakRef = useRef<
    (
      text: string,
      opts?: { listenAfter?: boolean; listenLang?: SpeechLocale; ttsLang?: SpeechLocale },
    ) => void
  >(() => {});
  const voiceStopSpeakRef = useRef<() => void>(() => {});
  const voiceSetLangRef = useRef<(lang: SpeechLocale) => void>(() => {});

  const createTransactionRecord = useCallback(
    (fields: Omit<Transaction, 'createdAt' | 'day' | 'time'>): Transaction => {
      const now = new Date();
      const dateISO = fields.date || getTodayISO(now);
      return {
        ...fields,
        date: dateISO,
        createdAt: now.toISOString(),
        day: formatDayName(dateISO),
        time: formatTime12h(now),
      };
    },
    [],
  );

  const commitPendingExpenses = useCallback((itemsToSave: PendingExpense[], rawTranscript?: string) => {
    if (itemsToSave.length === 0) return;

    const newTransactions: Transaction[] = itemsToSave.map((item) =>
      createTransactionRecord({
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        item: item.item,
        amount: Math.round(item.amount),
        category: item.category,
        date: item.date || getTodayISO(),
        rawTranscript,
        source: 'voice',
      }),
    );

    const nextTransactions = [...newTransactions, ...userDataRef.current.transactions];
    setUserData((prev) => ({
      ...prev,
      transactions: nextTransactions,
    }));
    setPendingItems([]);

    const locale = recognitionLangRef.current;
    const msgs = getLocaleMessages(locale);
    const savedCategories = itemsToSave.map((i) => i.category);
    const alerts = evaluateBudgetAlerts(
      nextTransactions,
      userDataRef.current.budgets,
      savedCategories,
      new Date(),
      locale,
    );

    if (alerts.length > 0) {
      const alertSpeech = alerts.map((a) => a.spokenMessage).join(' ');
      const fullReply = `${msgs.saved} ${alertSpeech}`;
      setAssistantMessage(fullReply);
      voiceSpeakRef.current(fullReply);
    } else {
      setAssistantMessage(msgs.saved);
      voiceSpeakRef.current(msgs.saved);
    }
  }, [createTransactionRecord]);

  const handleLoginSuccess = useCallback((loggedProfile: UserProfile, speakWelcome = true) => {
    setProfile(loggedProfile);
    setUserData(loadUserData(loggedProfile.id));
    setActiveTab('home');
    setPendingItems([]);
    setPendingDeleteTx(null);
    setQueryAnswer(null);
    setLoginError(null);
    setForgotMode(false);
    setForgotOtpSent(false);
    setForgotOtpInput('');
    setForgotNewPin('');
    setForgotConfirmPin('');
    setForgotEmail('');
    setForgotSuccessMsg(null);
    const locale = recognitionLangRef.current;
    const msgs = getLocaleMessages(locale);
    const welcome = `${msgs.greetingWord} ${loggedProfile.name}! ${getTabGuidePrompt('home', locale).spokenGuide}`;
    setAssistantMessage(welcome);
    if (speakWelcome && voiceGuideRef.current) {
      voiceSpeakRef.current(welcome);
    }
  }, []);

  const handleLogout = useCallback(() => {
    saveSession(null);
    setProfile(null);
    setPendingItems([]);
    setPendingDeleteTx(null);
    setLoginPin('');
    setLoginOtpInput('');
    setOtpSent(false);
    setStaticOtpCode(null);
    setLoginError(null);
    setForgotMode(false);
    setForgotOtpSent(false);
    setForgotOtpInput('');
    setForgotNewPin('');
    setForgotConfirmPin('');
    setForgotEmail('');
    setForgotSuccessMsg(null);
    setLoginVoiceFeedback(LOGIN_GUIDE_PROMPTS.askMobile);
  }, []);

  const enterForgotPinMode = useCallback((fromVoice = false) => {
    const cleanMobile = loginStateRef.current.mobile.replace(/\D/g, '');
    const summary = getAccountSummaryByMobile(cleanMobile);
    if (!summary.exists) {
      const msg =
        cleanMobile.length !== 10
          ? 'Pehle apna registered 10-digit mobile number dalein.'
          : 'Is mobile number ka koi existing account nahi mila. Pehle Sign Up karein.';
      setLoginError(msg);
      setLoginVoiceFeedback(msg);
      if (fromVoice) {
        voiceSpeakRef.current(msg, { listenAfter: true });
      }
      return;
    }

    setLoginError(null);
    setForgotSuccessMsg(null);
    setForgotMode(true);
    setForgotOtpSent(false);
    setForgotOtpInput('');
    setForgotNewPin('');
    setForgotConfirmPin('');
    setForgotEmail('');
    setStaticOtpCode(null);
    const prompt = LOGIN_GUIDE_PROMPTS.askForgotEmail;
    setLoginVoiceFeedback(prompt);
    if (fromVoice) {
      voiceSpeakRef.current(prompt, {
        listenAfter: true,
        listenLang: 'en-IN',
      });
    }
  }, []);

  const exitForgotPinMode = useCallback((fromVoice = false) => {
    setForgotMode(false);
    setForgotOtpSent(false);
    setForgotOtpInput('');
    setForgotNewPin('');
    setForgotConfirmPin('');
    setForgotEmail('');
    setStaticOtpCode(null);
    setLoginError(null);
    const hasMobile = loginStateRef.current.mobile.replace(/\D/g, '').length === 10;
    const prompt = hasMobile ? LOGIN_GUIDE_PROMPTS.askPin : LOGIN_GUIDE_PROMPTS.askMobile;
    setLoginVoiceFeedback(prompt);
    if (fromVoice) {
      voiceSpeakRef.current(prompt, { listenAfter: true });
    }
  }, []);

  const handleExistingUserLogin = useCallback(
    (mobileVal?: string, pinVal?: string, fromVoice = false) => {
      const st = loginStateRef.current;
      const m = mobileVal ?? st.mobile;
      const p = pinVal ?? st.pin;
      const res = loginWithMobilePin(m, p);
      if (res.ok) {
        setLoginError(null);
        handleLoginSuccess(res.profile, fromVoice);
      } else {
        setLoginPin('');
        setLoginError(res.error);
        if (fromVoice) {
          setLoginVoiceFeedback(LOGIN_GUIDE_PROMPTS.wrongPin);
          voiceSpeakRef.current(LOGIN_GUIDE_PROMPTS.wrongPin, { listenAfter: true });
        }
      }
    },
    [handleLoginSuccess],
  );

  const issueOtpForLogin = useCallback(
    async (mobile: string, pin: string, name: string, email: string, fromVoice = false) => {
      const credCheck = verifyMobilePinCredentials(mobile, pin);
      if (!credCheck.ok) {
        setLoginError(credCheck.error);
        if (fromVoice) {
          setLoginVoiceFeedback(credCheck.error);
          voiceSpeakRef.current(credCheck.error, { listenAfter: true });
        }
        return false;
      }
      if (credCheck.isExisting) {
        handleExistingUserLogin(mobile, pin, fromVoice);
        return true;
      }
      const cleanName = name.trim();
      if (cleanName.length < 2) {
        const msg = 'Kripya apna naam dalein (Please enter your name).';
        setLoginError(msg);
        if (fromVoice) {
          setLoginVoiceFeedback(LOGIN_GUIDE_PROMPTS.askName);
          voiceSpeakRef.current(LOGIN_GUIDE_PROMPTS.askName, { listenAfter: true });
        }
        return false;
      }
      const cleanEmail = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
        const msg = 'Kripya sahi email address dalein (Enter a valid email address).';
        setLoginError(msg);
        if (fromVoice) {
          setLoginVoiceFeedback(LOGIN_GUIDE_PROMPTS.askEmail);
          voiceSpeakRef.current(LOGIN_GUIDE_PROMPTS.askEmail, { listenAfter: true });
        }
        return false;
      }

      setOtpSending(true);
      setLoginError(null);
      setLoginVoiceFeedback(`Aapke email ${cleanEmail} par OTP bhej rahe hain...`);
      try {
        const res = await sendEmailOtp(cleanEmail, cleanName);
        if (!res.ok) {
          const errMsg = res.error || 'Email OTP nahi bheja ja saka.';
          setLoginError(errMsg);
          setLoginVoiceFeedback(errMsg);
          if (fromVoice) {
            voiceSpeakRef.current('Email OTP bhejne mein samasya aayi. Kripya email aur settings jaanchein.');
          }
          return false;
        }
        setOtpSent(true);
        setStaticOtpCode(res.staticOtp ?? null);
        setLoginOtpInput('');
        const otpSpeech = res.staticOtp
          ? `${cleanName} ji, aapka 6-digit OTP hai: ${res.staticOtp.split('').join(' ')}. Kripya apna 6-digit OTP bolein.`
          : buildOtpSentSpeech(cleanName, cleanEmail);
        setLoginVoiceFeedback(otpSpeech);
        if (fromVoice) {
          voiceSpeakRef.current(otpSpeech, { listenAfter: true });
        }
        return true;
      } finally {
        setOtpSending(false);
      }
    },
    [handleExistingUserLogin],
  );

  const handleVerifyOtpAndLogin = useCallback(
    async (overrideOtp?: string, fromVoice = false) => {
      const st = loginStateRef.current;
      const candidate = (overrideOtp ?? st.otpInput).replace(/\D/g, '');
      if (candidate.length !== 6 || !st.otpSent) {
        setLoginOtpInput('');
        setLoginError('Kripya email mein aaya 6-digit OTP dalein.');
        if (fromVoice) {
          setLoginVoiceFeedback(LOGIN_GUIDE_PROMPTS.repeatOtp);
          voiceSpeakRef.current(LOGIN_GUIDE_PROMPTS.repeatOtp, { listenAfter: true });
        }
        return;
      }

      setOtpVerifying(true);
      setLoginError(null);
      try {
        const verifyRes = await verifyEmailOtp(st.email, candidate);
        if (!verifyRes.ok) {
          setLoginOtpInput('');
          setLoginError(verifyRes.error || 'Galat ya expired OTP hai.');
          if (fromVoice) {
            setLoginVoiceFeedback(LOGIN_GUIDE_PROMPTS.wrongOtp);
            voiceSpeakRef.current(LOGIN_GUIDE_PROMPTS.wrongOtp, { listenAfter: true });
          }
          return;
        }

        const res = loginWithMobilePin(st.mobile, st.pin, st.name, st.email);
        if (res.ok) {
          setOtpSent(false);
          setStaticOtpCode(null);
          setLoginOtpInput('');
          handleLoginSuccess(res.profile, fromVoice);
        } else {
          setLoginError(res.error);
          setLoginVoiceFeedback(res.error);
          if (fromVoice) voiceSpeakRef.current(res.error);
        }
      } finally {
        setOtpVerifying(false);
      }
    },
    [handleLoginSuccess],
  );

  const issueForgotOtp = useCallback(async (mobile: string, email: string, fromVoice = false) => {
    const cleanMobile = mobile.replace(/\D/g, '');
    if (cleanMobile.length !== 10) {
      const msg = 'Kripya apna registered 10-digit mobile number dalein.';
      setLoginError(msg);
      if (fromVoice) {
        setLoginVoiceFeedback(LOGIN_GUIDE_PROMPTS.askForgotMobile);
        voiceSpeakRef.current(LOGIN_GUIDE_PROMPTS.askForgotMobile, { listenAfter: true });
      }
      return false;
    }

    const summary = getAccountSummaryByMobile(cleanMobile);
    if (!summary.exists) {
      const msg = 'Is mobile number se koi account nahi mila. Pehle naya account Sign Up karein.';
      setLoginError(msg);
      if (fromVoice) {
        setLoginVoiceFeedback(msg);
        voiceSpeakRef.current(msg, { listenAfter: true });
      }
      return false;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      const msg = 'Kripya sahi registered email address dalein (Enter a valid email address).';
      setLoginError(msg);
      if (fromVoice) {
        setLoginVoiceFeedback(LOGIN_GUIDE_PROMPTS.askForgotEmail);
        voiceSpeakRef.current(LOGIN_GUIDE_PROMPTS.askForgotEmail, {
          listenAfter: true,
          listenLang: 'en-IN',
        });
      }
      return false;
    }

    if (summary.email && summary.email.toLowerCase() !== cleanEmail) {
      const msg = 'Yeh email is mobile number ke registered email se match nahi karta.';
      setLoginError(msg);
      setLoginVoiceFeedback(msg);
      if (fromVoice) {
        voiceSpeakRef.current(msg, { listenAfter: true, listenLang: 'en-IN' });
      }
      return false;
    }

    setOtpSending(true);
    setLoginError(null);
    setForgotSuccessMsg(null);
    setLoginVoiceFeedback(`Aapke email ${cleanEmail} par PIN reset OTP bhej rahe hain...`);
    try {
      const displayName = summary.name || 'User';
      const res = await sendEmailOtp(cleanEmail, displayName);
      if (!res.ok) {
        const errMsg = res.error || 'Email OTP nahi bheja ja saka.';
        setLoginError(errMsg);
        setLoginVoiceFeedback(errMsg);
        if (fromVoice) {
          voiceSpeakRef.current('Email OTP bhejne mein samasya aayi. Kripya email aur settings jaanchein.');
        }
        return false;
      }
      setForgotOtpSent(true);
      setStaticOtpCode(res.staticOtp ?? null);
      setForgotOtpInput('');
      const otpSpeech = res.staticOtp
        ? `${displayName} ji, PIN reset ka 6-digit OTP hai: ${res.staticOtp.split('').join(' ')}. Kripya 6-digit OTP bolein.`
        : buildOtpSentSpeech(displayName, cleanEmail);
      setLoginVoiceFeedback(otpSpeech);
      if (fromVoice) {
        voiceSpeakRef.current(otpSpeech, { listenAfter: true });
      }
      return true;
    } finally {
      setOtpSending(false);
    }
  }, []);

  const handleResetPinWithOtp = useCallback(
    async (
      overrideOtp?: string,
      overrideNewPin?: string,
      overrideConfirmPin?: string,
      fromVoice = false,
    ) => {
      const st = loginStateRef.current;
      const candidateOtp = (overrideOtp ?? st.forgotOtpInput).replace(/\D/g, '');
      const candidatePin = (overrideNewPin ?? st.forgotNewPin).replace(/\D/g, '');
      const candidateConfirm = (overrideConfirmPin ?? st.forgotConfirmPin).replace(/\D/g, '');
      const cleanEmail = st.forgotEmail.trim().toLowerCase();

      if (candidateOtp.length !== 6 || !st.forgotOtpSent) {
        setForgotOtpInput('');
        setLoginError('Kripya email mein aaya 6-digit OTP dalein.');
        if (fromVoice) {
          setLoginVoiceFeedback(LOGIN_GUIDE_PROMPTS.repeatOtp);
          voiceSpeakRef.current(LOGIN_GUIDE_PROMPTS.repeatOtp, { listenAfter: true });
        }
        return;
      }

      if (candidatePin.length !== 4) {
        setLoginError('Naya PIN 4 digits ka hona chahiye (Enter a 4-digit new PIN).');
        if (fromVoice) {
          setLoginVoiceFeedback(LOGIN_GUIDE_PROMPTS.repeatNewPin);
          voiceSpeakRef.current(LOGIN_GUIDE_PROMPTS.repeatNewPin, { listenAfter: true });
        }
        return;
      }

      if (!fromVoice && candidateConfirm !== candidatePin) {
        setLoginError('Naya PIN aur Confirm PIN match nahi kar rahe (New PINs do not match).');
        return;
      }

      setOtpVerifying(true);
      setLoginError(null);
      try {
        const verifyRes = await verifyEmailOtp(cleanEmail, candidateOtp);
        if (!verifyRes.ok) {
          setForgotOtpInput('');
          setLoginError(verifyRes.error || 'Galat ya expired OTP hai.');
          if (fromVoice) {
            setLoginVoiceFeedback(LOGIN_GUIDE_PROMPTS.wrongOtp);
            voiceSpeakRef.current(LOGIN_GUIDE_PROMPTS.wrongOtp, { listenAfter: true });
          }
          return;
        }

        const resetRes = resetAccountPin(st.mobile, candidatePin, cleanEmail);
        if (!resetRes.ok) {
          setLoginError(resetRes.error);
          setLoginVoiceFeedback(resetRes.error);
          if (fromVoice) {
            voiceSpeakRef.current(resetRes.error, { listenAfter: true });
          }
          return;
        }

        setForgotMode(false);
        setForgotOtpSent(false);
        setForgotOtpInput('');
        setForgotNewPin('');
        setForgotConfirmPin('');
        setForgotEmail('');
        setStaticOtpCode(null);
        setLoginPin('');
        setLoginError(null);
        setForgotSuccessMsg('PIN badal gaya! Ab apne naye 4-digit PIN se login karein.');
        setLoginVoiceFeedback(LOGIN_GUIDE_PROMPTS.pinResetSuccess);
        if (fromVoice) {
          voiceSpeakRef.current(LOGIN_GUIDE_PROMPTS.pinResetSuccess, { listenAfter: true });
        }
      } finally {
        setOtpVerifying(false);
      }
    },
    [],
  );

  const handleLoginVoiceInput = useCallback(
    (transcript: string, alternatives?: string[]) => {
      const {
        mobile,
        pin,
        name,
        email,
        otpSent: hasOtpSent,
        forgotMode: inForgotMode,
        forgotEmail: fEmail,
        forgotOtpInput: fOtp,
        forgotOtpSent: fOtpSent,
      } = loginStateRef.current;
      const hasMobile = mobile.length === 10;
      const hasPin = pin.length === 4;
      const hasName = name.trim().length >= 2;
      const activeEmail = inForgotMode ? fEmail : email;
      const hasEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(activeEmail.trim());
      const hasOtpInput = inForgotMode && fOtp.replace(/\D/g, '').length === 6;

      const loginCtx = {
        hasMobile,
        hasPin,
        hasName,
        hasEmail,
        hasOtpSent: inForgotMode ? fOtpSent : hasOtpSent,
        forgotMode: inForgotMode,
        hasOtpInput,
      };
      let intent = parseLoginVoiceCommand(transcript, loginCtx);
      if (intent.kind === 'unclear' && alternatives && alternatives.length > 1) {
        for (const alt of alternatives.slice(1)) {
          const altIntent = parseLoginVoiceCommand(alt, loginCtx);
          if (altIntent.kind !== 'unclear') {
            intent = altIntent;
            break;
          }
        }
      }

      if (intent.kind === 'forgot_pin') {
        enterForgotPinMode(true);
        return;
      }

      if (intent.kind === 'back_to_login') {
        exitForgotPinMode(true);
        return;
      }

      if (inForgotMode) {
        if (intent.kind === 'help') {
          const prompt = !hasMobile
            ? LOGIN_GUIDE_PROMPTS.askForgotMobile
            : !fOtpSent
              ? LOGIN_GUIDE_PROMPTS.askForgotEmail
              : !hasOtpInput
                ? LOGIN_GUIDE_PROMPTS.askForgotOtp
                : LOGIN_GUIDE_PROMPTS.askNewPin;
          setLoginVoiceFeedback(prompt);
          voiceSpeakRef.current(prompt, {
            listenAfter: true,
            listenLang: hasMobile && !fOtpSent ? 'en-IN' : 'hi-IN',
          });
          return;
        }

        if (intent.kind === 'mobile') {
          setLoginError(null);
          setLoginMobile(intent.mobile);
          setLoginVoiceFeedback(LOGIN_GUIDE_PROMPTS.askForgotEmail);
          voiceSpeakRef.current(LOGIN_GUIDE_PROMPTS.askForgotEmail, {
            listenAfter: true,
            listenLang: 'en-IN',
          });
          return;
        }

        if (intent.kind === 'email') {
          setLoginError(null);
          setForgotEmail(intent.email);
          void issueForgotOtp(mobile, intent.email, true);
          return;
        }

        if (intent.kind === 'resend_otp') {
          void issueForgotOtp(mobile, fEmail, true);
          return;
        }

        if (intent.kind === 'otp') {
          setLoginError(null);
          setForgotOtpInput(intent.otp);
          setLoginVoiceFeedback(LOGIN_GUIDE_PROMPTS.askNewPin);
          voiceSpeakRef.current(LOGIN_GUIDE_PROMPTS.askNewPin, { listenAfter: true });
          return;
        }

        if (intent.kind === 'new_pin') {
          setForgotNewPin(intent.pin);
          setForgotConfirmPin(intent.pin);
          void handleResetPinWithOtp(fOtp, intent.pin, intent.pin, true);
          return;
        }

        const repeatPrompt = !hasMobile
          ? LOGIN_GUIDE_PROMPTS.repeatMobile
          : !fOtpSent
            ? LOGIN_GUIDE_PROMPTS.repeatEmail
            : !hasOtpInput
              ? LOGIN_GUIDE_PROMPTS.repeatOtp
              : LOGIN_GUIDE_PROMPTS.repeatNewPin;
        setLoginVoiceFeedback(repeatPrompt);
        voiceSpeakRef.current(repeatPrompt, {
          listenAfter: true,
          listenLang: hasMobile && !fOtpSent ? 'en-IN' : 'hi-IN',
        });
        return;
      }

      if (intent.kind === 'help') {
        const prompt = !hasMobile
          ? LOGIN_GUIDE_PROMPTS.askMobile
          : !hasPin
            ? LOGIN_GUIDE_PROMPTS.askPin
            : !hasName
              ? LOGIN_GUIDE_PROMPTS.askName
              : !hasEmail
                ? LOGIN_GUIDE_PROMPTS.askEmail
                : buildOtpSentSpeech(name.trim(), email.trim());
        setLoginVoiceFeedback(prompt);
        voiceSpeakRef.current(prompt, { listenAfter: true });
        return;
      }

      if (intent.kind === 'mobile') {
        setLoginError(null);
        setLoginMobile(intent.mobile);
        setLoginVoiceFeedback(LOGIN_GUIDE_PROMPTS.askPin);
        voiceSpeakRef.current(LOGIN_GUIDE_PROMPTS.askPin, { listenAfter: true });
        return;
      }

      if (intent.kind === 'pin') {
        setLoginError(null);
        const credCheck = verifyMobilePinCredentials(mobile, intent.pin);
        if (!credCheck.ok) {
          setLoginPin('');
          setLoginError(credCheck.error);
          setLoginVoiceFeedback(LOGIN_GUIDE_PROMPTS.wrongPin);
          voiceSpeakRef.current(LOGIN_GUIDE_PROMPTS.wrongPin, { listenAfter: true });
          return;
        }
        setLoginPin(intent.pin);
        if (credCheck.isExisting) {
          handleExistingUserLogin(mobile, intent.pin, true);
          return;
        }
        if (!hasName) {
          setLoginVoiceFeedback(LOGIN_GUIDE_PROMPTS.askName);
          voiceSpeakRef.current(LOGIN_GUIDE_PROMPTS.askName, { listenAfter: true, listenLang: 'en-IN' });
        } else if (!hasEmail) {
          setLoginVoiceFeedback(LOGIN_GUIDE_PROMPTS.askEmail);
          voiceSpeakRef.current(LOGIN_GUIDE_PROMPTS.askEmail, { listenAfter: true, listenLang: 'en-IN' });
        } else {
          void issueOtpForLogin(mobile, intent.pin, name, email, true);
        }
        return;
      }

      if (intent.kind === 'change_name') {
        setLoginError(null);
        setLoginName('');
        setOtpSent(false);
        setStaticOtpCode(null);
        setLoginOtpInput('');
        setLoginVoiceFeedback(LOGIN_GUIDE_PROMPTS.askName);
        voiceSpeakRef.current(LOGIN_GUIDE_PROMPTS.askName, {
          listenAfter: true,
          listenLang: 'en-IN',
        });
        return;
      }

      if (intent.kind === 'change_email') {
        setLoginError(null);
        if (inForgotMode) {
          setForgotEmail('');
          setForgotOtpSent(false);
          setForgotOtpInput('');
          setStaticOtpCode(null);
          setLoginVoiceFeedback(LOGIN_GUIDE_PROMPTS.askForgotEmail);
          voiceSpeakRef.current(LOGIN_GUIDE_PROMPTS.askForgotEmail, {
            listenAfter: true,
            listenLang: 'en-IN',
          });
        } else {
          setLoginEmail('');
          setOtpSent(false);
          setStaticOtpCode(null);
          setLoginOtpInput('');
          setLoginVoiceFeedback(LOGIN_GUIDE_PROMPTS.askEmail);
          voiceSpeakRef.current(LOGIN_GUIDE_PROMPTS.askEmail, {
            listenAfter: true,
            listenLang: 'en-IN',
          });
        }
        return;
      }

      if (intent.kind === 'name') {
        setLoginError(null);
        setLoginName(intent.name);
        if (hasEmail) {
          void issueOtpForLogin(mobile, pin, intent.name, email, true);
        } else {
          const msg = `Aapka naam ${intent.name} darj ho gaya. Ab apna email address bolein.`;
          setLoginVoiceFeedback(msg);
          voiceSpeakRef.current(msg, { listenAfter: true, listenLang: 'en-IN' });
        }
        return;
      }

      if (intent.kind === 'email') {
        setLoginError(null);
        setLoginEmail(intent.email);
        void issueOtpForLogin(mobile, pin, name, intent.email, true);
        return;
      }

      if (intent.kind === 'resend_otp') {
        void issueOtpForLogin(mobile, pin, name, email, true);
        return;
      }

      if (intent.kind === 'otp') {
        setLoginOtpInput(intent.otp);
        void handleVerifyOtpAndLogin(intent.otp, true);
        return;
      }

      // Unclear input: repeat ONLY the single value currently being asked!
      const repeatPrompt = !hasMobile
        ? LOGIN_GUIDE_PROMPTS.repeatMobile
        : !hasPin
          ? LOGIN_GUIDE_PROMPTS.repeatPin
          : !hasName
            ? LOGIN_GUIDE_PROMPTS.repeatName
            : !hasEmail
              ? LOGIN_GUIDE_PROMPTS.repeatEmail
              : LOGIN_GUIDE_PROMPTS.repeatOtp;
      const needEnglishStep = hasMobile && hasPin && (!hasName || !hasEmail);
      setLoginVoiceFeedback(repeatPrompt);
      voiceSpeakRef.current(repeatPrompt, {
        listenAfter: true,
        listenLang: needEnglishStep ? 'en-IN' : 'hi-IN',
      });
    },
    [
      enterForgotPinMode,
      exitForgotPinMode,
      handleExistingUserLogin,
      handleResetPinWithOtp,
      handleVerifyOtpAndLogin,
      issueForgotOtp,
      issueOtpForLogin,
    ],
  );

  const handleVoiceCommand = useCallback(
    (transcript: string, avgRms = 0.05, alternatives?: string[]) => {
      if (!profileRef.current) {
        handleLoginVoiceInput(transcript, alternatives);
        return;
      }

      setNoiseWarning(false);

      // Extremely high ambient noise with very weak/short text guard
      if (avgRms > 0.38 && transcript.trim().split(/\s+/).length <= 1) {
        setLastTranscript(transcript);
        handleLowClarity();
        return;
      }

      const awaiting = pendingRef.current.length > 0 || pendingDeleteRef.current !== null;
      let chosenTranscript = transcript;
      let parsed = parseVoiceInput(transcript, { awaitingConfirmation: awaiting });
      if (
        (parsed.kind === 'unrecognized' || parsed.kind === 'unclear_noise') &&
        alternatives &&
        alternatives.length > 1
      ) {
        for (const alt of alternatives.slice(1)) {
          const altParsed = parseVoiceInput(alt, { awaitingConfirmation: awaiting });
          if (altParsed.kind !== 'unrecognized' && altParsed.kind !== 'unclear_noise') {
            parsed = altParsed;
            chosenTranscript = alt;
            break;
          }
        }
      }
      setLastTranscript(chosenTranscript);
      setDetectedLanguage(parsed.language);

      // Pending voice delete confirmation takes precedence
      if (pendingDeleteRef.current) {
        const targetTx = pendingDeleteRef.current;
        const activeLoc = recognitionLangRef.current;
        if (parsed.kind === 'confirm_yes') {
          setUserData((prev) => ({
            ...prev,
            transactions: prev.transactions.filter((t) => t.id !== targetTx.id),
          }));
          setPendingDeleteTx(null);
          const msg =
            activeLoc === 'hi-IN'
              ? `${targetTx.item} delete ho gaya.`
              : `${targetTx.item} deleted.`;
          setAssistantMessage(msg);
          voiceSpeakRef.current(msg);
          return;
        }
        if (parsed.kind === 'confirm_cancel' || parsed.kind === 'confirm_repeat') {
          setPendingDeleteTx(null);
          const msg =
            activeLoc === 'hi-IN'
              ? 'Theek hai, entry surakshit hai.'
              : 'Okay, entry kept safely.';
          setAssistantMessage(msg);
          voiceSpeakRef.current(msg);
          return;
        }
      }

      if (parsed.kind === 'stop_speaking') {
        voiceStopSpeakRef.current();
        setAssistantMessage(
          recognitionLangRef.current === 'hi-IN' ? 'Bolna rok diya.' : 'Stopped speaking.',
        );
        return;
      }

      if (parsed.kind === 'toggle_guide') {
        const msgs = getLocaleMessages(recognitionLangRef.current);
        setVoiceGuideEnabled(parsed.enabled);
        const msg = parsed.enabled ? msgs.guideOn : msgs.guideOff;
        setAssistantMessage(msg);
        voiceSpeakRef.current(msg);
        return;
      }

      if (parsed.kind === 'voice_help') {
        const guide = getTabGuidePrompt(activeTabRef.current, recognitionLangRef.current);
        setAssistantMessage(guide.spokenGuide);
        voiceSpeakRef.current(guide.spokenGuide, { listenAfter: true });
        return;
      }

      if (parsed.kind === 'logout') {
        const activeLoc = recognitionLangRef.current;
        handleLogout();
        voiceSpeakRef.current(
          activeLoc === 'hi-IN'
            ? 'Logout ho gaya. Dobara login karne ke liye apna 10-digit mobile number bolein.'
            : 'Logged out. Speak your 10-digit mobile number to log in again.',
        );
        return;
      }

      if (parsed.kind === 'change_language') {
        voiceSetLangRef.current(parsed.locale);
        const msgs = getLocaleMessages(parsed.locale);
        setAssistantMessage(msgs.langSwitched);
        voiceSpeakRef.current(msgs.langSwitched, { ttsLang: parsed.locale });
        return;
      }

      if (parsed.kind === 'set_total_budget') {
        const locale = recognitionLangRef.current;
        const msgs = getLocaleMessages(locale);
        const divided = allocateMonthlyBudgetAcrossCategories(
          parsed.amount,
          userDataRef.current.budgets,
          parsed.mode ?? 'smart',
        );
        setUserData((prev) => ({
          ...prev,
          budgets: divided,
        }));
        setHighlightedBudgetCategory(null);
        setActiveTab('budgets');
        const msg =
          locale === 'hi-IN'
            ? `Monthly budget ${parsed.amount} rupaye sabhi categories mein baant diya gaya hai.`
            : `Monthly budget ${parsed.amount} ${msgs.currencyWord} divided across categories.`;
        setAssistantMessage(msg);
        voiceSpeakRef.current(msg);
        return;
      }

      if (parsed.kind === 'set_budget') {
        const locale = recognitionLangRef.current;
        const msgs = getLocaleMessages(locale);
        const existingLimit = userDataRef.current.budgets[parsed.category] ?? 0;
        const targetAmount = parsed.isNewCategory ? existingLimit : parsed.amount;
        setUserData((prev) => ({
          ...prev,
          budgets: {
            ...prev.budgets,
            [parsed.category]: parsed.isNewCategory ? (prev.budgets[parsed.category] ?? 0) : parsed.amount,
          },
        }));
        setHighlightedBudgetCategory(parsed.category);
        setActiveTab('budgets');
        const msg = parsed.isNewCategory
          ? locale === 'hi-IN'
            ? `${parsed.category} budget category add ho gayi hai. Limit ${targetAmount} rupaye hai.`
            : `${parsed.category} category added (${targetAmount} ${msgs.currencyWord}).`
          : locale === 'hi-IN'
            ? `${parsed.category} budget ${parsed.amount} rupaye set ho gaya.`
            : `${parsed.category}: ${parsed.amount} ${msgs.currencyWord}. ${msgs.saved}`;
        setAssistantMessage(msg);
        voiceSpeakRef.current(msg);
        return;
      }

      if (parsed.kind === 'remove_budget_category') {
        const locale = recognitionLangRef.current;
        const currentBudgets = userDataRef.current.budgets;
        const matchedKey = Object.keys(currentBudgets).find(
          (k) => k.toLowerCase() === parsed.category.toLowerCase(),
        );
        if (!matchedKey) {
          const notFoundMsg =
            locale === 'hi-IN'
              ? `${parsed.category} budget category nahi mili.`
              : `${parsed.category} budget category was not found.`;
          setAssistantMessage(notFoundMsg);
          voiceSpeakRef.current(notFoundMsg);
          return;
        }

        setUserData((prev) => {
          const nextBudgets = { ...prev.budgets };
          delete nextBudgets[matchedKey];
          return { ...prev, budgets: nextBudgets };
        });
        setHighlightedBudgetCategory((prev) =>
          prev?.toLowerCase() === matchedKey.toLowerCase() ? null : prev,
        );
        setActiveTab('budgets');
        const msg =
          locale === 'hi-IN'
            ? `${matchedKey} budget category hata di gayi hai.`
            : `${matchedKey} budget category removed.`;
        setAssistantMessage(msg);
        voiceSpeakRef.current(msg);
        return;
      }

      if (parsed.kind === 'add_recurring') {
        const locale = recognitionLangRef.current;
        const msgs = getLocaleMessages(locale);
        const created: RecurringExpense = {
          id: `rec-${Date.now()}`,
          label: parsed.label,
          hindiLabel: parsed.label,
          amount: parsed.amount,
          category: parsed.category,
        };
        setUserData((prev) => ({
          ...prev,
          recurring: [...prev.recurring, created],
        }));
        setActiveTab('budgets');
        const msg =
          locale === 'hi-IN'
            ? `${parsed.label}, ${parsed.amount} rupaye recurring shortcut mein add ho gaya.`
            : `${parsed.label} (${parsed.amount} ${msgs.currencyWord}) added to recurring expenses.`;
        setAssistantMessage(msg);
        voiceSpeakRef.current(msg);
        return;
      }

      if (parsed.kind === 'remove_recurring') {
        const locale = recognitionLangRef.current;
        const kw = parsed.keyword.toLowerCase();
        const matched = userDataRef.current.recurring.find(
          (r) =>
            r.label.toLowerCase().includes(kw) ||
            r.hindiLabel.toLowerCase().includes(kw) ||
            kw.includes(r.label.toLowerCase()),
        );
        if (!matched) {
          const notFound =
            locale === 'hi-IN'
              ? `${parsed.keyword} recurring shortcut nahi mila.`
              : `${parsed.keyword} recurring shortcut was not found.`;
          setAssistantMessage(notFound);
          voiceSpeakRef.current(notFound);
          return;
        }
        setUserData((prev) => ({
          ...prev,
          recurring: prev.recurring.filter((r) => r.id !== matched.id),
        }));
        setActiveTab('budgets');
        const msg =
          locale === 'hi-IN'
            ? `${matched.label} recurring shortcut hata diya gaya hai.`
            : `${matched.label} recurring shortcut removed.`;
        setAssistantMessage(msg);
        voiceSpeakRef.current(msg);
        return;
      }

      if (parsed.kind === 'log_recurring') {
        const locale = recognitionLangRef.current;
        const msgs = getLocaleMessages(locale);
        const kw = parsed.keyword.toLowerCase();
        const matched = userDataRef.current.recurring.find(
          (r) => r.label.toLowerCase().includes(kw) || r.hindiLabel.toLowerCase().includes(kw),
        );
        if (matched) {
          const newTx = createTransactionRecord({
            id: `rec-tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            item: matched.label,
            amount: matched.amount,
            category: matched.category,
            date: getTodayISO(),
            source: 'recurring',
          });
          const nextTransactions = [newTx, ...userDataRef.current.transactions];
          setUserData((prev) => ({ ...prev, transactions: nextTransactions }));
          const alerts = evaluateBudgetAlerts(
            nextTransactions,
            userDataRef.current.budgets,
            [matched.category],
            new Date(),
            locale,
          );
          const itemLabel = locale === 'hi-IN' ? matched.hindiLabel : matched.label;
          const base = `${itemLabel}, ${matched.amount} ${msgs.currencyWord}. ${msgs.saved}`;
          const msg = alerts.length > 0 ? `${base} ${alerts[0].spokenMessage}` : base;
          setAssistantMessage(msg);
          voiceSpeakRef.current(msg);
        } else {
          const msg = getLocaleMessages(locale).clarifyIntent;
          setAssistantMessage(msg);
          voiceSpeakRef.current(msg);
        }
        return;
      }

      if (parsed.kind === 'filter_history_category') {
        const msgs = getLocaleMessages(recognitionLangRef.current);
        setHistoryCategoryFilter(parsed.category);
        setActiveTab('history');
        const msg =
          recognitionLangRef.current === 'hi-IN'
            ? parsed.category === 'All'
              ? 'History mein sabhi categories dikh rahi hain.'
              : `History mein sirf ${parsed.category} dikha raha hoon.`
            : `${msgs.navTabs.history}: ${parsed.category}`;
        setAssistantMessage(msg);
        voiceSpeakRef.current(msg);
        return;
      }

      if (parsed.kind === 'delete_history_item') {
        const msgs = getLocaleMessages(recognitionLangRef.current);
        const sorted = [...userDataRef.current.transactions].sort(
          (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
        );
        const match =
          parsed.target === 'last'
            ? sorted[0]
            : sorted.find((t) => t.item.toLowerCase().includes(parsed.target.toLowerCase())) ?? sorted[0];

        if (!match) {
          const msg = msgs.cancelled;
          setAssistantMessage(msg);
          voiceSpeakRef.current(msg);
          return;
        }
        setActiveTab('history');
        setPendingDeleteTx(match);
        const ask = `${match.item}, ${Math.round(match.amount)} ${msgs.currencyWord}. ${msgs.confirmSuffix}`;
        setAssistantMessage(ask);
        voiceSpeakRef.current(ask, { listenAfter: true });
        return;
      }

      if (parsed.kind === 'expenses') {
        setQueryAnswer(null);
        setPendingItems(parsed.items);
        const confirmSpeech = buildConfirmationSpeech(parsed.items, recognitionLangRef.current);
        setAssistantMessage(confirmSpeech);
        voiceSpeakRef.current(confirmSpeech, { listenAfter: true });
        return;
      }

      if (parsed.kind === 'confirm_yes') {
        commitPendingExpenses(pendingRef.current, transcript);
        return;
      }

      if (parsed.kind === 'confirm_cancel') {
        setPendingItems([]);
        const msg = getLocaleMessages(recognitionLangRef.current).cancelled;
        setAssistantMessage(msg);
        voiceSpeakRef.current(msg);
        return;
      }

      if (parsed.kind === 'confirm_repeat') {
        const msg = getLocaleMessages(recognitionLangRef.current).repeatWords;
        setAssistantMessage(msg);
        voiceSpeakRef.current(msg, { listenAfter: true });
        return;
      }

      if (parsed.kind === 'confirm_correction') {
        const current = pendingRef.current;
        if (current.length === 0) return;

        let targetIdx = -1;
        if (parsed.itemName) {
          const targetLower = parsed.itemName.toLowerCase();
          targetIdx = current.findIndex((it) => it.item.toLowerCase().includes(targetLower));
        }
        if (targetIdx === -1) {
          targetIdx = 0;
        }

        const updated = current.map((it, idx) =>
          idx === targetIdx
            ? {
                ...it,
                amount: parsed.amount ?? it.amount,
                category: parsed.category ?? it.category,
              }
            : it,
        );
        setPendingItems(updated);
        const changed = updated[targetIdx];
        const reConfirm = buildConfirmationSpeech([changed], recognitionLangRef.current);
        setAssistantMessage(reConfirm);
        voiceSpeakRef.current(reConfirm, { listenAfter: true });
        return;
      }

      if (parsed.kind === 'cashflow_history') {
        setPendingItems([]);
        setQueryAnswer(null);
        const summary = computeTimeRangeCashflow(
          userDataRef.current.transactions,
          parsed.timeRange,
          new Date(),
          recognitionLangRef.current,
        );
        setHistoryTimeRange(parsed.timeRange);
        setHistoryCategoryFilter('All');
        setActiveTab('history');
        setAssistantMessage(summary.spokenText);
        voiceSpeakRef.current(summary.spokenText);
        return;
      }

      if (parsed.kind === 'navigate') {
        const locale = recognitionLangRef.current;
        const msgs = getLocaleMessages(locale);
        setHighlightedBudgetCategory(null);
        setBudgetQueryAnswer(null);
        setActiveTab(parsed.tab);
        if (parsed.tab === 'reports' && parsed.readReport) {
          setAssistantMessage(msgs.reportOpened);
          setAutoReadTrigger((n) => n + 1);
        } else {
          const msg = voiceGuideRef.current
            ? getTabGuidePrompt(parsed.tab, locale).spokenGuide
            : `${msgs.navTabs[parsed.tab]} ${msgs.openedTabSuffix}`;
          setAssistantMessage(msg);
          voiceSpeakRef.current(msg);
        }
        return;
      }

      if (parsed.kind === 'query') {
        setPendingItems([]);
        const ans = answerFinancialQuery(
          parsed.queryType,
          userDataRef.current.transactions,
          userDataRef.current.budgets,
          parsed.category,
          new Date(),
          recognitionLangRef.current,
        );
        setQueryAnswer(ans);
        setAssistantMessage(ans.spokenText);

        // Redirect user automatically to the relevant screen (History, Budgets, or Reports)
        if (parsed.queryType === 'category_budget' || parsed.queryType === 'total_budget') {
          setHighlightedBudgetCategory(parsed.category ?? null);
          setBudgetQueryAnswer(ans);
          setActiveTab('budgets');
        } else if (parsed.queryType === 'today') {
          setHistoryTimeRange({ kind: 'today' });
          setHistoryCategoryFilter('All');
          setActiveTab('history');
        } else if (parsed.queryType === 'week') {
          setHistoryTimeRange({ kind: 'this_week' });
          setHistoryCategoryFilter('All');
          setActiveTab('history');
        } else if (parsed.queryType === 'month') {
          setHistoryTimeRange({ kind: 'this_month' });
          setHistoryCategoryFilter('All');
          setActiveTab('history');
        } else if (parsed.queryType === 'category_spend') {
          setHistoryTimeRange({ kind: 'this_month' });
          setHistoryCategoryFilter(parsed.category ?? 'All');
          setActiveTab('history');
        }

        voiceSpeakRef.current(ans.spokenText);
        return;
      }

      if (parsed.kind === 'unclear_noise') {
        handleLowClarity();
        return;
      }

      // Unrecognized gentle clarification
      const prompt = getLocaleMessages(recognitionLangRef.current).clarifyIntent;
      setAssistantMessage(prompt);
      voiceSpeakRef.current(prompt);
    },
    [commitPendingExpenses, createTransactionRecord, handleLoginVoiceInput, handleLogout, handleLowClarity],
  );

  const voice = useVoiceEngine({
    onFinalTranscript: handleVoiceCommand,
    onLowClarity: handleLowClarity,
  });
  useEffect(() => {
    recognitionLangRef.current = voice.recognitionLang;
    voiceSpeakRef.current = voice.speak;
    voiceStopSpeakRef.current = voice.stopSpeaking;
    voiceSetLangRef.current = voice.setRecognitionLang;
  }, [voice.recognitionLang, voice.speak, voice.stopSpeaking, voice.setRecognitionLang]);

  const cashflowSummary = useMemo<CashflowSummary | null>(() => {
    if (historyTimeRange.kind === 'all') return null;
    return computeTimeRangeCashflow(
      userData.transactions,
      historyTimeRange,
      undefined,
      voice.recognitionLang,
    );
  }, [userData.transactions, historyTimeRange, voice.recognitionLang]);

  const activeAlerts = useMemo(
    () =>
      evaluateBudgetAlerts(
        userData.transactions,
        userData.budgets,
        undefined,
        undefined,
        voice.recognitionLang,
      ),
    [userData.transactions, userData.budgets, voice.recognitionLang],
  );

  // Automatically greet user when opening the tab
  const didGreetOnMountRef = useRef(false);
  useEffect(() => {
    if (didGreetOnMountRef.current) return;
    didGreetOnMountRef.current = true;
    const timer = window.setTimeout(() => {
      if (!profileRef.current) {
        setLoginVoiceFeedback(LOGIN_GUIDE_PROMPTS.askMobile);
        voiceSpeakRef.current(LOGIN_GUIDE_PROMPTS.askMobile);
      } else if (voiceGuideRef.current) {
        const loc = recognitionLangRef.current;
        const msgs = getLocaleMessages(loc);
        const greeting = `${msgs.greetingWord} ${profileRef.current.name}! ${getTabGuidePrompt(activeTabRef.current, loc).spokenGuide}`;
        setAssistantMessage(greeting);
        voiceSpeakRef.current(greeting);
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, []);

  const handleLogRecurring = (item: RecurringExpense) => {
    const newTx = createTransactionRecord({
      id: `rec-tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      item: item.label,
      amount: item.amount,
      category: item.category,
      date: getTodayISO(),
      source: 'recurring',
    });
    const nextTransactions = [newTx, ...userData.transactions];
    setUserData((prev) => ({
      ...prev,
      transactions: nextTransactions,
    }));

    const locale = voice.recognitionLang;
    const msgs = getLocaleMessages(locale);
    const alerts = evaluateBudgetAlerts(nextTransactions, userData.budgets, [item.category], new Date(), locale);
    const itemLabel = locale === 'hi-IN' ? item.hindiLabel : item.label;
    const base = `${itemLabel}, ${item.amount} ${msgs.currencyWord}. ${msgs.saved}`;
    voice.speak(alerts.length > 0 ? `${base} ${alerts[0].spokenMessage}` : base);
  };

  const handleAddManualTransaction = (tx: Omit<Transaction, 'id' | 'createdAt'>) => {
    const created = createTransactionRecord({
      ...tx,
      id: `manual-${Date.now()}`,
    });
    const nextTransactions = [created, ...userData.transactions];
    setUserData((prev) => ({ ...prev, transactions: nextTransactions }));
    const alerts = evaluateBudgetAlerts(
      nextTransactions,
      userData.budgets,
      [tx.category],
      new Date(),
      voice.recognitionLang,
    );
    if (alerts.length > 0) {
      voice.speak(alerts[0].spokenMessage);
    }
  };

  const loginAccountSummary = useMemo(() => getAccountSummaryByMobile(loginMobile), [loginMobile]);
  const isExistingLoginUser = loginAccountSummary.exists;
  const maskedRegisteredEmail = useMemo(() => {
    const raw = loginAccountSummary.email;
    if (!raw || !raw.includes('@')) return null;
    const [local, domain] = raw.split('@');
    if (local.length <= 2) return `${local[0] || '*'}***@${domain}`;
    return `${local.slice(0, 2)}***${local.slice(-1)}@${domain}`;
  }, [loginAccountSummary.email]);

  if (!profile) {
    return (
      <LoginScreen
        mobile={loginMobile}
        pin={loginPin}
        name={loginName}
        email={loginEmail}
        otpInput={loginOtpInput}
        otpSent={otpSent}
        staticOtpCode={staticOtpCode}
        otpSending={otpSending}
        otpVerifying={otpVerifying}
        isExistingUser={isExistingLoginUser}
        forgotMode={forgotMode}
        forgotEmail={forgotEmail}
        forgotOtpInput={forgotOtpInput}
        forgotOtpSent={forgotOtpSent}
        forgotNewPin={forgotNewPin}
        forgotConfirmPin={forgotConfirmPin}
        forgotSuccessMsg={forgotSuccessMsg}
        maskedRegisteredEmail={maskedRegisteredEmail}
        error={loginError}
        isListening={voice.isListening}
        isSpeaking={voice.isSpeaking}
        isMicMuted={voice.isMicMuted}
        isAssistantMuted={voice.isAssistantMuted}
        interimTranscript={voice.interimTranscript}
        voiceFeedback={loginVoiceFeedback}
        waveformBars={voice.waveformBars}
        onChangeMobile={(val) => {
          setForgotSuccessMsg(null);
          setLoginMobile(val);
        }}
        onChangePin={(val) => {
          setForgotSuccessMsg(null);
          setLoginPin(val);
        }}
        onChangeName={setLoginName}
        onChangeEmail={setLoginEmail}
        onChangeOtpInput={setLoginOtpInput}
        onChangeForgotEmail={setForgotEmail}
        onChangeForgotOtpInput={setForgotOtpInput}
        onChangeForgotNewPin={setForgotNewPin}
        onChangeForgotConfirmPin={setForgotConfirmPin}
        onClearError={() => setLoginError(null)}
        onMicToggle={() => {
          if (voice.isListening) {
            voice.stopListening();
          } else {
            const needEn = forgotMode
              ? loginMobile.length === 10 && !forgotOtpSent
              : !isExistingLoginUser &&
                loginMobile.length === 10 &&
                loginPin.length === 4 &&
                !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(loginEmail.trim()) &&
                !otpSent;
            voice.startListening(needEn ? 'en-IN' : 'hi-IN');
          }
        }}
        onToggleMicMute={voice.toggleMicMute}
        onToggleAssistantMute={voice.toggleAssistantMute}
        onPauseMic={() => {
          if (voice.isListening) voice.stopListening();
          if (voice.isSpeaking) voice.stopSpeaking();
        }}
        onSpeakPrompt={(txt, listenAfter) => voice.speak(txt, { listenAfter })}
        onSubmitVoiceLoginText={(txt) => handleLoginVoiceInput(txt)}
        onRequestOtp={() => {
          void issueOtpForLogin(loginMobile, loginPin, loginName, loginEmail);
        }}
        onResendOtp={() => {
          void issueOtpForLogin(loginMobile, loginPin, loginName, loginEmail);
        }}
        onVerifyOtpAndLogin={() => {
          void handleVerifyOtpAndLogin();
        }}
        onLoginExisting={() => handleExistingUserLogin()}
        onCancelOtp={() => {
          setOtpSent(false);
          setStaticOtpCode(null);
          setLoginOtpInput('');
          setLoginError(null);
        }}
        onOpenForgotPin={() => enterForgotPinMode(false)}
        onCloseForgotPin={() => exitForgotPinMode(false)}
        onRequestForgotOtp={() => {
          void issueForgotOtp(loginMobile, forgotEmail);
        }}
        onResendForgotOtp={() => {
          void issueForgotOtp(loginMobile, forgotEmail);
        }}
        onResetPinWithOtp={() => {
          void handleResetPinWithOtp();
        }}
        onCancelForgotOtp={() => {
          setForgotOtpSent(false);
          setStaticOtpCode(null);
          setForgotOtpInput('');
          setForgotNewPin('');
          setForgotConfirmPin('');
          setLoginError(null);
        }}
      />
    );
  }

  const handleSelectLanguage = (newLang: SpeechLocale) => {
    voice.setRecognitionLang(newLang);
    const msgs = getLocaleMessages(newLang);
    setAssistantMessage(msgs.langSwitched);
    if (voiceGuideRef.current) {
      voice.speak(msgs.langSwitched, { ttsLang: newLang });
    }
  };

  const handleSelectTab = (tab: TabId) => {
    setActiveTab(tab);
    if (voiceGuideEnabled) {
      const guide = getTabGuidePrompt(tab, voice.recognitionLang);
      setAssistantMessage(guide.spokenGuide);
      voice.speak(guide.spokenGuide);
    }
  };

  const navLabels = getLocaleMessages(voice.recognitionLang).navTabs;
  const tabs: { id: TabId; label: string; icon: typeof Mic }[] = [
    { id: 'home', label: navLabels.home, icon: Mic },
    { id: 'history', label: navLabels.history, icon: History },
    { id: 'budgets', label: navLabels.budgets, icon: Wallet },
    { id: 'reports', label: navLabels.reports, icon: BarChart3 },
    { id: 'settings', label: navLabels.settings, icon: Settings },
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'transparent' }}>
      {/* Top Accessible Header */}
      <header
        style={{
          background: 'rgba(13, 22, 36, 0.94)',
          backdropFilter: 'blur(10px)',
          borderBottom: '2px solid rgba(245, 196, 81, 0.32)',
          padding: '12px 20px',
          position: 'sticky',
          top: 0,
          zIndex: 20,
        }}
      >
        <div
          style={{
            maxWidth: '1040px',
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '50px',
                height: '50px',
                borderRadius: '999px',
                border: '2px solid var(--gold)',
                overflow: 'hidden',
                background: '#050910',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 14px rgba(245, 196, 81, 0.28)',
              }}
            >
              <img
                src="./arthavoice-logo.jpg"
                alt="ArthaVoice Logo"
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: '23px', fontWeight: 800, lineHeight: 1.15, color: 'var(--text-primary)' }}>
                ArthaVoice
              </h1>
              <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--gold)' }}>
                Speak your money. In your words.
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              type="button"
              onClick={() => handleSelectTab('settings')}
              title="Open Profile & Settings"
              style={{
                padding: '6px 14px',
                borderRadius: '999px',
                background: activeTab === 'settings' ? 'var(--emerald-light)' : 'var(--bg-subtle)',
                border: activeTab === 'settings' ? '1px solid var(--gold)' : '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                fontWeight: 700,
                fontSize: '16px',
                cursor: 'pointer',
              }}
            >
              {profile.name}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ minHeight: '46px', padding: '8px 14px', fontSize: '16px' }}
              onClick={() => {
                voice.stopListening();
                voice.stopSpeaking();
                handleLogout();
              }}
            >
              <LogOut size={18} aria-hidden="true" />
              Logout
            </button>
          </div>
        </div>

        {/* 5 Functional Navigation Tabs */}
        <nav
          aria-label="Primary Navigation"
          style={{
            maxWidth: '1040px',
            margin: '12px auto 0',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
            gap: '8px',
          }}
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectTab(tab.id)}
                className={`btn ${isActive ? 'btn-primary' : 'btn-secondary'}`}
                style={{
                  minHeight: '52px',
                  padding: '8px 10px',
                  fontSize: '17px',
                  flexWrap: 'wrap',
                }}
              >
                <Icon size={20} aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Persistent Global Voice Guide Bar across all 4 tabs */}
      <VoiceGuideBar
        activeTab={activeTab}
        locale={voice.recognitionLang}
        voiceGuideEnabled={voiceGuideEnabled}
        onToggleVoiceGuide={() => {
          const next = !voiceGuideEnabled;
          setVoiceGuideEnabled(next);
          const msgs = getLocaleMessages(voice.recognitionLang);
          voice.speak(next ? msgs.guideOn : msgs.guideOff);
        }}
        isListening={voice.isListening}
        isSpeaking={voice.isSpeaking}
        isMicMuted={voice.isMicMuted}
        isAssistantMuted={voice.isAssistantMuted}
        interimTranscript={voice.interimTranscript}
        assistantMessage={assistantMessage}
        waveformBars={voice.waveformBars}
        pendingDeleteTx={pendingDeleteTx}
        onMicToggle={() => (voice.isListening ? voice.stopListening() : voice.startListening())}
        micError={voice.micError}
        onToggleMicMute={voice.toggleMicMute}
        onToggleAssistantMute={voice.toggleAssistantMute}
        onChangeLocale={handleSelectLanguage}
        onStopSpeaking={voice.stopSpeaking}
        onSpeakGuide={() => {
          const guide = getTabGuidePrompt(activeTab, voice.recognitionLang);
          setAssistantMessage(guide.spokenGuide);
          voice.speak(guide.spokenGuide, { listenAfter: true });
        }}
        onSubmitVoiceText={(txt) => handleVoiceCommand(txt, 0.05)}
        onConfirmDelete={() => handleVoiceCommand('Haan', 0.05)}
        onCancelDelete={() => handleVoiceCommand('Nahi', 0.05)}
      />

      {/* Main Content */}
      <main
        style={{
          flex: 1,
          width: '100%',
          maxWidth: '1040px',
          margin: '0 auto',
          padding: '20px 16px 40px',
        }}
      >
        {activeTab === 'home' && (
          <VoiceHomeTab
            todayTotal={todayTotal}
            monthTotal={monthTotal}
            activeAlerts={activeAlerts}
            isListening={voice.isListening}
            isSpeaking={voice.isSpeaking}
            isMicMuted={voice.isMicMuted}
            speechSupported={voice.speechSupported}
            interimTranscript={voice.interimTranscript}
            lastTranscript={lastTranscript}
            detectedLanguage={detectedLanguage}
            assistantMessage={assistantMessage}
            noiseWarning={noiseWarning}
            noiseLevel={voice.noiseLevel}
            micError={voice.micError}
            waveformBars={voice.waveformBars}
            recognitionLang={voice.recognitionLang}
            onChangeRecognitionLang={handleSelectLanguage}
            pendingItems={pendingItems}
            budgetCategories={getAllExpenseCategories(userData.budgets)}
            queryAnswer={queryAnswer}
            onMicToggle={() => (voice.isListening ? voice.stopListening() : voice.startListening())}
            onToggleMicMute={voice.toggleMicMute}
            onStopSpeaking={voice.stopSpeaking}
            onSubmitTextCommand={(text) => handleVoiceCommand(text, 0.05)}
            onUpdatePendingItem={(tempId, patch) =>
              setPendingItems((prev) =>
                prev.map((it) => (it.tempId === tempId ? { ...it, ...patch } : it)),
              )
            }
            onRemovePendingItem={(tempId) =>
              setPendingItems((prev) => prev.filter((it) => it.tempId !== tempId))
            }
            onConfirmSave={() => commitPendingExpenses(pendingItems, lastTranscript)}
            onCancelPending={() => {
              setPendingItems([]);
              const cancelledMsg = getLocaleMessages(voice.recognitionLang).cancelled;
              setAssistantMessage(cancelledMsg);
              voice.speak(cancelledMsg);
            }}
            onSpeakText={(txt) => voice.speak(txt)}
          />
        )}

        {activeTab === 'history' && (
          <HistoryTab
            transactions={userData.transactions}
            budgetCategories={getAllExpenseCategories(userData.budgets)}
            timeRange={historyTimeRange}
            selectedCategory={historyCategoryFilter}
            cashflowSummary={cashflowSummary}
            locale={voice.recognitionLang}
            onChangeTimeRange={(range) => setHistoryTimeRange(range)}
            onChangeCategory={(cat) => setHistoryCategoryFilter(cat)}
            onSpeakText={(txt) => voice.speak(txt)}
            onAskCashflowQuery={(txt) => handleVoiceCommand(txt, 0.05)}
            onUpdateTransaction={(id, patch) =>
              setUserData((prev) => ({
                ...prev,
                transactions: prev.transactions.map((t) => (t.id === id ? { ...t, ...patch } : t)),
              }))
            }
            onDeleteTransaction={(id) =>
              setUserData((prev) => ({
                ...prev,
                transactions: prev.transactions.filter((t) => t.id !== id),
              }))
            }
            onAddManualTransaction={handleAddManualTransaction}
            onResetSampleData={() => setUserData(createInitialUserData(false))}
          />
        )}

        {activeTab === 'budgets' && (
          <BudgetsTab
            transactions={userData.transactions}
            budgets={userData.budgets}
            recurring={userData.recurring}
            locale={voice.recognitionLang}
            highlightedCategory={highlightedBudgetCategory}
            budgetAnswer={budgetQueryAnswer}
            onClearAnswer={() => {
              setHighlightedBudgetCategory(null);
              setBudgetQueryAnswer(null);
            }}
            onUpdateBudget={(category: Category, newLimit: number) =>
              setUserData((prev) => ({
                ...prev,
                budgets: { ...prev.budgets, [category]: newLimit },
              }))
            }
            onSetAllBudgets={(nextBudgets) =>
              setUserData((prev) => ({
                ...prev,
                budgets: nextBudgets,
              }))
            }
            onRemoveBudgetCategory={(category: Category) => {
              setUserData((prev) => {
                const nextBudgets = { ...prev.budgets };
                delete nextBudgets[category];
                return { ...prev, budgets: nextBudgets };
              });
              if (highlightedBudgetCategory === category) {
                setHighlightedBudgetCategory(null);
              }
            }}
            onLogRecurring={handleLogRecurring}
            onAddRecurring={(item) =>
              setUserData((prev) => ({
                ...prev,
                recurring: [...prev.recurring, { ...item, id: `rec-${Date.now()}` }],
              }))
            }
            onRemoveRecurring={(id) =>
              setUserData((prev) => ({
                ...prev,
                recurring: prev.recurring.filter((r) => r.id !== id),
              }))
            }
          />
        )}

        {activeTab === 'reports' && (
          <ReportsTab
            transactions={userData.transactions}
            budgets={userData.budgets}
            locale={voice.recognitionLang}
            isSpeaking={voice.isSpeaking}
            autoReadTrigger={autoReadTrigger}
            onSpeakSequence={voice.speakSequence}
            onStopSpeaking={voice.stopSpeaking}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsTab
            key={profile.id}
            profile={profile}
            userData={userData}
            voiceGuideEnabled={voiceGuideEnabled}
            isMicMuted={voice.isMicMuted}
            isAssistantMuted={voice.isAssistantMuted}
            recognitionLang={voice.recognitionLang}
            hasNativeVoice={voice.hasNativeVoice}
            nativeVoiceName={voice.nativeVoiceName}
            onToggleVoiceGuide={() => {
              const next = !voiceGuideEnabled;
              setVoiceGuideEnabled(next);
              const msgs = getLocaleMessages(voice.recognitionLang);
              voice.speak(next ? msgs.guideOn : msgs.guideOff);
            }}
            onToggleMicMute={voice.toggleMicMute}
            onToggleAssistantMute={voice.toggleAssistantMute}
            onChangeRecognitionLang={handleSelectLanguage}
            onUpdateProfile={(updates) => {
              const res = updateUserProfile(profile.mobile, updates);
              if (res.ok) {
                setProfile(res.profile);
              }
              return res;
            }}
            onChangePin={(currentPin, newPin) => {
              const res = changeAccountPin(profile.mobile, currentPin, newPin);
              if (res.ok) {
                setProfile(res.profile);
              }
              return res;
            }}
            onLogout={() => {
              voice.stopListening();
              voice.stopSpeaking();
              handleLogout();
            }}
          />
        )}
      </main>
    </div>
  );
}

export default App;
