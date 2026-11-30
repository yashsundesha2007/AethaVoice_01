import { CATEGORIES, getAllBudgetCategories } from '../constants';
import type {
  BudgetAlert,
  CashflowSummary,
  Category,
  HistoryTimeRange,
  QueryAnswer,
  QueryKind,
  SpeechLocale,
  Transaction,
} from '../types';
import {
  formatINR,
  getDateRangeForFilter,
  getTodayISO,
  isDateInHistoryRange,
  isWithinCurrentMonth,
  isWithinLastNDays,
} from './dateUtils';
import { getLocaleMessages } from './i18n';

const SMART_BUDGET_WEIGHTS: Record<string, number> = {
  Food: 22,
  Transport: 10,
  Medical: 12,
  Bills: 26,
  Groceries: 20,
  Others: 10,
};

/**
 * Divides an overall monthly budget across active budget categories (Food, Transport,
 * Medical, Bills, Groceries, Others, and any custom categories) so allocations sum to total.
 */
export function allocateMonthlyBudgetAcrossCategories(
  totalMonthlyBudget: number,
  currentBudgets: Record<Category, number>,
  mode: 'smart' | 'equal' = 'smart',
): Record<Category, number> {
  const active = getAllBudgetCategories(currentBudgets);
  const categories: Category[] = active.length > 0 ? active : [...CATEGORIES];
  const total = Math.max(0, Math.round(totalMonthlyBudget));
  const result = {} as Record<Category, number>;

  if (total === 0) {
    for (const cat of categories) {
      result[cat] = 0;
    }
    return result;
  }

  const weights = categories.map((cat) =>
    mode === 'equal' ? 1 : (SMART_BUDGET_WEIGHTS[cat] ?? 10),
  );
  const weightSum = weights.reduce((acc, w) => acc + w, 0);

  let assigned = 0;
  for (let i = 0; i < categories.length; i++) {
    const share = Math.floor((total * weights[i]) / weightSum);
    result[categories[i]] = share;
    assigned += share;
  }

  let remainder = total - assigned;
  let idx = 0;
  while (remainder > 0 && categories.length > 0) {
    result[categories[idx % categories.length]] += 1;
    remainder -= 1;
    idx += 1;
  }

  return result;
}

export function getMonthCategorySpend(
  transactions: Transaction[],
  category: Category,
  now: Date = new Date(),
): number {
  return transactions
    .filter((t) => t.category === category && isWithinCurrentMonth(t.date, now))
    .reduce((sum, t) => sum + t.amount, 0);
}

export function getMonthTotalSpend(transactions: Transaction[], now: Date = new Date()): number {
  return transactions
    .filter((t) => isWithinCurrentMonth(t.date, now))
    .reduce((sum, t) => sum + t.amount, 0);
}

export function getTodayTotalSpend(transactions: Transaction[], now: Date = new Date()): number {
  const today = getTodayISO(now);
  return transactions.filter((t) => t.date === today).reduce((sum, t) => sum + t.amount, 0);
}

export function getWeekTotalSpend(transactions: Transaction[], now: Date = new Date()): number {
  return transactions
    .filter((t) => isWithinLastNDays(t.date, 7, now))
    .reduce((sum, t) => sum + t.amount, 0);
}

export function evaluateBudgetAlerts(
  transactions: Transaction[],
  budgets: Record<Category, number>,
  onlyCategories?: Category[],
  now: Date = new Date(),
  locale: SpeechLocale = 'hi-IN',
): BudgetAlert[] {
  const targetCategories = onlyCategories
    ? Array.from(new Set(onlyCategories))
    : getAllBudgetCategories(budgets);
  const alerts: BudgetAlert[] = [];
  const msgs = getLocaleMessages(locale);

  for (const cat of targetCategories) {
    const limit = budgets[cat] ?? 0;
    if (limit <= 0) continue;
    const spent = getMonthCategorySpend(transactions, cat, now);
    const pct = Math.round((spent / limit) * 100);

    if (pct >= 100) {
      alerts.push({
        category: cat,
        level: 'exceeded',
        percentage: pct,
        spent,
        limit,
        spokenMessage: msgs.budgetAlertExceeded(cat),
        bannerText: `${msgs.budgetAlertExceeded(cat)} (${pct}% — ${formatINR(spent)} / ${formatINR(limit)})`,
      });
    } else if (pct >= 80) {
      alerts.push({
        category: cat,
        level: 'warning',
        percentage: pct,
        spent,
        limit,
        spokenMessage: msgs.budgetAlertWarning(cat, pct),
        bannerText: `${msgs.budgetAlertWarning(cat, pct)} (${pct}% — ${formatINR(spent)} / ${formatINR(limit)})`,
      });
    }
  }

  return alerts;
}

