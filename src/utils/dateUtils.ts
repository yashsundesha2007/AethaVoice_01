import type { HistoryTimeRange } from '../types';

export function toLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayISO(now: Date = new Date()): string {
  return toLocalDateString(now);
}

export function getDateOffsetISO(daysOffset: number, now: Date = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysOffset);
  return toLocalDateString(d);
}

export function isWithinLastNDays(dateISO: string, days: number, now: Date = new Date()): boolean {
  const startISO = getDateOffsetISO(-(days - 1), now);
  const todayISO = getTodayISO(now);
  return dateISO >= startISO && dateISO <= todayISO;
}

export function isWithinCurrentMonth(dateISO: string, now: Date = new Date()): boolean {
  const prefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return dateISO.startsWith(prefix);
}

export function getLastNDaysLabels(
  days: number,
  now: Date = new Date(),
): { date: string; shortLabel: string; isToday: boolean }[] {
  const result: { date: string; shortLabel: string; isToday: boolean }[] = [];
  const todayISO = getTodayISO(now);
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const iso = toLocalDateString(d);
    const shortLabel = d.toLocaleDateString('en-IN', { weekday: 'short' });
    result.push({ date: iso, shortLabel, isToday: iso === todayISO });
  }
  return result;
}

export function formatDisplayDate(dateISO: string, now: Date = new Date()): string {
  const today = getTodayISO(now);
  const yesterday = getDateOffsetISO(-1, now);
  if (dateISO === today) return 'Today (Aaj)';
  if (dateISO === yesterday) return 'Yesterday (Kal)';
  const [y, m, d] = dateISO.split('-').map(Number);
  if (!y || !m || !d) return dateISO;
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDayName(dateISO: string): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  if (!y || !m || !d) return '';
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { weekday: 'long' });
}

export function formatTime12h(dateOrIso: string | Date = new Date()): string {
  const dt = dateOrIso instanceof Date ? dateOrIso : new Date(dateOrIso);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatFullDayAndDate(dateISO: string, now: Date = new Date()): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  if (!y || !m || !d) return dateISO;
  const full = new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const today = getTodayISO(now);
  const yesterday = getDateOffsetISO(-1, now);
  if (dateISO === today) return `Today (Aaj) • ${full}`;
  if (dateISO === yesterday) return `Yesterday (Kal) • ${full}`;
  return full;
}

export function formatINR(amount: number): string {
  const rounded = Math.round(amount);
  return `₹${rounded.toLocaleString('en-IN')}`;
}

export interface DateRangeDescriptor {
  startISO: string;
  endISO: string;
  label: string;
  hindiLabel: string;
}

export function getDateRangeForFilter(
  filter: HistoryTimeRange,
  now: Date = new Date(),
): DateRangeDescriptor | null {
  const todayISO = getTodayISO(now);

  if (filter.kind === 'all') {
    return null;
  }

  if (filter.kind === 'today') {
    return {
      startISO: todayISO,
      endISO: todayISO,
      label: 'Today',
      hindiLabel: 'Aaj',
    };
  }

  if (filter.kind === 'yesterday') {
    const yest = getDateOffsetISO(-1, now);
    return {
      startISO: yest,
      endISO: yest,
      label: 'Yesterday',
      hindiLabel: 'Kal',
    };
  }

  if (filter.kind === 'this_week') {
    return {
      startISO: getDateOffsetISO(-6, now),
      endISO: todayISO,
      label: 'This Week (Last 7 Days)',
      hindiLabel: 'Is Hafte',
    };
  }

  if (filter.kind === 'last_week') {
    // Previous calendar week (Monday to Sunday)
    const dayOfWeek = now.getDay(); // 0 = Sun, 1 = Mon, ... 6 = Sat
    const daysSinceMonday = (dayOfWeek + 6) % 7;
    const thisMondayOffset = -daysSinceMonday;
    const lastMonday = getDateOffsetISO(thisMondayOffset - 7, now);
    const lastSunday = getDateOffsetISO(thisMondayOffset - 1, now);
    return {
      startISO: lastMonday,
      endISO: lastSunday,
      label: 'Last Week',
      hindiLabel: 'Pichle Hafte',
    };
  }

  if (filter.kind === 'this_month') {
    const start = toLocalDateString(new Date(now.getFullYear(), now.getMonth(), 1));
    return {
      startISO: start,
      endISO: todayISO,
      label: 'This Month',
      hindiLabel: 'Is Mahine',
    };
  }

  if (filter.kind === 'last_month') {
    const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
    return {
      startISO: toLocalDateString(prevMonthStart),
      endISO: toLocalDateString(prevMonthEnd),
      label: 'Last Month',
      hindiLabel: 'Pichle Mahine',
    };
  }

  // last_n_days (inclusive of today)
  const safeDays = Math.max(1, Math.round(filter.days));
  return {
    startISO: getDateOffsetISO(-(safeDays - 1), now),
    endISO: todayISO,
    label: `Last ${safeDays} Day${safeDays === 1 ? '' : 's'}`,
    hindiLabel: `Pichle ${safeDays} Din`,
  };
}

export function isDateInHistoryRange(
  dateISO: string,
  filter: HistoryTimeRange,
  now: Date = new Date(),
): boolean {
  const range = getDateRangeForFilter(filter, now);
  if (!range) return true;
  return dateISO >= range.startISO && dateISO <= range.endISO;
}
