import { CATEGORIES } from '../constants';
import type {
  BudgetAlert,
  CashflowSummary,
  Category,
  HistoryTimeRange,
  QueryAnswer,
  QueryKind,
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
): BudgetAlert[] {
  const targetCategories = onlyCategories ? Array.from(new Set(onlyCategories)) : [...CATEGORIES];
  const alerts: BudgetAlert[] = [];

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
        spokenMessage: `Chetavni! Aapka ${cat} budget poora ho chuka hai.`,
        bannerText: `Chetavni! ${cat} budget poora ho chuka hai (${pct}% — ${formatINR(spent)} / ${formatINR(limit)}).`,
      });
    } else if (pct >= 80) {
      alerts.push({
        category: cat,
        level: 'warning',
        percentage: pct,
        spent,
        limit,
        spokenMessage: `Savdhaan! Aapka ${cat} budget ${pct} pratishat kharch ho chuka hai.`,
        bannerText: `Savdhaan! ${cat} budget ${pct}% kharch ho chuka hai (${formatINR(spent)} / ${formatINR(limit)}).`,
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
): QueryAnswer {
  if (queryType === 'today') {
    const total = getTodayTotalSpend(transactions, now);
    const count = transactions.filter((t) => t.date === getTodayISO(now)).length;
    return {
      title: "Today's Spend (Aaj ka Kharch)",
      headlineValue: formatINR(total),
      detailText: `${count} transaction${count === 1 ? '' : 's'} logged today.`,
      spokenText: `Aaj aapka kul kharch ${Math.round(total)} rupaye hua hai.`,
    };
  }

  if (queryType === 'week') {
    const total = getWeekTotalSpend(transactions, now);
    const count = transactions.filter((t) => isWithinLastNDays(t.date, 7, now)).length;
    return {
      title: 'This Week Spend (Is Hafte ka Kharch)',
      headlineValue: formatINR(total),
      detailText: `Last 7 days across ${count} entries.`,
      spokenText: `Is hafte aapka kul kharch ${Math.round(total)} rupaye hua hai.`,
    };
  }

  if (queryType === 'month') {
    const total = getMonthTotalSpend(transactions, now);
    return {
      title: 'This Month Spend (Is Mahine ka Kharch)',
      headlineValue: formatINR(total),
      detailText: 'Total spent in the current month.',
      spokenText: `Is mahine aapka kul kharch ${Math.round(total)} rupaye hua hai.`,
    };
  }

  if (queryType === 'category_budget' && category) {
    const limit = budgets[category] ?? 0;
    const spent = getMonthCategorySpend(transactions, category, now);
    const remaining = limit - spent;
    if (remaining >= 0) {
      return {
        title: `${category} Budget Remaining`,
        headlineValue: formatINR(remaining),
        detailText: `${formatINR(spent)} spent out of ${formatINR(limit)} monthly limit.`,
        spokenText: `Aapka ${category} budget mein ${Math.round(remaining)} rupaye bache hain. Abhi tak ${Math.round(spent)} rupaye kharch hue hain.`,
        highlightCategory: category,
      };
    }
    const over = Math.abs(remaining);
    return {
      title: `${category} Budget Exceeded`,
      headlineValue: `-${formatINR(over)}`,
      detailText: `${formatINR(spent)} spent against ${formatINR(limit)} limit.`,
      spokenText: `Chetavni! Aapka ${category} budget ${Math.round(over)} rupaye zyada kharch ho chuka hai.`,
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
      spokenText: `Is mahine ${category} par ${Math.round(spent)} rupaye kharch hue hain.`,
      highlightCategory: category,
    };
  }

  // total_budget
  const totalBudget = CATEGORIES.reduce((s, c) => s + (budgets[c] ?? 0), 0);
  const totalSpent = getMonthTotalSpend(transactions, now);
  const remaining = Math.max(0, totalBudget - totalSpent);
  return {
    title: 'Total Monthly Budget Remaining',
    headlineValue: formatINR(remaining),
    detailText: `${formatINR(totalSpent)} spent out of ${formatINR(totalBudget)} total budget.`,
    spokenText: `Kul monthly budget mein ${Math.round(remaining)} rupaye bache hain.`,
  };
}

export function computeTimeRangeCashflow(
  transactions: Transaction[],
  timeRange: HistoryTimeRange,
  now: Date = new Date(),
): CashflowSummary {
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
  if (count === 0) {
    spokenText = `${hindiLabel} koi kharch nahi mila, kul cashflow 0 rupaye hai.`;
  } else {
    const topNote = topCategory ? ` Sabse zyada kharch ${topCategory} par hua.` : '';
    spokenText = `${hindiLabel} aapka kul cashflow ${rounded} rupaye hai, ${count} ${count === 1 ? 'entry' : 'entries'} ke saath.${topNote}`;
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