export function answerFinancialQuery(
  queryType: QueryKind,
  transactions: Transaction[],
  budgets: Record<Category, number>,
  category?: Category,
  now: Date = new Date(),
  locale: SpeechLocale = 'hi-IN',
): QueryAnswer {
  const msgs = getLocaleMessages(locale);
  if (queryType === 'today') {
    const total = getTodayTotalSpend(transactions, now);
    const count = transactions.filter((t) => t.date === getTodayISO(now)).length;
    return {
      title: msgs.todaySpendLabel,
      headlineValue: formatINR(total),
      detailText: `${count} transaction${count === 1 ? '' : 's'} logged today.`,
      spokenText:
        locale === 'hi-IN'
          ? `Aaj aapka kul kharch ${Math.round(total)} rupaye hua hai.`
          : `${msgs.todayPrefix} ${Math.round(total)} ${msgs.currencyWord}.`,
    };
  }

  if (queryType === 'week') {
    const total = getWeekTotalSpend(transactions, now);
    const count = transactions.filter((t) => isWithinLastNDays(t.date, 7, now)).length;
    return {
      title: 'This Week Spend',
      headlineValue: formatINR(total),
      detailText: `Last 7 days across ${count} entries.`,
      spokenText:
        locale === 'hi-IN'
          ? `Is hafte aapka kul kharch ${Math.round(total)} rupaye hua hai.`
          : `${msgs.weekPrefix} ${Math.round(total)} ${msgs.currencyWord}.`,
    };
  }

  if (queryType === 'month') {
    const total = getMonthTotalSpend(transactions, now);
    return {
      title: msgs.monthSpendLabel,
      headlineValue: formatINR(total),
      detailText: 'Total spent in the current month.',
      spokenText:
        locale === 'hi-IN'
          ? `Is mahine aapka kul kharch ${Math.round(total)} rupaye hua hai.`
          : `${msgs.monthPrefix} ${Math.round(total)} ${msgs.currencyWord}.`,
    };
  }

  if (queryType === 'category_budget' && category) {
    const limit = budgets[category] ?? 0;
    const spent = getMonthCategorySpend(transactions, category, now);
    if (limit <= 0) {
      return {
        title: `${category} Budget Not Set`,
        headlineValue: formatINR(0),
        detailText: `No monthly limit set yet (${formatINR(spent)} spent this month).`,
        spokenText:
          locale === 'hi-IN'
            ? `Aapka ${category} budget abhi 0 rupaye par set hai. Set karne ke liye bolein, ${category} budget 3000 karo.`
            : `${category} budget is currently 0 ${msgs.currencyWord}. Say ${category} budget 3000 to set it.`,
        highlightCategory: category,
      };
    }
    const remaining = limit - spent;
    if (remaining >= 0) {
      return {
        title: `${category} Budget Remaining`,
        headlineValue: formatINR(remaining),
        detailText: `${formatINR(spent)} spent out of ${formatINR(limit)} monthly limit.`,
        spokenText:
          locale === 'hi-IN'
            ? `Aapka ${category} budget mein ${Math.round(remaining)} rupaye bache hain. Abhi tak ${Math.round(spent)} rupaye kharch hue hain.`
            : `${category}: ${Math.round(remaining)} ${msgs.currencyWord} remaining (${Math.round(spent)} ${msgs.currencyWord} spent).`,
        highlightCategory: category,
      };
    }
    const over = Math.abs(remaining);
    return {
      title: `${category} Budget Exceeded`,
      headlineValue: `-${formatINR(over)}`,
      detailText: `${formatINR(spent)} spent against ${formatINR(limit)} limit.`,
      spokenText:
        locale === 'hi-IN'
          ? `Chetavni! Aapka ${category} budget ${Math.round(over)} rupaye zyada kharch ho chuka hai.`
          : `${msgs.budgetAlertExceeded(category)} (${Math.round(over)} ${msgs.currencyWord})`,
      highlightCategory: category,
    };
  }

  if (queryType === 'category_spend' && category) {
    const spent = getMonthCategorySpend(transactions, category, now);
    const limit = budgets[category] ?? 0;
    return {
      title: `${category} Spend This Month`,
      headlineValue: formatINR(spent),
      detailText: `Monthly budget limit: ${formatINR(limit)}.`,
      spokenText:
        locale === 'hi-IN'
          ? `Is mahine ${category} par ${Math.round(spent)} rupaye kharch hue hain.`
          : `${category}: ${Math.round(spent)} ${msgs.currencyWord}.`,
      highlightCategory: category,
    };
  }

  // total_budget
  const allCategories = getAllBudgetCategories(budgets);
  const totalBudget = allCategories.reduce((s, c) => s + (budgets[c] ?? 0), 0);
  const totalSpent = getMonthTotalSpend(transactions, now);
  const remaining = Math.max(0, totalBudget - totalSpent);
  return {
    title: 'Total Monthly Budget Remaining',
    headlineValue: formatINR(remaining),
    detailText: `${formatINR(totalSpent)} spent out of ${formatINR(totalBudget)} total budget.`,
    spokenText:
      locale === 'hi-IN'
        ? `Kul monthly budget mein ${Math.round(remaining)} rupaye bache hain.`
        : `${Math.round(remaining)} ${msgs.currencyWord} remaining.`,
  };
}

