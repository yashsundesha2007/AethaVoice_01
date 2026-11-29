import type { BuiltInCategory, Category, RecurringExpense, SpeechLocale } from './types';

export interface IndianSpeechLanguageOption {
  code: SpeechLocale;
  label: string;
}

export const INDIAN_SPEECH_LANGUAGES: readonly IndianSpeechLanguageOption[] = [
  { code: 'hi-IN', label: 'Hindi / Hinglish (हिन्दी)' },
  { code: 'en-IN', label: 'English (India)' },
  { code: 'gu-IN', label: 'Gujarati (ગુજરાતી)' },
  { code: 'mr-IN', label: 'Marathi (मराठी)' },
  { code: 'ta-IN', label: 'Tamil (தமிழ்)' },
  { code: 'te-IN', label: 'Telugu (తెలుగు)' },
  { code: 'bn-IN', label: 'Bengali (বাংলা)' },
  { code: 'kn-IN', label: 'Kannada (ಕನ್ನಡ)' },
  { code: 'ml-IN', label: 'Malayalam (മലയാളം)' },
  { code: 'pa-IN', label: 'Punjabi (ਪੰਜਾਬੀ)' },
] as const;

export const CATEGORIES: readonly BuiltInCategory[] = [
  'Food',
  'Transport',
  'Medical',
  'Bills',
  'Groceries',
  'Others',
] as const;

export interface CategoryMeta {
  id: Category;
  label: string;
  hindiLabel: string;
  color: string;
  bgTint: string;
  borderTint: string;
}

export const CATEGORY_META: Record<BuiltInCategory, CategoryMeta> = {
  Food: {
    id: 'Food',
    label: 'Food',
    hindiLabel: 'Khana / Sabzi',
    color: '#34D399',
    bgTint: 'rgba(16, 185, 129, 0.14)',
    borderTint: 'rgba(52, 211, 153, 0.45)',
  },
  Transport: {
    id: 'Transport',
    label: 'Transport',
    hindiLabel: 'Safar / Auto',
    color: '#38BDF8',
    bgTint: 'rgba(2, 132, 199, 0.16)',
    borderTint: 'rgba(56, 189, 248, 0.45)',
  },
  Medical: {
    id: 'Medical',
    label: 'Medical',
    hindiLabel: 'Dawai / Doctor',
    color: '#A78BFA',
    bgTint: 'rgba(124, 58, 237, 0.16)',
    borderTint: 'rgba(167, 139, 250, 0.45)',
  },
  Bills: {
    id: 'Bills',
    label: 'Bills',
    hindiLabel: 'Bijli / Kiraya',
    color: '#F5C451',
    bgTint: 'rgba(245, 196, 81, 0.15)',
    borderTint: 'rgba(245, 196, 81, 0.5)',
  },
  Groceries: {
    id: 'Groceries',
    label: 'Groceries',
    hindiLabel: 'Rashan / Doodh',
    color: '#2DD4BF',
    bgTint: 'rgba(20, 184, 166, 0.15)',
    borderTint: 'rgba(45, 212, 191, 0.45)',
  },
  Others: {
    id: 'Others',
    label: 'Others',
    hindiLabel: 'Anya Kharch',
    color: '#94A3B8',
    bgTint: 'rgba(148, 163, 184, 0.14)',
    borderTint: 'rgba(148, 163, 184, 0.4)',
  },
};

export const INITIAL_ZERO_BUDGETS: Record<BuiltInCategory, number> = {
  Food: 0,
  Transport: 0,
  Medical: 0,
  Bills: 0,
  Groceries: 0,
  Others: 0,
};

export const DEFAULT_BUDGETS: Record<BuiltInCategory, number> = {
  Food: 4000,
  Transport: 2000,
  Medical: 2500,
  Bills: 5000,
  Groceries: 4000,
  Others: 2000,
};

export function getCategoryMeta(category: Category): CategoryMeta {
  if (category in CATEGORY_META) {
    return CATEGORY_META[category as BuiltInCategory];
  }
  return {
    id: category,
    label: category,
    hindiLabel: 'Custom Budget',
    color: '#F5C451',
    bgTint: 'rgba(245, 196, 81, 0.14)',
    borderTint: 'rgba(245, 196, 81, 0.45)',
  };
}

export function getAllBudgetCategories(budgets: Record<string, number>): Category[] {
  const ordered: Category[] = [];
  const seen = new Set<string>();
  for (const cat of CATEGORIES) {
    if (Object.prototype.hasOwnProperty.call(budgets, cat)) {
      ordered.push(cat);
      seen.add(cat);
    }
  }
  for (const key of Object.keys(budgets)) {
    const trimmed = key.trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      ordered.push(trimmed);
    }
  }
  return ordered;
}

export function getAllExpenseCategories(budgets: Record<string, number>): Category[] {
  const seen = new Set<string>(CATEGORIES);
  const custom: Category[] = [];
  for (const key of Object.keys(budgets)) {
    const trimmed = key.trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      custom.push(trimmed);
    }
  }
  return [...CATEGORIES, ...custom];
}

export const DEFAULT_RECURRING: RecurringExpense[] = [
  {
    id: 'rec-milk',
    label: 'Daily Milk',
    hindiLabel: 'Doodh',
    amount: 60,
    category: 'Groceries',
  },
  {
    id: 'rec-rent',
    label: 'House Rent',
    hindiLabel: 'Makaan Kiraya',
    amount: 8000,
    category: 'Bills',
  },
  {
    id: 'rec-electricity',
    label: 'Electricity Bill',
    hindiLabel: 'Bijli Bill',
    amount: 1200,
    category: 'Bills',
  },
  {
    id: 'rec-recharge',
    label: 'Mobile Recharge',
    hindiLabel: 'Phone Recharge',
    amount: 299,
    category: 'Bills',
  },
];

export const SAMPLE_VOICE_PHRASES: readonly { label: string; phrase: string }[] = [
  {
    label: 'Sabzi 120 + Auto 60',
    phrase: 'Arre aaj sabzi pe 120 aur auto ka 60 diya',
  },
  {
    label: 'Shaak 80 + Riksha 40',
    phrase: 'Aaje shaak ke ek sau bees aur riksha na chalis rupaye',
  },
  {
    label: 'Dawai Dhai Sau',
    phrase: 'Dawai ka dhai sau rupaye kharch hua',
  },
  {
    label: 'Weekly Spend Query',
    phrase: 'Is hafte kitna kharch hua?',
  },
  {
    label: 'Last Week Cashflow',
    phrase: 'Last week cashflow dikhao',
  },
  {
    label: 'Last 10 Days Cashflow',
    phrase: 'Last 10 days ka cashflow batao',
  },
  {
    label: 'Last Month Cashflow',
    phrase: 'Pichle mahine ka cashflow dikhao',
  },
  {
    label: 'Food Budget Query',
    phrase: 'Food budget kitna bacha hai?',
  },
  {
    label: 'Open & Read Report',
    phrase: 'Report dikhao aur suna do',
  },
  {
    label: 'Switch Language',
    phrase: 'Switch to English',
  },
];
