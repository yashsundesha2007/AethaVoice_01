import { describe, expect, it } from 'vitest';
import {
  allocateMonthlyBudgetAcrossCategories,
  answerFinancialQuery,
  computeTimeRangeCashflow,
  evaluateBudgetAlerts,
} from './budgetAndQueries';
import {
  changeAccountPin,
  createInitialUserData,
  getAccountSummaryByMobile,
  loginWithMobilePin,
  resetAccountPin,
  updateUserProfile,
} from './storage';
import {
  buildConfirmationSpeech,
  normalizeNumberWords,
  normalizeSpokenEmail,
  parseLoginVoiceCommand,
  parseVoiceInput,
} from './voiceParser';
import { getTabGuidePrompt } from './voiceGuidePrompts';
import {
  convertHinglishToDevanagari,
  transliterateIndicToLatin,
} from './indianTransliterate';
import { findEnglishSpeechMatch } from './i18n';
import type { Transaction } from '../types';
import { DEFAULT_BUDGETS, getAllBudgetCategories } from '../constants';
import { formatDayName, formatFullDayAndDate, formatTime12h } from './dateUtils';

const FIXED_NOW = new Date(2026, 10, 25, 11, 0, 0); // 2026-11-25

describe('normalizeNumberWords', () => {
  it('converts Hindi/Hinglish compound numbers and colloquial fractions', () => {
    expect(normalizeNumberWords('ek sau bees')).toBe('120');
    expect(normalizeNumberWords('dhai sau')).toBe('250');
    expect(normalizeNumberWords('dedh sau')).toBe('150');
    expect(normalizeNumberWords('sawa sau')).toBe('125');
    expect(normalizeNumberWords('paune sau')).toBe('75');
    expect(normalizeNumberWords('sadhe teen sau')).toBe('350');
    expect(normalizeNumberWords('do hazar paanch sau')).toBe('2500');
    expect(normalizeNumberWords('sau rupaye')).toBe('100 rupaye');
  });
});

