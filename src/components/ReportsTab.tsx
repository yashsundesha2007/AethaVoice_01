import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { getAllBudgetCategories, getCategoryMeta } from '../constants';
import type { Category, SpeechLocale, Transaction } from '../types';
import type { SpeechSegment } from '../hooks/useVoiceEngine';
import { getMonthCategorySpend, getMonthTotalSpend } from '../utils/budgetAndQueries';
import { formatINR, getLastNDaysLabels } from '../utils/dateUtils';
import { getLocaleMessages } from '../utils/i18n';

interface ReportsTabProps {
  transactions: Transaction[];
  budgets: Record<Category, number>;
  locale?: SpeechLocale;
  isSpeaking: boolean;
  autoReadTrigger: number;
  onSpeakSequence: (
    segments: SpeechSegment[],
    onSegmentActive: (segmentId: string | null) => void,
    onComplete?: () => void,
  ) => void;
  onStopSpeaking: () => void;
}

export function ReportsTab({
  transactions,
  budgets,
  locale = 'hi-IN',
  isSpeaking,
  autoReadTrigger,
  onSpeakSequence,
  onStopSpeaking,
}: ReportsTabProps) {
  const msgs = getLocaleMessages(locale);
  const [activeSegmentId, setActiveSegmentId] = useState<string | null>(null);
  const lastHandledTriggerRef = useRef(0);

  const allCategories = useMemo(() => getAllBudgetCategories(budgets), [budgets]);
  const monthTotal = useMemo(() => getMonthTotalSpend(transactions), [transactions]);
  const totalBudget = useMemo(
    () => allCategories.reduce((s, c) => s + (budgets[c] ?? 0), 0),
    [allCategories, budgets],
  );
  const remainingBudget = totalBudget - monthTotal;

  const categoryBreakdown = useMemo(() => {
    const items = allCategories.map((cat) => {
      const amount = getMonthCategorySpend(transactions, cat);
      return {
        category: cat,
        amount,
        percentage: monthTotal > 0 ? Math.round((amount / monthTotal) * 100) : 0,
        meta: getCategoryMeta(cat),
      };
    }).sort((a, b) => b.amount - a.amount);
    return items;
  }, [allCategories, transactions, monthTotal]);

  const topCategory = useMemo(() => {
    const first = categoryBreakdown[0];
    return first && first.amount > 0 ? first : null;
  }, [categoryBreakdown]);

  const daily7Days = useMemo(() => {
    const days = getLastNDaysLabels(7);
    return days.map((d) => {
      const amount = transactions
        .filter((t) => t.date === d.date)
        .reduce((s, t) => s + t.amount, 0);
      return { ...d, amount };
    });
  }, [transactions]);

  const maxDaily = useMemo(
    () => Math.max(100, ...daily7Days.map((d) => d.amount)),
    [daily7Days],
  );

  // Build SVG Donut geometry
  const donutSlices = useMemo(() => {
    const nonZero = categoryBreakdown.filter((c) => c.amount > 0);
    if (nonZero.length === 0) return [];
    const radius = 82;
    const circumference = 2 * Math.PI * radius;

    return nonZero.reduce<
      Array<
        (typeof nonZero)[number] & {
          radius: number;
          circumference: number;
          strokeLength: number;
          offset: number;
          nextAcc: number;
        }
      >
    >((acc, item) => {
      const prevAcc = acc.length > 0 ? acc[acc.length - 1].nextAcc : 0;
      const fraction = item.amount / monthTotal;
      const strokeLength = fraction * circumference;
      const offset = -(prevAcc * circumference);
      acc.push({
        ...item,
        radius,
        circumference,
        strokeLength,
        offset,
        nextAcc: prevAcc + fraction,
      });
      return acc;
    }, []);
  }, [categoryBreakdown, monthTotal]);

  const handleReadReportAloud = useCallback(() => {
    if (isSpeaking) {
      onStopSpeaking();
      setActiveSegmentId(null);
      return;
    }

    const msgs = getLocaleMessages(locale);
    const segments: SpeechSegment[] = [
      {
        id: 'summary',
        text:
          locale === 'hi-IN'
            ? `Is mahine aapka total budget ${Math.round(totalBudget)} rupaye tha, jismein ${Math.round(monthTotal)} rupaye kharch hue hain aur ${Math.max(0, Math.round(remainingBudget))} rupaye bache hain.`
            : `Total budget is ${Math.round(totalBudget)} ${msgs.currencyWord}. ${msgs.monthPrefix} ${Math.round(monthTotal)} ${msgs.currencyWord}. Remaining ${Math.max(0, Math.round(remainingBudget))} ${msgs.currencyWord}.`,
      },
    ];

    for (const item of categoryBreakdown) {
      if (item.amount > 0) {
        segments.push({
          id: item.category,
          text:
            locale === 'hi-IN'
              ? `${item.category} par ${Math.round(item.amount)} rupaye kharch hue, jo kul kharch ka ${item.percentage} pratishat hai.`
              : `${item.category}: ${Math.round(item.amount)} ${msgs.currencyWord} (${item.percentage}%).`,
        });
      }
    }

    if (topCategory) {
      segments.push({
        id: 'top',
        text:
          locale === 'hi-IN'
            ? `Sabse zyada kharch ${topCategory.category} category mein hua hai.`
            : `${topCategory.category}: ${Math.round(topCategory.amount)} ${msgs.currencyWord}.`,
      });
    }

    onSpeakSequence(segments, setActiveSegmentId, () => setActiveSegmentId(null));
  }, [
    categoryBreakdown,
    isSpeaking,
    locale,
    monthTotal,
    onSpeakSequence,
    onStopSpeaking,
    remainingBudget,
    topCategory,
    totalBudget,
  ]);

  useEffect(() => {
    if (autoReadTrigger > 0 && autoReadTrigger !== lastHandledTriggerRef.current) {
      lastHandledTriggerRef.current = autoReadTrigger;
      handleReadReportAloud();
    }
  }, [autoReadTrigger, handleReadReportAloud]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Report Suna Do Action Header */}
      <div
        className="card"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: '24px', fontWeight: 800 }}>
            {msgs.reportsTitle}
          </h2>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)' }}>
            {msgs.tabGuides.reports.shortHint}
          </p>
        </div>

        <button
          type="button"
          className={`btn ${isSpeaking ? 'btn-danger' : 'btn-primary'}`}
          style={{ minHeight: '58px', fontSize: '20px' }}
          onClick={handleReadReportAloud}
        >
          {isSpeaking ? <VolumeX size={24} aria-hidden="true" /> : <Volume2 size={24} aria-hidden="true" />}
          {isSpeaking ? msgs.stopReportBtn : msgs.readReportBtn}
        </button>
      </div>

      {/* 4 Summary Cards: Total Budget, Total Spent, Remaining Budget, Top Category */}
      <section
        aria-label="Monthly Summary Cards"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '14px',
        }}
      >
        <div
          className="card"
          style={{
            borderColor: activeSegmentId === 'summary' ? 'var(--gold)' : 'var(--border-color)',
            boxShadow: activeSegmentId === 'summary' ? '0 0 0 4px rgba(245, 196, 81, 0.2)' : undefined,
          }}
        >
          <div style={{ fontSize: '17px', fontWeight: 700, color: 'var(--gold)' }}>
            {locale === 'hi-IN' ? 'Total Budget (Kul Budget)' : 'Total Monthly Budget'}
          </div>
          <div className="currency-lg" style={{ marginTop: '6px' }}>
            {formatINR(totalBudget)}
          </div>
        </div>

        <div
          className="card"
          style={{
            borderColor: activeSegmentId === 'summary' ? 'var(--emerald)' : 'var(--border-color)',
            boxShadow: activeSegmentId === 'summary' ? '0 0 0 4px rgba(5, 150, 105, 0.2)' : undefined,
          }}
        >
          <div style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-secondary)' }}>
            {msgs.totalSpentCard}
          </div>
          <div className="currency-lg" style={{ marginTop: '6px' }}>
            {formatINR(monthTotal)}
          </div>
        </div>

        <div
          className="card"
          style={{
            borderColor: remainingBudget < 0 ? 'var(--red)' : 'var(--emerald)',
            background: remainingBudget < 0 ? 'var(--red-light)' : 'var(--emerald-light)',
          }}
        >
          <div
            style={{
              fontSize: '17px',
              fontWeight: 700,
              color: remainingBudget < 0 ? 'var(--red)' : 'var(--emerald-dark)',
            }}
          >
            {msgs.remainingBudgetCard}
          </div>
          <div className="currency-lg" style={{ marginTop: '6px' }}>
            {remainingBudget >= 0 ? formatINR(remainingBudget) : `-${formatINR(Math.abs(remainingBudget))}`}
          </div>
        </div>

        <div
          className="card"
          style={{
            borderColor: activeSegmentId === 'top' ? 'var(--emerald)' : 'var(--border-color)',
            boxShadow: activeSegmentId === 'top' ? '0 0 0 4px rgba(5, 150, 105, 0.2)' : undefined,
          }}
        >
          <div style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-secondary)' }}>
            {msgs.topCategoryCard}
          </div>
          <div className="currency-lg" style={{ marginTop: '6px', fontSize: '26px' }}>
            {topCategory ? `${topCategory.category} (${formatINR(topCategory.amount)})` : 'No Spend Yet'}
          </div>
        </div>
      </section>

      {/* Charts Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
          gap: '18px',
        }}
      >
        {/* Category Breakdown Donut Chart */}
        <section className="card" aria-label="Category Breakdown Donut Chart">
          <h3 style={{ margin: '0 0 16px', fontSize: '21px', fontWeight: 800 }}>
            Category Breakdown (Is Mahine)
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '18px' }}>
            <div style={{ position: 'relative', width: '220px', height: '220px' }}>
              <svg viewBox="0 0 220 220" width="220" height="220" role="img" aria-label="Category spending donut chart">
                <circle
                  cx="110"
                  cy="110"
                  r="82"
                  fill="none"
                  stroke="#1E293B"
                  strokeWidth="30"
                />
                {donutSlices.map((slice) => {
                  const isHighlighted = activeSegmentId === slice.category;
                  return (
                    <circle
                      key={slice.category}
                      cx="110"
                      cy="110"
                      r={slice.radius}
                      fill="none"
                      stroke={slice.meta.color}
                      strokeWidth={isHighlighted ? 38 : 30}
                      strokeDasharray={`${slice.strokeLength} ${slice.circumference}`}
                      strokeDashoffset={slice.offset}
                      transform="rotate(-90 110 110)"
                      style={{
                        transition: 'stroke-width 0.2s ease, opacity 0.2s ease',
                        opacity: activeSegmentId && activeSegmentId !== 'summary' && activeSegmentId !== 'top' && !isHighlighted ? 0.35 : 1,
                        cursor: 'pointer',
                      }}
                      onClick={() => setActiveSegmentId(isHighlighted ? null : slice.category)}
                    />
                  );
                })}
              </svg>
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: 'none',
                }}
              >
                <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                  Total
                </span>
                <span style={{ fontSize: '22px', fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                  {formatINR(monthTotal)}
                </span>
              </div>
            </div>

            {/* Legend List */}
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {categoryBreakdown.map((item) => {
                const isHighlighted = activeSegmentId === item.category;
                return (
                  <div
                    key={item.category}
                    data-highlighted={isHighlighted ? 'true' : 'false'}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '10px 14px',
                      borderRadius: '12px',
                      background: isHighlighted ? item.meta.bgTint : 'var(--bg-page)',
                      border: `2px solid ${isHighlighted ? item.meta.color : 'var(--border-color)'}`,
                      transform: isHighlighted ? 'scale(1.02)' : 'none',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span
                        aria-hidden="true"
                        style={{
                          width: '16px',
                          height: '16px',
                          borderRadius: '4px',
                          background: item.meta.color,
                          display: 'inline-block',
                        }}
                      />
                      <span style={{ fontWeight: 800 }}>{item.category}</span>
                      {isHighlighted && (
                        <span
                          style={{
                            fontSize: '14px',
                            fontWeight: 800,
                            color: item.meta.color,
                          }}
                        >
                          • Speaking
                        </span>
                      )}
                    </div>
                    <div style={{ fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                      {formatINR(item.amount)} ({item.percentage}%)
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 7-Day Daily Spending Bar Chart */}
        <section className="card" aria-label="7-Day Daily Spending Bar Chart">
          <h3 style={{ margin: '0 0 16px', fontSize: '21px', fontWeight: 800 }}>
            7-Day Daily Spending (Pichle 7 Din)
          </h3>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              gap: '10px',
              alignItems: 'end',
              height: '260px',
              padding: '28px 8px 8px',
              background: 'var(--bg-page)',
              borderRadius: '14px',
              border: '2px solid var(--border-color)',
            }}
          >
            {daily7Days.map((day) => {
              const heightPct = day.amount > 0 ? Math.max(10, Math.round((day.amount / maxDaily) * 100)) : 4;
              return (
                <div
                  key={day.date}
                  style={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-end',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <span
                    style={{
                      fontSize: '14px',
                      fontWeight: 800,
                      fontVariantNumeric: 'tabular-nums',
                      color: day.isToday ? 'var(--emerald-dark)' : 'var(--text-primary)',
                    }}
                  >
                    {day.amount > 0 ? `₹${day.amount}` : '₹0'}
                  </span>
                  <div
                    aria-label={`${day.shortLabel} spent ${formatINR(day.amount)}`}
                    style={{
                      width: '100%',
                      maxWidth: '42px',
                      height: `${heightPct}%`,
                      borderRadius: '10px 10px 4px 4px',
                      background: day.isToday ? 'var(--brand-gradient)' : '#0284C7',
                      transition: 'height 0.25s ease',
                    }}
                  />
                  <span
                    style={{
                      fontSize: '15px',
                      fontWeight: day.isToday ? 800 : 700,
                      color: day.isToday ? 'var(--emerald-dark)' : 'var(--text-secondary)',
                    }}
                  >
                    {day.isToday ? 'Aaj' : day.shortLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
