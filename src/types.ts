export type BuiltInCategory =
  | 'Food'
  | 'Transport'
  | 'Medical'
  | 'Bills'
  | 'Groceries'
  | 'Others';

export type Category = BuiltInCategory | (string & {});

export type DetectedLanguage =
  | 'Hinglish'
  | 'Hindi'
  | 'English'
  | 'Gujarati'
  | 'Marathi'
  | 'Tamil'
  | 'Telugu'
  | 'Bengali'
  | 'Kannada'
  | 'Malayalam'
  | 'Punjabi'
  | 'Rajasthani';

export type SpeechLocale =
  | 'hi-IN'
  | 'en-IN'
  | 'gu-IN'
  | 'mr-IN'
  | 'ta-IN'
  | 'te-IN'
  | 'bn-IN'
  | 'kn-IN'
  | 'ml-IN'
  | 'pa-IN';

export type TabId = 'home' | 'history' | 'budgets' | 'reports' | 'settings';

export interface Transaction {
  id: string;
  item: string;
  amount: number;
  category: Category;
  date: string; // YYYY-MM-DD local date
  createdAt: string;
  day?: string; // Weekday name e.g. Sunday
  time?: string; // Local formatted time e.g. 11:06 PM
  rawTranscript?: string;
  source: 'voice' | 'recurring' | 'manual';
}

export interface PendingExpense {
  tempId: string;
  item: string;
  amount: number;
  category: Category;
  date: string;
}

export interface RecurringExpense {
  id: string;
  label: string;
  hindiLabel: string;
  amount: number;
  category: Category;
}

export interface UserProfile {
  id: string;
  mobile: string;
  name: string;
  email?: string;
  isGuest: boolean;
  pin?: string;
  createdAt: string;
}

export interface UserData {
  transactions: Transaction[];
  budgets: Record<Category, number>;
  recurring: RecurringExpense[];
}

export type QueryKind =
  | 'week'
  | 'today'
  | 'month'
  | 'category_budget'
  | 'category_spend'
  | 'total_budget';

export type HistoryTimeRange =
  | { kind: 'all' }
  | { kind: 'today' }
  | { kind: 'yesterday' }
  | { kind: 'this_week' }
  | { kind: 'last_week' }
  | { kind: 'this_month' }
  | { kind: 'last_month' }
  | { kind: 'last_n_days'; days: number };

export interface CashflowSummary {
  timeRange: HistoryTimeRange;
  label: string;
  hindiLabel: string;
  startISO: string | null;
  endISO: string | null;
  totalAmount: number;
  count: number;
  topCategory: Category | null;
  spokenText: string;
}

export type ParsedVoiceResult =
  | {
      kind: 'expenses';
      items: PendingExpense[];
      language: DetectedLanguage;
      cleanedText: string;
    }
  | {
      kind: 'confirm_yes';
      language: DetectedLanguage;
    }
  | {
      kind: 'confirm_cancel';
      language: DetectedLanguage;
    }
  | {
      kind: 'confirm_repeat';
      language: DetectedLanguage;
    }
  | {
      kind: 'confirm_correction';
      itemName?: string;
      amount?: number;
      category?: Category;
      language: DetectedLanguage;
    }
  | {
      kind: 'navigate';
      tab: TabId;
      readReport?: boolean;
      language: DetectedLanguage;
    }
  | {
      kind: 'query';
      queryType: QueryKind;
      category?: Category;
      language: DetectedLanguage;
    }
  | {
      kind: 'cashflow_history';
      timeRange: HistoryTimeRange;
      language: DetectedLanguage;
    }
  | {
      kind: 'set_budget';
      category: Category;
      amount: number;
      isNewCategory?: boolean;
      language: DetectedLanguage;
    }
  | {
      kind: 'set_total_budget';
      amount: number;
      mode?: 'smart' | 'equal';
      language: DetectedLanguage;
    }
  | {
      kind: 'remove_budget_category';
      category: Category;
      language: DetectedLanguage;
    }
  | {
      kind: 'log_recurring';
      keyword: string;
      language: DetectedLanguage;
    }
  | {
      kind: 'add_recurring';
      label: string;
      amount: number;
      category: Category;
      language: DetectedLanguage;
    }
  | {
      kind: 'remove_recurring';
      keyword: string;
      language: DetectedLanguage;
    }
  | {
      kind: 'filter_history_category';
      category: Category | 'All';
      language: DetectedLanguage;
    }
  | {
      kind: 'delete_history_item';
      target: 'last' | string;
      language: DetectedLanguage;
    }
  | {
      kind: 'voice_help';
      language: DetectedLanguage;
    }
  | {
      kind: 'stop_speaking';
      language: DetectedLanguage;
    }
  | {
      kind: 'toggle_guide';
      enabled: boolean;
      language: DetectedLanguage;
    }
  | {
      kind: 'logout';
      language: DetectedLanguage;
    }
  | {
      kind: 'change_language';
      locale: SpeechLocale;
      language: DetectedLanguage;
    }
  | {
      kind: 'unclear_noise';
      reason: 'missing_amount' | 'noisy' | 'empty';
      language: DetectedLanguage;
    }
  | {
      kind: 'unrecognized';
      language: DetectedLanguage;
    };

export interface BudgetAlert {
  category: Category;
  level: 'warning' | 'exceeded';
  percentage: number;
  spent: number;
  limit: number;
  spokenMessage: string;
  bannerText: string;
}

export interface QueryAnswer {
  title: string;
  headlineValue: string;
  detailText: string;
  spokenText: string;
  highlightCategory?: Category;
}