export function computeTimeRangeCashflow(
  transactions: Transaction[],
  timeRange: HistoryTimeRange,
  now: Date = new Date(),
  locale: SpeechLocale = 'hi-IN',
): CashflowSummary {
  const msgs = getLocaleMessages(locale);
  const descriptor = getDateRangeForFilter(timeRange, now);
  const matching = transactions.filter((t) => isDateInHistoryRange(t.date, timeRange, now));
  const totalAmount = matching.reduce((sum, t) => sum + t.amount, 0);
  const count = matching.length;

  const byCategory = new Map<Category, number>();
  for (const t of matching) {
    byCategory.set(t.category, (byCategory.get(t.category) ?? 0) + t.amount);
  }
  let topCategory: Category | null = null;
  let topAmt = 0;
  for (const [cat, amt] of byCategory.entries()) {
    if (amt > topAmt) {
      topAmt = amt;
      topCategory = cat;
    }
  }

  const label = descriptor?.label ?? 'All Time';
  const hindiLabel = descriptor?.hindiLabel ?? 'Abhi tak';
  const rounded = Math.round(totalAmount);

  let spokenText: string;
  if (locale === 'hi-IN') {
    if (count === 0) {
      spokenText = `${hindiLabel} koi kharch nahi mila, kul cashflow 0 rupaye hai.`;
    } else {
      const topNote = topCategory ? ` Sabse zyada kharch ${topCategory} par hua.` : '';
      spokenText = `${hindiLabel} aapka kul cashflow ${rounded} rupaye hai, ${count} ${count === 1 ? 'entry' : 'entries'} ke saath.${topNote}`;
    }
  } else {
    spokenText = `${label}: ${msgs.totalSpendPrefix} ${rounded} ${msgs.currencyWord} (${count}).`;
  }

  return {
    timeRange,
    label,
    hindiLabel,
    startISO: descriptor?.startISO ?? null,
    endISO: descriptor?.endISO ?? null,
    totalAmount,
    count,
    topCategory,
    spokenText,
  };
}