describe('parseVoiceInput', () => {
  it('parses Hinglish multi-item sentence with conversational fillers', () => {
    const res = parseVoiceInput('Arre aaj sabzi pe 120 aur auto ka 60 diya', { now: FIXED_NOW });
    expect(res.kind).toBe('expenses');
    if (res.kind === 'expenses') {
      expect(res.language).toBe('Hinglish');
      expect(res.items).toHaveLength(2);
      expect(res.items[0]).toMatchObject({ item: 'Sabzi', amount: 120, category: 'Food', date: '2026-11-25' });
      expect(res.items[1]).toMatchObject({ item: 'Auto', amount: 60, category: 'Transport', date: '2026-11-25' });
    }
  });

  it('parses regional Gujarati/Rajasthani terms and phonetic numbers', () => {
    const res = parseVoiceInput('Aaje shaak ke ek sau bees aur riksha na chalis rupaye', { now: FIXED_NOW });
    expect(res.kind).toBe('expenses');
    if (res.kind === 'expenses') {
      expect(res.language).toBe('Gujarati');
      expect(res.items).toHaveLength(2);
      expect(res.items[0]).toMatchObject({ item: 'Shaak', amount: 120, category: 'Food' });
      expect(res.items[1]).toMatchObject({ item: 'Riksha', amount: 40, category: 'Transport' });
    }
  });

  it('parses Devanagari Hindi input with dhai sau', () => {
    const res = parseVoiceInput('दवाई का ढाई सौ रुपये खर्च हुआ', { now: FIXED_NOW });
    expect(res.kind).toBe('expenses');
    if (res.kind === 'expenses') {
      expect(res.language).toBe('Hindi');
      expect(res.items[0]).toMatchObject({ item: 'Dawai', amount: 250, category: 'Medical' });
    }
  });

  it('parses Gujarati script and multi-script Indian digits accurately', () => {
    const gujarati = parseVoiceInput('શાક ૧૨૦ અને દૂધ ૬૦', { now: FIXED_NOW });
    expect(gujarati.kind).toBe('expenses');
    if (gujarati.kind === 'expenses') {
      expect(gujarati.language).toBe('Gujarati');
      expect(gujarati.items.map((i) => i.amount)).toEqual([120, 60]);
      expect(gujarati.items[0].category).toBe('Food');
      expect(gujarati.items[1].category).toBe('Groceries');
    }

    const bengaliDigits = parseVoiceInput('Tea ১৫০', { now: FIXED_NOW });
    expect(bengaliDigits.kind).toBe('expenses');
    if (bengaliDigits.kind === 'expenses') {
      expect(bengaliDigits.language).toBe('Bengali');
      expect(bengaliDigits.items[0].amount).toBe(150);
    }
  });

  it('handles confirmation loop yes, cancel, and item-specific correction', () => {
    const yes = parseVoiceInput('Haan save kar do', { awaitingConfirmation: true });
    expect(yes.kind).toBe('confirm_yes');

    const corr = parseVoiceInput('Nahi, sabzi 150 tha', { awaitingConfirmation: true });
    expect(corr.kind).toBe('confirm_correction');
    if (corr.kind === 'confirm_correction') {
      expect(corr.itemName).toBe('Sabzi');
      expect(corr.amount).toBe(150);
    }

    const cancel = parseVoiceInput('Radd karo', { awaitingConfirmation: true });
    expect(cancel.kind).toBe('confirm_cancel');

    const repeat = parseVoiceInput('Nahi', { awaitingConfirmation: true });
    expect(repeat.kind).toBe('confirm_repeat');

    const repeatEn = parseVoiceInput('No', { awaitingConfirmation: true });
    expect(repeatEn.kind).toBe('confirm_repeat');

    const gujaratiYes = parseVoiceInput('હા', { awaitingConfirmation: true });
    expect(gujaratiYes.kind).toBe('confirm_yes');

    const gujaratiNo = parseVoiceInput('ના', { awaitingConfirmation: true });
    expect(gujaratiNo.kind).toBe('confirm_repeat');

    const gujConfirm = buildConfirmationSpeech(
      [{ tempId: '1', item: 'Shaak', amount: 120, category: 'Food', date: '2026-11-25' }],
      'gu-IN',
    );
    expect(gujConfirm).toContain('રૂપિયા');
    expect(getTabGuidePrompt('home', 'gu-IN').spokenGuide).toContain('વોઇસ હોમ');
    expect(getTabGuidePrompt('settings', 'en-IN').spokenGuide).toContain('Settings is open');
    expect(transliterateIndicToLatin('ભાષા ગુજરાતી પર સેટ થઈ ગઈ છે.')).toMatch(/^[a-zA-Z0-9\s.]+$/);
    expect(transliterateIndicToLatin('સેવ થઈ ગયું.')).toMatch(/^[a-zA-Z0-9\s.]+$/);

    const sampleHinglish =
      'Namaste Vidhi Swarnkar! Aap Voice Home par hain. Kharch likhne ke liye bolein jaise, Sabzi pe 120 rupaye diya. Ya hisab poochne ke liye bolein, Last week cashflow dikhao.';
    const devanagariTts = convertHinglishToDevanagari(sampleHinglish);
    expect(devanagariTts).toContain('नमस्ते');
    expect(devanagariTts).toContain('खर्च');
    expect(devanagariTts).toContain('एक सौ बीस');
    expect(devanagariTts).not.toMatch(/[A-Za-z]/);
    expect(convertHinglishToDevanagari('70 75 80 99')).toBe('सत्तर पचहत्तर अस्सी निन्यानवे');
    const mixedHindiItem = convertHinglishToDevanagari(
      'शॉपिंग, 2000 rupaye. Sahi hai? Haan ya Nahi bolein.',
    );
    expect(mixedHindiItem).toBe('शॉपिंग, दो हज़ार रुपये. सही है? हाँ या नहीं बोलें.');
    expect(mixedHindiItem).not.toMatch(/[A-Za-z0-9]/);

    const englishFallbackTts = findEnglishSpeechMatch(sampleHinglish);
    expect(englishFallbackTts).toBe(
      'Hello Vidhi! You are on Voice Home. Speak an expense like, Vegetables 120, or ask Last week cash flow.',
    );
    expect(englishFallbackTts).not.toContain('Swarnkar');
    expect(englishFallbackTts).not.toContain('cashflow');
  });

  it('parses navigation and report narration commands', () => {
    expect(parseVoiceInput('Budget kholo')).toMatchObject({ kind: 'navigate', tab: 'budgets' });
    expect(parseVoiceInput('History dikhao')).toMatchObject({ kind: 'navigate', tab: 'history' });
    expect(parseVoiceInput('Report dikhao aur suna do')).toMatchObject({
      kind: 'navigate',
      tab: 'reports',
      readReport: true,
    });
    expect(parseVoiceInput('Report batao')).toMatchObject({
      kind: 'navigate',
      tab: 'reports',
      readReport: true,
    });
    expect(parseVoiceInput('Food budget batao')).toMatchObject({
      kind: 'query',
      queryType: 'category_budget',
      category: 'Food',
    });
  });

  it('parses conversational queries for weekly spend and category budget', () => {
    expect(parseVoiceInput('Is hafte kitna kharch hua?')).toMatchObject({
      kind: 'query',
      queryType: 'week',
    });
    expect(parseVoiceInput('Food budget kitna bacha hai?')).toMatchObject({
      kind: 'query',
      queryType: 'category_budget',
      category: 'Food',
    });
  });

  it('parses time-period cashflow queries for yesterday, last week, last month, and last N days', () => {
    expect(parseVoiceInput('Last week cashflow dikhao')).toMatchObject({
      kind: 'cashflow_history',
      timeRange: { kind: 'last_week' },
    });
    expect(parseVoiceInput('Pichle mahine ka cashflow batao')).toMatchObject({
      kind: 'cashflow_history',
      timeRange: { kind: 'last_month' },
    });
    expect(parseVoiceInput('Yesterday cashflow kitna tha?')).toMatchObject({
      kind: 'cashflow_history',
      timeRange: { kind: 'yesterday' },
    });
    expect(parseVoiceInput('Last ten days ka cashflow dikhao')).toMatchObject({
      kind: 'cashflow_history',
      timeRange: { kind: 'last_n_days', days: 10 },
    });
    expect(parseVoiceInput('Pichle 15 din ka hisab batao')).toMatchObject({
      kind: 'cashflow_history',
      timeRange: { kind: 'last_n_days', days: 15 },
    });
    // Still parses yesterday expense logging rather than treating it as a query
    expect(parseVoiceInput('Kal sabzi pe 120 diya', { now: FIXED_NOW })).toMatchObject({
      kind: 'expenses',
    });
  });

  it('parses full voice-guided actions across budgets, recurring, history, help, and logout', () => {
    expect(parseVoiceInput('Food budget 5000 karo')).toMatchObject({
      kind: 'set_budget',
      category: 'Food',
      amount: 5000,
    });
    expect(parseVoiceInput('Doodh log karo')).toMatchObject({
      kind: 'log_recurring',
      keyword: 'doodh',
    });
    expect(parseVoiceInput('Sirf Transport dikhao')).toMatchObject({
      kind: 'filter_history_category',
      category: 'Transport',
    });
    expect(parseVoiceInput('Sab dikhao')).toMatchObject({
      kind: 'filter_history_category',
      category: 'All',
    });
    expect(parseVoiceInput('Aakhri kharch delete karo')).toMatchObject({
      kind: 'delete_history_item',
      target: 'last',
    });
    expect(parseVoiceInput('Madad')).toMatchObject({ kind: 'voice_help' });
    expect(parseVoiceInput('Roko')).toMatchObject({ kind: 'stop_speaking' });
    expect(parseVoiceInput('Voice guide band karo')).toMatchObject({
      kind: 'toggle_guide',
      enabled: false,
    });
    expect(parseVoiceInput('Logout karo')).toMatchObject({ kind: 'logout' });
  });

  it('parses login screen voice steps one value at a time (mobile -> pin -> name -> email -> otp)', () => {
    // Step 1: When mobile is not entered yet, only accepts 10-digit mobile number
    expect(
      parseLoginVoiceCommand('Mera number 9876543210 hai', {
        hasMobile: false,
        hasPin: false,
        hasName: false,
        hasEmail: false,
        hasOtpSent: false,
      }),
    ).toEqual({
      kind: 'mobile',
      mobile: '9876543210',
    });
    expect(
      parseLoginVoiceCommand('1234', {
        hasMobile: false,
        hasPin: false,
        hasName: false,
        hasEmail: false,
        hasOtpSent: false,
      }),
    ).toEqual({ kind: 'unclear' });

    // Step 2: When mobile is entered, only accepts 4-digit PIN
    expect(
      parseLoginVoiceCommand('PIN 4321', {
        hasMobile: true,
        hasPin: false,
        hasName: false,
        hasEmail: false,
        hasOtpSent: false,
      }),
    ).toEqual({
      kind: 'pin',
      pin: '4321',
    });
    expect(
      parseLoginVoiceCommand('9876543210', {
        hasMobile: true,
        hasPin: false,
        hasName: false,
        hasEmail: false,
        hasOtpSent: false,
      }),
    ).toEqual({ kind: 'unclear' });

    // Step 3: When mobile + PIN are entered, handles complicated Indian names cleanly
    expect(
      parseLoginVoiceCommand('Namaste ji mera naam Harshvardhan Venkataraman hai', {
        hasMobile: true,
        hasPin: true,
        hasName: false,
        hasEmail: false,
        hasOtpSent: false,
      }),
    ).toEqual({
      kind: 'name',
      name: 'Harshvardhan Venkataraman',
    });
    expect(
      parseLoginVoiceCommand('S. K. Subramaniyam', {
        hasMobile: true,
        hasPin: true,
        hasName: false,
        hasEmail: false,
        hasOtpSent: false,
      }),
    ).toEqual({
      kind: 'name',
      name: 'S. K. Subramaniyam',
    });
    expect(
      parseLoginVoiceCommand('1234', {
        hasMobile: true,
        hasPin: true,
        hasName: false,
        hasEmail: false,
        hasOtpSent: false,
      }),
    ).toEqual({ kind: 'unclear' });

    // Step 4: When name is entered, handles spoken emails, commas, and domain typos
    expect(normalizeSpokenEmail('sureshkumar2007@gmial,com')).toBe('sureshkumar2007@gmail.com');
    expect(normalizeSpokenEmail('suresh underscore kumar at gamil comma com')).toBe('suresh_kumar@gmail.com');
    expect(
      parseLoginVoiceCommand('sureshkumar2007@gmial,com', {
        hasMobile: true,
        hasPin: true,
        hasName: true,
        hasEmail: false,
        hasOtpSent: false,
      }),
    ).toEqual({
      kind: 'email',
      email: 'sureshkumar2007@gmail.com',
    });
    expect(
      parseLoginVoiceCommand('yash at gmail dot com', {
        hasMobile: true,
        hasPin: true,
        hasName: true,
        hasEmail: false,
        hasOtpSent: false,
      }),
    ).toEqual({
      kind: 'email',
      email: 'yash@gmail.com',
    });
    expect(
      parseLoginVoiceCommand('invalid email', {
        hasMobile: true,
        hasPin: true,
        hasName: true,
        hasEmail: false,
        hasOtpSent: false,
      }),
    ).toEqual({ kind: 'unclear' });

    // Step 5: When Email OTP is sent, accepts 6-digit OTP or resend
    expect(
      parseLoginVoiceCommand('OTP 567890', {
        hasMobile: true,
        hasPin: true,
        hasName: true,
        hasEmail: true,
        hasOtpSent: true,
      }),
    ).toEqual({
      kind: 'otp',
      otp: '567890',
    });
    expect(
      parseLoginVoiceCommand('1234', {
        hasMobile: true,
        hasPin: true,
        hasName: true,
        hasEmail: true,
        hasOtpSent: true,
      }),
    ).toEqual({ kind: 'unclear' });
    expect(
      parseLoginVoiceCommand('Resend OTP', {
        hasMobile: true,
        hasPin: true,
        hasName: true,
        hasEmail: true,
        hasOtpSent: true,
      }),
    ).toEqual({ kind: 'resend_otp' });
  });

  it('does not guess when amount is missing or speech is noisy', () => {
    const missingAmt = parseVoiceInput('Sabzi pe diya');
    expect(missingAmt.kind).toBe('unclear_noise');

    const fillerOnly = parseVoiceInput('Arre umm haanji');
    expect(fillerOnly.kind).toBe('unclear_noise');

    const unknown = parseVoiceInput('Aaj mausam bahut accha lag raha hai');
    expect(unknown.kind).toBe('unrecognized');
  });
});

