import { useMemo, useState } from 'react';
import { Calendar, Check, Edit3, PlusCircle, RotateCcw, Search, Send, Trash2, Volume2, X } from 'lucide-react';
import { CATEGORIES, getCategoryMeta } from '../constants';
import type { CashflowSummary, Category, HistoryTimeRange, SpeechLocale, Transaction } from '../types';
import {
  formatDayName,
  formatFullDayAndDate,
  formatINR,
  formatTime12h,
  getTodayISO,
  isDateInHistoryRange,
} from '../utils/dateUtils';
import { getLocaleMessages } from '../utils/i18n';

interface HistoryTabProps {
  transactions: Transaction[];
  budgetCategories?: readonly Category[];
  timeRange: HistoryTimeRange;
  selectedCategory: Category | 'All';
  cashflowSummary: CashflowSummary | null;
  locale?: SpeechLocale;
  onChangeTimeRange: (range: HistoryTimeRange) => void;
  onChangeCategory: (category: Category | 'All') => void;
  onSpeakText: (text: string) => void;
  onAskCashflowQuery: (text: string) => void;
  onUpdateTransaction: (id: string, patch: Partial<Transaction>) => void;
  onDeleteTransaction: (id: string) => void;
  onAddManualTransaction: (tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
  onResetSampleData: () => void;
}

export function HistoryTab({
  transactions,
  budgetCategories = CATEGORIES,
  timeRange,
  selectedCategory,
  cashflowSummary,
  locale = 'hi-IN',
  onChangeTimeRange,
  onChangeCategory,
  onSpeakText,
  onAskCashflowQuery,
  onUpdateTransaction,
  onDeleteTransaction,
  onAddManualTransaction,
  onResetSampleData,
}: HistoryTabProps) {
  const msgs = getLocaleMessages(locale);
  const [search, setSearch] = useState('');
  const [customDaysInput, setCustomDaysInput] = useState(
    timeRange.kind === 'last_n_days' ? String(timeRange.days) : '10',
  );
  const [cashflowAskInput, setCashflowAskInput] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    item: string;
    amount: number;
    category: Category;
    date: string;
  } | null>(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newItem, setNewItem] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newCategory, setNewCategory] = useState<Category>('Food');
  const [newDate, setNewDate] = useState(getTodayISO());

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...transactions]
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
      .filter((t) => {
        if (!isDateInHistoryRange(t.date, timeRange)) return false;
        if (selectedCategory !== 'All' && t.category !== selectedCategory) return false;
        if (q && !t.item.toLowerCase().includes(q) && !t.category.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      });
  }, [transactions, search, selectedCategory, timeRange]);

  const groupedByDate = useMemo(() => {
    const groups = new Map<string, Transaction[]>();
    for (const tx of filtered) {
      const list = groups.get(tx.date) ?? [];
      list.push(tx);
      groups.set(tx.date, list);
    }
    return Array.from(groups.entries());
  }, [filtered]);

  const filteredTotal = useMemo(() => filtered.reduce((s, t) => s + t.amount, 0), [filtered]);

  const startEdit = (tx: Transaction) => {
    setEditingId(tx.id);
    setEditDraft({
      item: tx.item,
      amount: tx.amount,
      category: tx.category,
      date: tx.date,
    });
  };

  const saveEdit = () => {
    if (!editingId || !editDraft) return;
    onUpdateTransaction(editingId, {
      item: editDraft.item.trim() || 'Expense',
      amount: Math.max(1, Math.round(editDraft.amount)),
      category: editDraft.category,
      date: editDraft.date,
      day: formatDayName(editDraft.date),
    });
    setEditingId(null);
    setEditDraft(null);
  };

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(newAmount);
    if (!newItem.trim() || Number.isNaN(amt) || amt <= 0) return;
    onAddManualTransaction({
      item: newItem.trim(),
      amount: Math.round(amt),
      category: newCategory,
      date: newDate || getTodayISO(),
      source: 'manual',
    });
    setNewItem('');
    setNewAmount('');
    setShowAddForm(false);
  };

  const handleCustomDaysApply = (e: React.FormEvent) => {
    e.preventDefault();
    const days = Number(customDaysInput);
    if (Number.isNaN(days) || days < 1) return;
    onChangeTimeRange({ kind: 'last_n_days', days: Math.round(days) });
  };

  const handleCashflowAsk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cashflowAskInput.trim()) return;
    onAskCashflowQuery(cashflowAskInput.trim());
    setCashflowAskInput('');
  };

  const timePresets: { label: string; range: HistoryTimeRange }[] = [
    { label: 'All Time', range: { kind: 'all' } },
    { label: 'Today', range: { kind: 'today' } },
    { label: 'Yesterday', range: { kind: 'yesterday' } },
    { label: 'Last 7 Days', range: { kind: 'this_week' } },
    { label: 'Last Week', range: { kind: 'last_week' } },
    { label: 'Last Month', range: { kind: 'last_month' } },
  ];

  const isRangeActive = (preset: HistoryTimeRange) => preset.kind === timeRange.kind;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Assistant Cashflow Reply Banner */}
      {cashflowSummary && timeRange.kind !== 'all' && (
        <section
          className="card"
          role="region"
          aria-live="polite"
          aria-label="Time Period Cashflow Summary"
          style={{
            borderColor: 'var(--emerald)',
            borderWidth: '3px',
            background: 'var(--emerald-light)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '17px', fontWeight: 800, color: 'var(--emerald-dark)' }}>
                <Calendar size={20} aria-hidden="true" />
                <span>
                  {locale === 'hi-IN'
                    ? `Cashflow: ${cashflowSummary.label} (${cashflowSummary.hindiLabel})`
                    : `Cash Flow: ${cashflowSummary.label}`}
                </span>
              </div>
              <div className="currency-lg" style={{ marginTop: '6px' }}>
                {formatINR(cashflowSummary.totalAmount)}
              </div>
              <div style={{ fontSize: '18px', fontWeight: 700, marginTop: '4px' }}>
                {cashflowSummary.spokenText}
              </div>
              {cashflowSummary.startISO && cashflowSummary.endISO && (
                <div style={{ fontSize: '15px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                  {cashflowSummary.startISO} to {cashflowSummary.endISO} • {cashflowSummary.count}{' '}
                  {cashflowSummary.count === 1 ? 'entry' : 'entries'}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary"
                style={{ minHeight: '48px' }}
                onClick={() => onSpeakText(cashflowSummary.spokenText)}
              >
                <Volume2 size={20} aria-hidden="true" />
                {msgs.listenBtn}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ minHeight: '48px' }}
                onClick={() => onChangeTimeRange({ kind: 'all' })}
              >
                {msgs.showAllBtn}
              </button>
            </div>
          </div>
        </section>
      )}

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '24px', fontWeight: 800 }}>
              {msgs.historyTitle}
            </h2>
            <div style={{ fontSize: '17px', color: 'var(--text-secondary)', fontWeight: 600 }}>
              Showing {filtered.length} entries • Total: <strong>{formatINR(filteredTotal)}</strong>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowAddForm((s) => !s)}
          >
            <PlusCircle size={20} aria-hidden="true" />
            {showAddForm ? 'Close Form' : 'Add Entry'}
          </button>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleManualAdd}
            style={{
              background: 'var(--bg-subtle)',
              padding: '16px',
              borderRadius: '14px',
              border: '2px solid var(--border-color)',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '12px',
              alignItems: 'end',
            }}
          >
            <div>
              <label htmlFor="manual-item" style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>
                Item Name
              </label>
              <input
                id="manual-item"
                type="text"
                required
                placeholder="e.g. Sabzi"
                className="input-lg"
                value={newItem}
                onChange={(e) => setNewItem(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="manual-amount" style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>
                Amount (₹)
              </label>
              <input
                id="manual-amount"
                type="number"
                inputMode="numeric"
                required
                min={1}
                placeholder="120"
                className="input-lg"
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="manual-category" style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>
                Category
              </label>
              <select
                id="manual-category"
                className="input-lg"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as Category)}
              >
                {budgetCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="manual-date" style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>
                Date
              </label>
              <input
                id="manual-date"
                type="date"
                className="input-lg"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ minHeight: '54px' }}>
              Save Entry
            </button>
          </form>
        )}

        {/* Search Input */}
        <div style={{ position: 'relative' }}>
          <Search
            size={22}
            color="var(--text-secondary)"
            aria-hidden="true"
            style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)' }}
          />
          <input
            type="search"
            className="input-lg"
            style={{ paddingLeft: '48px' }}
            placeholder="Search item or category (e.g. Sabzi, Auto, Medical)..."
            aria-label="Search transactions"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Time Period Cashflow Filter Pills + Custom Last N Days */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '12px', background: 'var(--bg-subtle)', borderRadius: '14px' }}>
          <div style={{ fontWeight: 800, fontSize: '17px' }}>
            {locale === 'hi-IN'
              ? 'Time Period Cashflow Filter (Samay ke Hisab se Dekhein):'
              : 'Time Period Cash Flow Filter:'}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }} role="group" aria-label="Filter by time period">
            {timePresets.map((preset) => {
              const active = isRangeActive(preset.range);
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onChangeTimeRange(preset.range)}
                  className={`btn ${active ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ minHeight: '46px', padding: '8px 14px', fontSize: '16px' }}
                  aria-pressed={active}
                >
                  {preset.label}
                </button>
              );
            })}
            {timeRange.kind === 'last_n_days' && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  padding: '8px 14px',
                  borderRadius: '14px',
                  background: 'var(--emerald)',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: '16px',
                }}
              >
                Last {timeRange.days} Days Active
              </span>
            )}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
            <form onSubmit={handleCustomDaysApply} style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <label htmlFor="custom-days-input" style={{ fontWeight: 700, fontSize: '16px' }}>
                Last
              </label>
              <input
                id="custom-days-input"
                type="number"
                inputMode="numeric"
                min={1}
                max={3650}
                className="input-lg"
                style={{ width: '96px', minHeight: '46px', padding: '6px 10px' }}
                value={customDaysInput}
                onChange={(e) => setCustomDaysInput(e.target.value)}
              />
              <span style={{ fontWeight: 700, fontSize: '16px' }}>Days</span>
              <button type="submit" className="btn btn-secondary" style={{ minHeight: '46px', padding: '8px 14px' }}>
                Apply
              </button>
            </form>

            <form onSubmit={handleCashflowAsk} style={{ display: 'flex', flex: '1 1 260px', gap: '8px' }}>
              <input
                type="text"
                className="input-lg"
                style={{ minHeight: '46px', padding: '8px 12px', fontSize: '16px' }}
                placeholder={
                  locale === 'hi-IN'
                    ? 'Ask e.g. "last 15 days cashflow" or "kal ka hisab"'
                    : 'Ask e.g. "last 15 days cash flow" or "yesterday spending"'
                }
                aria-label="Ask cashflow for a time period"
                value={cashflowAskInput}
                onChange={(e) => setCashflowAskInput(e.target.value)}
              />
              <button type="submit" className="btn btn-primary" style={{ minHeight: '46px', padding: '8px 14px' }}>
                <Send size={18} aria-hidden="true" />
                Ask
              </button>
            </form>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }} role="group" aria-label="Filter by category">
          {(['All', ...budgetCategories] as const).map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onChangeCategory(cat)}
                className={`btn ${active ? 'btn-primary' : 'btn-secondary'}`}
                style={{ minHeight: '46px', padding: '8px 16px', fontSize: '17px' }}
                aria-pressed={active}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grouped Transactions */}
      {groupedByDate.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '36px 20px' }}>
          <div style={{ fontSize: '21px', fontWeight: 700 }}>
            {locale === 'hi-IN' ? 'Koi kharch nahi mila (No matching expenses)' : 'No matching expenses found.'}
          </div>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 0 }}>
            Speak on Voice Home or tap &ldquo;Add Entry&rdquo; above to log an expense.
          </p>
        </div>
      ) : (
        groupedByDate.map(([dateISO, items]) => {
          const dayTotal = items.reduce((s, i) => s + i.amount, 0);
          return (
            <section key={dateISO} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderBottom: '2px solid var(--bg-subtle)',
                  paddingBottom: '10px',
                  flexWrap: 'wrap',
                  gap: '8px',
                }}
              >
                <h3 style={{ margin: 0, fontSize: '20px', fontWeight: 800 }}>{formatFullDayAndDate(dateISO)}</h3>
                <span style={{ fontSize: '20px', fontWeight: 800, color: 'var(--emerald-dark)' }}>
                  Day Total: {formatINR(dayTotal)}
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {items.map((tx) => {
                  const meta = getCategoryMeta(tx.category);
                  const isEditing = editingId === tx.id && editDraft !== null;

                  if (isEditing && editDraft) {
                    return (
                      <div
                        key={tx.id}
                        style={{
                          padding: '16px',
                          borderRadius: '14px',
                          background: 'var(--bg-subtle)',
                          border: '2px solid var(--emerald)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '12px',
                        }}
                      >
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
                          <input
                            type="text"
                            className="input-lg"
                            aria-label="Edit item name"
                            value={editDraft.item}
                            onChange={(e) => setEditDraft({ ...editDraft, item: e.target.value })}
                          />
                          <input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            className="input-lg"
                            aria-label="Edit amount"
                            value={editDraft.amount}
                            onChange={(e) => setEditDraft({ ...editDraft, amount: Number(e.target.value) || 0 })}
                          />
                          <select
                            className="input-lg"
                            aria-label="Edit category"
                            value={editDraft.category}
                            onChange={(e) => setEditDraft({ ...editDraft, category: e.target.value as Category })}
                          >
                            {budgetCategories.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                          <input
                            type="date"
                            className="input-lg"
                            aria-label="Edit date"
                            value={editDraft.date}
                            onChange={(e) => setEditDraft({ ...editDraft, date: e.target.value })}
                          />
                        </div>
                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                          <button type="button" className="btn btn-primary" onClick={saveEdit}>
                            <Check size={20} /> Save Changes
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => {
                              setEditingId(null);
                              setEditDraft(null);
                            }}
                          >
                            <X size={20} /> Cancel
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={tx.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                        flexWrap: 'wrap',
                        padding: '14px',
                        borderRadius: '14px',
                        background: 'var(--bg-page)',
                        border: '2px solid var(--border-color)',
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '20px', fontWeight: 800 }}>{tx.item}</span>
                          <span
                            style={{
                              padding: '3px 10px',
                              borderRadius: '999px',
                              background: meta.bgTint,
                              border: `1px solid ${meta.borderTint}`,
                              color: meta.color,
                              fontSize: '15px',
                              fontWeight: 700,
                            }}
                          >
                            {tx.category}
                          </span>
                        </div>
                        <span style={{ fontSize: '15px', color: 'var(--text-secondary)' }}>
                          {tx.day || formatDayName(tx.date)}, {tx.date} • {tx.time || formatTime12h(tx.createdAt)} •{' '}
                          {tx.source === 'voice' ? 'Logged by Voice' : tx.source === 'recurring' ? '1-Tap Recurring' : 'Manual Entry'}
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                        <span className="currency-md">{formatINR(tx.amount)}</span>
                        <button
                          type="button"
                          className="btn btn-secondary btn-icon"
                          onClick={() => startEdit(tx)}
                          aria-label={`Edit ${tx.item}`}
                        >
                          <Edit3 size={20} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-icon"
                          onClick={() => onDeleteTransaction(tx.id)}
                          aria-label={`Delete ${tx.item}`}
                        >
                          <Trash2 size={20} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          type="button"
          className="btn btn-secondary"
          style={{ fontSize: '16px', minHeight: '46px' }}
          onClick={onResetSampleData}
        >
          <RotateCcw size={18} aria-hidden="true" />
          Clear All Expenses &amp; Reset
        </button>
      </div>
    </div>
  );
}
