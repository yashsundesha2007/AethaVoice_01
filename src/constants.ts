import type { Category, RecurringExpense } from './types';

export const CATEGORIES: readonly Category[] = [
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

export const CATEGORY_META: Record<Category, CategoryMeta> = {
  Food: {
    id: 'Food',
    label: 'Food',
    hindiLabel: 'Khana / Sabzi',
    color: '#059669',
    bgTint: '#ECFDF5',
    borderTint: '#6EE7B7',
  },
  Transport: {
    id: 'Transport',
    label: 'Transport',
    hindiLabel: 'Safar / Auto',
    color: '#0284C7',
    bgTint: '#F0F9FF',
    borderTint: '#7DD3FC',
  },
  Medical: {
    id: 'Medical',
    label: 'Medical',
    hindiLabel: 'Dawai / Doctor',
    color: '#7C3AED',
    bgTint: '#F5F3FF',
    borderTint: '#C4B5FD',
  },
  Bills: {
    id: 'Bills',
    label: 'Bills',
    hindiLabel: 'Bijli / Kiraya',
    color: '#D97706',
    bgTint: '#FFFBEB',
    borderTint: '#FCD34D',
  },
  Groceries: {
    id: 'Groceries',
    label: 'Groceries',
    hindiLabel: 'Rashan / Doodh',
    color: '#0D9488',
    bgTint: '#F0FDFA',
    borderTint: '#5EEAD4',
  },
  Others: {
    id: 'Others',
    label: 'Others',
    hindiLabel: 'Anya Kharch',
    color: '#475569',
    bgTint: '#F1F5F9',
    borderTint: '#CBD5E1',
  },
};

export const DEFAULT_BUDGETS: Record<Category, number> = {
  Food: 4000,
  Transport: 2000,
  Medical: 2500,
  Bills: 5000,
  Groceries: 4000,
  Others: 2000,
};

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
];