describe('budgetAndQueries', () => {
  const sampleTx: Transaction[] = [
    {
      id: '1',
      item: 'Sabzi',
      amount: 3200,
      category: 'Food',
      date: '2026-11-25',
      createdAt: '2026-11-25T10:00:00Z',
      source: 'voice',
    },
    {
      id: '2',
      item: 'Auto',
      amount: 2100,
      category: 'Transport',
      date: '2026-11-24',
      createdAt: '2026-11-24T10:00:00Z',
      source: 'voice',
    },
  ];

  it('triggers 80% warning and 100%+ exceeded alerts', () => {
    const alerts = evaluateBudgetAlerts(sampleTx, DEFAULT_BUDGETS, ['Food', 'Transport'], FIXED_NOW);
    expect(alerts).toHaveLength(2);
    expect(alerts[0]).toMatchObject({
      category: 'Food',
      level: 'warning',
      percentage: 80,
      spokenMessage: 'Savdhaan! Aapka Food budget 80 pratishat kharch ho chuka hai.',
    });
    expect(alerts[1]).toMatchObject({
      category: 'Transport',
      level: 'exceeded',
      spokenMessage: 'Chetavni! Aapka Transport budget poora ho chuka hai.',
    });
  });

  it('answers weekly and remaining budget queries accurately', () => {
    const weekAns = answerFinancialQuery('week', sampleTx, DEFAULT_BUDGETS, undefined, FIXED_NOW);
    expect(weekAns.headlineValue).toBe('₹5,300');

    const foodAns = answerFinancialQuery('category_budget', sampleTx, DEFAULT_BUDGETS, 'Food', FIXED_NOW);
    expect(foodAns.headlineValue).toBe('₹800');
  });

  it('computes cashflow totals for yesterday, last week, last month, and last N days', () => {
    // FIXED_NOW is Wednesday 2026-11-25
    // Last week (Mon-Sun) = 2026-11-16 to 2026-11-22
    // Last month = 2026-10-01 to 2026-10-31
    const periodTx: Transaction[] = [
      ...sampleTx,
      {
        id: 'lw-1',
        item: 'Rashan',
        amount: 650,
        category: 'Groceries',
        date: '2026-11-18',
        createdAt: '2026-11-18T10:00:00Z',
        source: 'manual',
      },
      {
        id: 'lm-1',
        item: 'House Rent',
        amount: 8000,
        category: 'Bills',
        date: '2026-10-15',
        createdAt: '2026-10-15T10:00:00Z',
        source: 'recurring',
      },
    ];

    const yest = computeTimeRangeCashflow(periodTx, { kind: 'yesterday' }, FIXED_NOW);
    expect(yest.totalAmount).toBe(2100);
    expect(yest.count).toBe(1);
    expect(yest.spokenText).toContain('2100 rupaye');

    const lastWeek = computeTimeRangeCashflow(periodTx, { kind: 'last_week' }, FIXED_NOW);
    expect(lastWeek.totalAmount).toBe(650);
    expect(lastWeek.count).toBe(1);

    const lastMonth = computeTimeRangeCashflow(periodTx, { kind: 'last_month' }, FIXED_NOW);
    expect(lastMonth.totalAmount).toBe(8000);
    expect(lastMonth.count).toBe(1);

    const last10Days = computeTimeRangeCashflow(periodTx, { kind: 'last_n_days', days: 10 }, FIXED_NOW);
    // 2026-11-16 to 2026-11-25 includes 3200 + 2100 + 650 = 5950
    expect(last10Days.totalAmount).toBe(5950);
    expect(last10Days.count).toBe(3);
  });

  it('parses Forgot PIN voice intents and step-by-step reset flow', () => {
    expect(
      parseLoginVoiceCommand('Forgot PIN', {
        hasMobile: true,
        hasPin: false,
        hasName: false,
        hasEmail: false,
        hasOtpSent: false,
      }),
    ).toEqual({ kind: 'forgot_pin' });

    expect(
      parseLoginVoiceCommand('Main apna PIN bhool gaya', {
        hasMobile: false,
        hasPin: false,
        hasName: false,
        hasEmail: false,
        hasOtpSent: false,
      }),
    ).toEqual({ kind: 'forgot_pin' });

    expect(
      parseLoginVoiceCommand('sureshkumar2007@gmial,com', {
        hasMobile: true,
        hasPin: false,
        hasName: false,
        hasEmail: false,
        hasOtpSent: false,
        forgotMode: true,
        hasOtpInput: false,
      }),
    ).toEqual({
      kind: 'email',
      email: 'sureshkumar2007@gmail.com',
    });

    expect(
      parseLoginVoiceCommand('654321', {
        hasMobile: true,
        hasPin: false,
        hasName: false,
        hasEmail: true,
        hasOtpSent: true,
        forgotMode: true,
        hasOtpInput: false,
      }),
    ).toEqual({
      kind: 'otp',
      otp: '654321',
    });

    expect(
      parseLoginVoiceCommand('9988', {
        hasMobile: true,
        hasPin: false,
        hasName: false,
        hasEmail: true,
        hasOtpSent: true,
        forgotMode: true,
        hasOtpInput: true,
      }),
    ).toEqual({
      kind: 'new_pin',
      pin: '9988',
    });

    expect(
      parseLoginVoiceCommand('back to login', {
        hasMobile: true,
        hasPin: false,
        hasName: false,
        hasEmail: false,
        hasOtpSent: false,
        forgotMode: true,
      }),
    ).toEqual({ kind: 'back_to_login' });
  });

  it('verifies registered email and resets PIN in storage cleanly', () => {
    const store = new Map<string, string>();
    const prevStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, String(v));
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
        clear: () => store.clear(),
      },
    });

    try {
      const created = loginWithMobilePin('9876543210', '1234', 'Suresh', 'suresh@gmail.com');
      expect(created.ok).toBe(true);

      const summary = getAccountSummaryByMobile('9876543210');
      expect(summary).toEqual({ exists: true, name: 'Suresh', email: 'suresh@gmail.com' });

      const mismatch = resetAccountPin('9876543210', '5678', 'wrong@gmail.com');
      expect(mismatch.ok).toBe(false);

      const resetOk = resetAccountPin('9876543210', '5678', 'suresh@gmail.com');
      expect(resetOk.ok).toBe(true);

      const oldPinFail = loginWithMobilePin('9876543210', '1234');
      expect(oldPinFail.ok).toBe(false);

      const newPinSuccess = loginWithMobilePin('9876543210', '5678');
      expect(newPinSuccess.ok).toBe(true);

      // Settings: update profile attributes (name, email, mobile number) and change PIN
      expect(parseVoiceInput('Settings kholo')).toMatchObject({ kind: 'navigate', tab: 'settings' });
      expect(parseVoiceInput('Open profile')).toMatchObject({ kind: 'navigate', tab: 'settings' });

      const wrongCurrentPin = changeAccountPin('9876543210', '0000', '9999');
      expect(wrongCurrentPin.ok).toBe(false);

      const changedPin = changeAccountPin('9876543210', '5678', '9999');
      expect(changedPin.ok).toBe(true);

      const updatedProfile = updateUserProfile('9876543210', {
        name: 'Suresh Kumar',
        email: 'sureshkumar@gmail.com',
        mobile: '9988776655',
      });
      expect(updatedProfile.ok).toBe(true);
      if (updatedProfile.ok) {
        expect(updatedProfile.profile.name).toBe('Suresh Kumar');
        expect(updatedProfile.profile.email).toBe('sureshkumar@gmail.com');
        expect(updatedProfile.profile.mobile).toBe('9988776655');
        expect(store.get('arthavoice_data_v1_user_9988776655')).toBeTruthy();
        expect(store.get('arthavoice_data_v1_user_9876543210')).toBeUndefined();
      }
      expect(loginWithMobilePin('9988776655', '9999').ok).toBe(true);
    } finally {
      if (prevStorage) {
        Object.defineProperty(globalThis, 'localStorage', prevStorage);
      } else {
        delete (globalThis as { localStorage?: unknown }).localStorage;
      }
    }
  });

  it('parses mobile comma-formatted currency and Android Hindi Devanagari expense transcripts', () => {
    const shopping = parseVoiceInput('₹2,000 की शॉपिंग', { now: FIXED_NOW });
    expect(shopping.kind).toBe('expenses');
    if (shopping.kind === 'expenses') {
      expect(shopping.items[0].amount).toBe(2000);
      expect(shopping.language).toBe('Hindi');
    }

    const kirana = parseVoiceInput('₹1,500 का किराना खरीदा', { now: FIXED_NOW });
    expect(kirana.kind).toBe('expenses');
    if (kirana.kind === 'expenses') {
      expect(kirana.items[0].amount).toBe(1500);
      expect(kirana.items[0].category).toBe('Groceries');
    }

    const coffee = parseVoiceInput('कॉफी 80 रुपया पी', { now: FIXED_NOW });
    expect(coffee.kind).toBe('expenses');
    if (coffee.kind === 'expenses') {
      expect(coffee.items[0].amount).toBe(80);
      expect(coffee.items[0].item.toLowerCase()).toContain('coffee');
    }

    const petrol = parseVoiceInput('पेट्रोल 500 का भरवाया', { now: FIXED_NOW });
    expect(petrol.kind).toBe('expenses');
    if (petrol.kind === 'expenses') {
      expect(petrol.items[0].amount).toBe(500);
      expect(petrol.items[0].category).toBe('Transport');
    }

    expect(normalizeNumberWords('1,20,000')).toBe('120000');
  });

  it('parses all dashboard commands when Android Hindi STT transcribes them in Devanagari with nuqtas', () => {
    expect(parseVoiceInput('फ़ूड बजट 5000 करो')).toMatchObject({
      kind: 'set_budget',
      category: 'Food',
      amount: 5000,
    });
    expect(parseVoiceInput('लास्ट वीक कैशफ्लो दिखाओ')).toMatchObject({
      kind: 'cashflow_history',
      timeRange: { kind: 'last_week' },
    });
    expect(parseVoiceInput('दस दिन का हिसाब बताओ')).toMatchObject({
      kind: 'cashflow_history',
      timeRange: { kind: 'last_n_days', days: 10 },
    });
    expect(parseVoiceInput('आज कितना खर्च हुआ')).toMatchObject({
      kind: 'query',
      queryType: 'today',
    });
    expect(parseVoiceInput('फ़ूड बजट कितना बचा है')).toMatchObject({
      kind: 'query',
      queryType: 'category_budget',
      category: 'Food',
    });
    expect(parseVoiceInput('सिर्फ़ ट्रांसपोर्ट दिखाओ')).toMatchObject({
      kind: 'filter_history_category',
      category: 'Transport',
    });
    expect(parseVoiceInput('सभी दिखाओ')).toMatchObject({ kind: 'filter_history_category', category: 'All' });
    expect(parseVoiceInput('आख़िरी ख़र्च डिलीट करो')).toMatchObject({
      kind: 'delete_history_item',
      target: 'last',
    });
    expect(parseVoiceInput('दूध लॉग करो')).toMatchObject({ kind: 'log_recurring', keyword: 'doodh' });
    expect(parseVoiceInput('बजट खोलो')).toMatchObject({ kind: 'navigate', tab: 'budgets' });
    expect(parseVoiceInput('हिस्ट्री')).toMatchObject({ kind: 'navigate', tab: 'history' });
    expect(parseVoiceInput('रिपोर्ट सुनाओ')).toMatchObject({
      kind: 'navigate',
      tab: 'reports',
      readReport: true,
    });
    expect(parseVoiceInput('सेटिंग्स खोलो')).toMatchObject({ kind: 'navigate', tab: 'settings' });
    expect(parseVoiceInput('हेल्प')).toMatchObject({ kind: 'voice_help' });
    expect(parseVoiceInput('वॉइस गाइड बंद करो')).toMatchObject({ kind: 'toggle_guide', enabled: false });
    expect(parseVoiceInput('लॉग आउट करो')).toMatchObject({ kind: 'logout' });
    expect(parseVoiceInput('यस', { awaitingConfirmation: true })).toMatchObject({ kind: 'confirm_yes' });
    expect(parseVoiceInput('कन्फ़र्म', { awaitingConfirmation: true })).toMatchObject({ kind: 'confirm_yes' });

    const spokenNum = parseVoiceInput('तीन सौ रुपये की सब्ज़ी', { now: FIXED_NOW });
    expect(spokenNum.kind).toBe('expenses');
    if (spokenNum.kind === 'expenses') {
      expect(spokenNum.items[0].amount).toBe(300);
      expect(spokenNum.items[0].category).toBe('Food');
    }
  });

  it('parses voice commands to switch speech/UI language across English, Hinglish, Devanagari, and native scripts', () => {
    expect(parseVoiceInput('Switch to English')).toMatchObject({ kind: 'change_language', locale: 'en-IN' });
    expect(parseVoiceInput('Change language to Hindi')).toMatchObject({ kind: 'change_language', locale: 'hi-IN' });
    expect(parseVoiceInput('Bhasha Gujarati karo')).toMatchObject({ kind: 'change_language', locale: 'gu-IN' });
    expect(parseVoiceInput('English me baat karo')).toMatchObject({ kind: 'change_language', locale: 'en-IN' });
    expect(parseVoiceInput('भाषा हिंदी करो')).toMatchObject({ kind: 'change_language', locale: 'hi-IN' });
    expect(parseVoiceInput('अंग्रेजी में बोलो')).toMatchObject({ kind: 'change_language', locale: 'en-IN' });
    expect(parseVoiceInput('मराठी में बोलो')).toMatchObject({ kind: 'change_language', locale: 'mr-IN' });
    expect(parseVoiceInput('ગુજરાતી')).toMatchObject({ kind: 'change_language', locale: 'gu-IN' });
    expect(parseVoiceInput('Switch to Tamil')).toMatchObject({ kind: 'change_language', locale: 'ta-IN' });
    expect(parseVoiceInput('Telugu language')).toMatchObject({ kind: 'change_language', locale: 'te-IN' });
    expect(parseVoiceInput('Bengali')).toMatchObject({ kind: 'change_language', locale: 'bn-IN' });
    expect(parseVoiceInput('Kannada me bolo')).toMatchObject({ kind: 'change_language', locale: 'kn-IN' });
    expect(parseVoiceInput('Malayalam')).toMatchObject({ kind: 'change_language', locale: 'ml-IN' });
    expect(parseVoiceInput('Punjabi karo')).toMatchObject({ kind: 'change_language', locale: 'pa-IN' });

    // Expenses mentioning a language word alongside an amount must still log expenses
    const bookExpense = parseVoiceInput('Hindi book 200', { now: FIXED_NOW });
    expect(bookExpense.kind).toBe('expenses');
    if (bookExpense.kind === 'expenses') {
      expect(bookExpense.items[0].amount).toBe(200);
    }
  });

  it('initializes new user budgets to zero and supports custom budget categories manually or by voice', () => {
    const initial = createInitialUserData(true);
    expect(initial.budgets).toEqual({
      Food: 0,
      Transport: 0,
      Medical: 0,
      Bills: 0,
      Groceries: 0,
      Others: 0,
    });

    // Zero budgets should not falsely trigger exceeded alerts or negative remaining budget errors
    expect(evaluateBudgetAlerts(initial.transactions, initial.budgets, undefined, FIXED_NOW)).toHaveLength(0);
    const zeroFoodAns = answerFinancialQuery('category_budget', initial.transactions, initial.budgets, 'Food', FIXED_NOW);
    expect(zeroFoodAns.headlineValue).toBe('₹0');
    expect(zeroFoodAns.title).toContain('Not Set');

    // Voice setting built-in and custom budget categories (with or without initial amount)
    expect(parseVoiceInput('Food budget 0 karo')).toMatchObject({
      kind: 'set_budget',
      category: 'Food',
      amount: 0,
    });
    expect(parseVoiceInput('Shopping budget 3000 karo')).toMatchObject({
      kind: 'set_budget',
      category: 'Shopping',
      amount: 3000,
    });
    expect(parseVoiceInput('शॉपिंग बजट 3000 करो')).toMatchObject({
      kind: 'set_budget',
      category: 'Shopping',
      amount: 3000,
    });
    expect(parseVoiceInput('Add budget category Education')).toMatchObject({
      kind: 'set_budget',
      category: 'Education',
      amount: 0,
      isNewCategory: true,
    });

    // Custom category totals and alerts work alongside built-in categories
    const withCustomBudgets = { ...initial.budgets, Education: 2000 };
    const customTx = [
      {
        id: 'c1',
        item: 'Books',
        amount: 1800,
        category: 'Education',
        date: '2026-11-20',
        createdAt: '2026-11-20T10:00:00Z',
        source: 'manual' as const,
      },
    ];
    const totalAns = answerFinancialQuery('total_budget', customTx, withCustomBudgets, undefined, FIXED_NOW);
    expect(totalAns.detailText).toContain('₹2,000');
    const customAlerts = evaluateBudgetAlerts(customTx, withCustomBudgets, undefined, FIXED_NOW);
    expect(customAlerts.some((a) => a.category === 'Education' && a.level === 'warning')).toBe(true);
  });

  it('parses voice commands to remove budget categories without colliding with history deletion', () => {
    expect(parseVoiceInput('Remove Shopping budget category')).toMatchObject({
      kind: 'remove_budget_category',
      category: 'Shopping',
    });
    expect(parseVoiceInput('Delete Education category')).toMatchObject({
      kind: 'remove_budget_category',
      category: 'Education',
    });
    expect(parseVoiceInput('Others budget hatao')).toMatchObject({
      kind: 'remove_budget_category',
      category: 'Others',
    });
    expect(parseVoiceInput('शॉपिंग बजट कैटेगरी हटाओ')).toMatchObject({
      kind: 'remove_budget_category',
      category: 'Shopping',
    });
    expect(parseVoiceInput('Aakhri kharch delete karo')).toMatchObject({
      kind: 'delete_history_item',
      target: 'last',
    });

    const trimmedBudgets = { ...DEFAULT_BUDGETS };
    delete (trimmedBudgets as Record<string, number>).Others;
    expect(getAllBudgetCategories(trimmedBudgets)).not.toContain('Others');
    expect(getAllBudgetCategories(trimmedBudgets)).toContain('Food');
  });

  it('starts new user accounts with zero expenses and formats day, date, and time cleanly', () => {
    const freshUser = createInitialUserData();
    expect(freshUser.transactions).toEqual([]);
    expect(freshUser.recurring).toEqual([]);
    expect(Object.values(freshUser.budgets).every((v) => v === 0)).toBe(true);

    expect(formatDayName('2026-11-29')).toBe('Sunday');
    expect(formatTime12h(new Date(2026, 10, 29, 23, 6))).toMatch(/11:06\s*pm/i);
    const fullHeader = formatFullDayAndDate('2026-11-29', new Date(2026, 10, 29, 12, 0));
    expect(fullHeader).toContain('Today');
    expect(fullHeader).toContain('Sunday');
    expect(fullHeader).toContain('2026');
  });

  it('recovers common Android Hindi and English STT phonetic mishearings cleanly', () => {
    expect(parseVoiceInput('फुड बजते 5000 करो')).toMatchObject({
      kind: 'set_budget',
      category: 'Food',
      amount: 5000,
    });
    expect(parseVoiceInput('हिस्टरी दिखाओ')).toMatchObject({ kind: 'navigate', tab: 'history' });
    expect(parseVoiceInput('his tree dikhao')).toMatchObject({ kind: 'navigate', tab: 'history' });
    expect(parseVoiceInput('bajat kolo')).toMatchObject({ kind: 'navigate', tab: 'budgets' });
    expect(parseVoiceInput('last week cash follow')).toMatchObject({
      kind: 'cashflow_history',
      timeRange: { kind: 'last_week' },
    });
    expect(parseVoiceInput('स्विच टू इंगलिश')).toMatchObject({
      kind: 'change_language',
      locale: 'en-IN',
    });

    const parsedSubji = parseVoiceInput('subji 120', { now: FIXED_NOW });
    expect(parsedSubji.kind).toBe('expenses');
    if (parsedSubji.kind === 'expenses') {
      expect(parsedSubji.items[0]).toMatchObject({ item: 'Sabzi', amount: 120, category: 'Food' });
    }
  });

  it('divides an overall monthly budget across categories manually and by voice', () => {
    expect(parseVoiceInput('Monthly budget 20000 karo')).toMatchObject({
      kind: 'set_total_budget',
      amount: 20000,
      mode: 'smart',
    });
    expect(parseVoiceInput('मंथली बजट 20000 करो')).toMatchObject({
      kind: 'set_total_budget',
      amount: 20000,
      mode: 'smart',
    });
    expect(parseVoiceInput('Total budget 15000 equal')).toMatchObject({
      kind: 'set_total_budget',
      amount: 15000,
      mode: 'equal',
    });

    const initial = createInitialUserData();
    const smartDivided = allocateMonthlyBudgetAcrossCategories(20000, initial.budgets, 'smart');
    expect(smartDivided.Food).toBe(4400);
    expect(smartDivided.Transport).toBe(2000);
    expect(smartDivided.Medical).toBe(2400);
    expect(smartDivided.Bills).toBe(5200);
    expect(smartDivided.Groceries).toBe(4000);
    expect(smartDivided.Others).toBe(2000);
    const smartSum = Object.values(smartDivided).reduce((s, v) => s + v, 0);
    expect(smartSum).toBe(20000);

    const equalDivided = allocateMonthlyBudgetAcrossCategories(10000, initial.budgets, 'equal');
    const equalSum = Object.values(equalDivided).reduce((s, v) => s + v, 0);
    expect(equalSum).toBe(10000);
  });

  it('recognizes complex Indian names, Devanagari names, and spoken emails during login', () => {
    const nameCtx = {
      hasMobile: true,
      hasPin: true,
      hasName: false,
      hasEmail: false,
      hasOtpSent: false,
    };
    expect(parseLoginVoiceCommand('Mera naam hai Yash Sundesha please', nameCtx)).toEqual({
      kind: 'name',
      name: 'Yash Sundesha',
    });
    expect(parseLoginVoiceCommand('मेरा शुभ नाम सुरेश कुमार हैं', nameCtx)).toEqual({
      kind: 'name',
      name: 'Suresh Kumar',
    });
    expect(parseLoginVoiceCommand('Sri Subramanian Venkataraman sir', nameCtx)).toMatchObject({
      kind: 'name',
    });

    expect(normalizeSpokenEmail('yash double zero seven at gmail dotcom')).toBe('yash007@gmail.com');
    expect(normalizeSpokenEmail('yash sundesha gmail com')).toBe('yashsundesha@gmail.com');
    expect(normalizeSpokenEmail('rk sharma at the rate yahoo dot coin')).toBe('rksharma@yahoo.co.in');
    expect(normalizeSpokenEmail('सुरेश कुमार एट जीमेल डॉट कॉम')).toBe('sureshkumar@gmail.com');
    expect(normalizeSpokenEmail('ananya at jeemail dot com')).toBe('ananya@gmail.com');

    expect(
      parseLoginVoiceCommand('change name', {
        hasMobile: true,
        hasPin: true,
        hasName: true,
        hasEmail: false,
        hasOtpSent: false,
      }),
    ).toEqual({ kind: 'change_name' });
    expect(
      parseLoginVoiceCommand('wrong email', {
        hasMobile: true,
        hasPin: true,
        hasName: true,
        hasEmail: true,
        hasOtpSent: true,
      }),
    ).toEqual({ kind: 'change_email' });
  });

  it('parses voice commands to add and remove recurring expense shortcuts cleanly', () => {
    expect(parseVoiceInput('Add recurring Milk 60')).toMatchObject({
      kind: 'add_recurring',
      label: 'Milk',
      amount: 60,
      category: 'Groceries',
    });
    expect(parseVoiceInput('रिकरिंग दूध 60 ऐड करो')).toMatchObject({
      kind: 'add_recurring',
      label: 'Doodh',
      amount: 60,
      category: 'Groceries',
    });
    expect(parseVoiceInput('Remove Milk recurring')).toMatchObject({
      kind: 'remove_recurring',
      keyword: 'milk',
    });
    expect(parseVoiceInput('रिकरिंग दूध हटाओ')).toMatchObject({
      kind: 'remove_recurring',
      keyword: 'doodh',
    });
    expect(parseVoiceInput('Doodh log karo')).toMatchObject({
      kind: 'log_recurring',
      keyword: 'doodh',
    });
  });
});
