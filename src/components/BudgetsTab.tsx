import { useState } from 'react';
import { AlertTriangle, Minus, PieChart, Plus, PlusCircle, Repeat, Save, Trash2, Zap } from 'lucide-react';
import { CATEGORIES, getAllBudgetCategories, getCategoryMeta } from '../constants';
import type { Category, QueryAnswer, RecurringExpense, SpeechLocale, Transaction } from '../types';
import {
  allocateMonthlyBudgetAcrossCategories,
  getMonthCategorySpend,
  getMonthTotalSpend,
} from '../utils/budgetAndQueries';
import { formatINR } from '../utils/dateUtils';
import { getLocaleMessages } from '../utils/i18n';

interface BudgetsTabProps {
  transactions: Transaction[];
  budgets: Record<Category, number>;
  recurring: RecurringExpense[];
  locale?: SpeechLocale;
  highlightedCategory?: Category | null;
  budgetAnswer?: QueryAnswer | null;
  onClearAnswer?: () => void;
  onUpdateBudget: (category: Category, newLimit: number) => void;
  onSetAllBudgets: (nextBudgets: Record<Category, number>) => void;
  onRemoveBudgetCategory: (category: Category) => void;
  onLogRecurring: (item: RecurringExpense) => void;
  onAddRecurring: (item: Omit<RecurringExpense, 'id'>) => void;
  onRemoveRecurring: (id: string) => void;
}

export function BudgetsTab({
  transactions,
  budgets,
  recurring,
  locale = 'hi-IN',
  highlightedCategory,
  budgetAnswer,
  onClearAnswer,
  onUpdateBudget,
  onSetAllBudgets,
  onRemoveBudgetCategory,
  onLogRecurring,
  onAddRecurring,
  onRemoveRecurring,
}: BudgetsTabProps) {
  const msgs = getLocaleMessages(locale);
  const allCategories = getAllBudgetCategories(budgets);
  const totalMonthlyBudget = allCategories.reduce((sum, cat) => sum + (budgets[cat] ?? 0), 0);
  const totalMonthSpent = getMonthTotalSpend(transactions);
  const totalMonthlyPct =
    totalMonthlyBudget > 0 ? Math.round((totalMonthSpent / totalMonthlyBudget) * 100) : 0;

  const [monthlyBudgetInput, setMonthlyBudgetInput] = useState('');
  const [splitMode, setSplitMode] = useState<'smart' | 'equal'>('smart');
  const [selectedBudgetCat, setSelectedBudgetCat] = useState<string>(allCategories[0] ?? 'Food');
  const [customCategoryName, setCustomCategoryName] = useState('');
  const [budgetLimitInput, setBudgetLimitInput] = useState('');
  const [budgetFormFeedback, setBudgetFormFeedback] = useState<string | null>(null);
  const [showAddRecurring, setShowAddRecurring] = useState(false);
  const [recLabel, setRecLabel] = useState('');
  const [recAmount, setRecAmount] = useState('');
  const [recCategory, setRecCategory] = useState<Category>('Bills');

  const handleDivideMonthlyBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = monthlyBudgetInput.trim() === '' ? totalMonthlyBudget : Number(monthlyBudgetInput);
    if (Number.isNaN(amt) || amt < 0) return;
    const finalTotal = Math.round(amt);
    const allocated = allocateMonthlyBudgetAcrossCategories(finalTotal, budgets, splitMode);
    onSetAllBudgets(allocated);
    setMonthlyBudgetInput('');
    setBudgetFormFeedback(
      `Monthly budget ${formatINR(finalTotal)} divided across ${Object.keys(allocated).length} categories (${splitMode === 'equal' ? 'Equal Split' : 'Smart Split'}).`,
    );
  };

  const handleSaveManualBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const isCustom = selectedBudgetCat === '__custom__';
    const rawCat = isCustom ? customCategoryName.trim() : selectedBudgetCat.trim();
    if (!rawCat) return;
    const formattedCat = rawCat
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
    const parsedAmt = budgetLimitInput.trim() === '' ? 0 : Number(budgetLimitInput);
    if (Number.isNaN(parsedAmt) || parsedAmt < 0) return;

    const finalAmt = Math.round(parsedAmt);
    onUpdateBudget(formattedCat, finalAmt);
    setSelectedBudgetCat(formattedCat);
    setCustomCategoryName('');
    setBudgetLimitInput('');
    setBudgetFormFeedback(`${formattedCat} budget set to ${formatINR(finalAmt)}`);
  };

  const handleAddRecurring = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(recAmount);
    if (!recLabel.trim() || Number.isNaN(amt) || amt <= 0) return;
    onAddRecurring({
      label: recLabel.trim(),
      hindiLabel: recLabel.trim(),
      amount: Math.round(amt),
      category: recCategory,
    });
    setRecLabel('');
    setRecAmount('');
    setShowAddRecurring(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {budgetAnswer && (
        <section
          className="card"
          role="region"
          aria-live="polite"
          aria-label="Budget Query Answer"
          style={{
            borderColor: 'var(--emerald)',
            borderWidth: '3px',
            background: 'var(--emerald-light)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div>
            <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--emerald-dark)' }}>
              {budgetAnswer.title}
            </div>
            <div className="currency-lg" style={{ marginTop: '4px' }}>
              {budgetAnswer.headlineValue}
            </div>
            <div style={{ fontSize: '17px', fontWeight: 600, marginTop: '4px' }}>
              {budgetAnswer.detailText}
            </div>
          </div>
          {onClearAnswer && (
            <button type="button" className="btn btn-secondary" style={{ minHeight: '46px' }} onClick={onClearAnswer}>
              Close
            </button>
          )}
        </section>
      )}

      {/* Monthly Category Budgets */}
      <section aria-label="Monthly Category Budgets">
        <div style={{ marginBottom: '12px' }}>
          <h2 style={{ margin: 0, fontSize: '24px', fontWeight: 800 }}>
            {msgs.budgetsTitle}
          </h2>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)' }}>
            Amber warning at <strong>80%</strong> • Red alert at <strong>100%+</strong>
          </p>
        </div>

        {/* Overall Monthly Budget & Category Split Card */}
        <section
          className="card"
          aria-label="Monthly Budget Overview and Division"
          style={{
            marginBottom: '16px',
            borderColor: 'var(--emerald)',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '20px', fontWeight: 800 }}>
                <PieChart size={22} color="#34D399" aria-hidden="true" />
                Total Monthly Budget Breakdown
              </div>
              <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)', marginTop: '4px' }}>
                Set one overall monthly budget and divide it across Food, Transport, Medical, Bills, Groceries &amp; more.
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="currency-lg" style={{ color: 'var(--emerald-dark)' }}>
                {formatINR(totalMonthlyBudget)}
              </div>
              <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                Spent: {formatINR(totalMonthSpent)} •{' '}
                {totalMonthlyBudget <= 0
                  ? 'Not set'
                  : totalMonthlyBudget - totalMonthSpent >= 0
                    ? `${formatINR(totalMonthlyBudget - totalMonthSpent)} ${msgs.remainingWord} (${totalMonthlyPct}%)`
                    : `${formatINR(totalMonthSpent - totalMonthlyBudget)} ${msgs.overWord} (${totalMonthlyPct}%)`}
              </div>
            </div>
          </div>

          {/* Stacked Allocation Share Bar across categories */}
          {totalMonthlyBudget > 0 && (
            <div>
              <div
                aria-label="Category budget allocation breakdown"
                style={{
                  display: 'flex',
                  width: '100%',
                  height: '16px',
                  borderRadius: '999px',
                  overflow: 'hidden',
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border-color)',
                }}
              >
                {allCategories.map((cat) => {
                  const shareAmt = budgets[cat] ?? 0;
                  if (shareAmt <= 0) return null;
                  const meta = getCategoryMeta(cat);
                  const pctShare = (shareAmt / totalMonthlyBudget) * 100;
                  return (
                    <div
                      key={cat}
                      title={`${cat}: ${formatINR(shareAmt)} (${Math.round(pctShare)}%)`}
                      style={{
                        width: `${pctShare}%`,
                        background: meta.color,
                        height: '100%',
                      }}
                    />
                  );
                })}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '10px' }}>
                {allCategories.map((cat) => {
                  const shareAmt = budgets[cat] ?? 0;
                  const meta = getCategoryMeta(cat);
                  const sharePct = totalMonthlyBudget > 0 ? Math.round((shareAmt / totalMonthlyBudget) * 100) : 0;
                  return (
                    <span
                      key={cat}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '4px 10px',
                        borderRadius: '999px',
                        background: meta.bgTint,
                        border: `1px solid ${meta.borderTint}`,
                        color: 'var(--text-primary)',
                        fontSize: '13px',
                        fontWeight: 700,
                      }}
                    >
                      <span style={{ width: '8px', height: '8px', borderRadius: '999px', background: meta.color }} />
                      {cat}: {formatINR(shareAmt)} ({sharePct}%)
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Divide Total Monthly Budget Form */}
          <form
            onSubmit={handleDivideMonthlyBudget}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
              gap: '10px',
              alignItems: 'end',
              paddingTop: '10px',
              borderTop: '1px solid var(--border-color)',
            }}
          >
            <div>
              <label htmlFor="total-monthly-budget-input" style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>
                Total Monthly Budget (₹)
              </label>
              <input
                id="total-monthly-budget-input"
                type="number"
                inputMode="numeric"
                min={0}
                step={500}
                placeholder="e.g. 20000"
                className="input-lg"
                value={monthlyBudgetInput}
                onChange={(e) => setMonthlyBudgetInput(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="monthly-split-mode" style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>
                Divide Across Categories
              </label>
              <select
                id="monthly-split-mode"
                className="input-lg"
                value={splitMode}
                onChange={(e) => setSplitMode(e.target.value as 'smart' | 'equal')}
              >
                <option value="smart">Smart Split (Food/Bills/Groceries/etc.)</option>
                <option value="equal">Equal Split Across Categories</option>
              </select>
            </div>

            <button type="submit" className="btn btn-primary" style={{ minHeight: '54px' }}>
              <PieChart size={18} aria-hidden="true" />
              Divide Monthly Budget
            </button>
          </form>

          <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)' }}>
            Voice tip: Say &ldquo;Monthly budget 20000 karo&rdquo; or &ldquo;Total budget 15000 equal&rdquo;
          </div>
        </section>

        {/* Manual Set Budget & Category Form */}
        <form
          onSubmit={handleSaveManualBudget}
          className="card"
          aria-label="Set Budget and Category"
          style={{
            marginBottom: '16px',
            background: 'var(--bg-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)' }}>
              Set Budget &amp; Category (Manual or Voice)
            </div>
            <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Voice: &ldquo;Food budget 5000 karo&rdquo;, &ldquo;Add Shopping budget 3000&rdquo;, or &ldquo;Remove Shopping category&rdquo;
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
              gap: '10px',
              alignItems: 'end',
            }}
          >
            <div>
              <label htmlFor="budget-category-select" style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>
                Budget Category
              </label>
              <select
                id="budget-category-select"
                className="input-lg"
                value={selectedBudgetCat}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedBudgetCat(val);
                  if (val !== '__custom__') {
                    setBudgetLimitInput(String(budgets[val] ?? 0));
                  } else {
                    setBudgetLimitInput('');
                  }
                }}
              >
                {Array.from(new Set([...allCategories, ...CATEGORIES])).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="__custom__">+ Add New Category...</option>
              </select>
            </div>

            {selectedBudgetCat === '__custom__' && (
              <div>
                <label htmlFor="custom-budget-category" style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>
                  New Category Name
                </label>
                <input
                  id="custom-budget-category"
                  type="text"
                  required
                  placeholder="e.g. Shopping, Education"
                  className="input-lg"
                  value={customCategoryName}
                  onChange={(e) => setCustomCategoryName(e.target.value)}
                />
              </div>
            )}

            <div>
              <label htmlFor="manual-budget-amount" style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>
                Monthly Budget (₹)
              </label>
              <input
                id="manual-budget-amount"
                type="number"
                inputMode="numeric"
                min={0}
                step={100}
                placeholder="e.g. 3000"
                className="input-lg"
                value={budgetLimitInput}
                onChange={(e) => setBudgetLimitInput(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ minHeight: '54px' }}>
              <Save size={18} aria-hidden="true" />
              Set Budget
            </button>
          </div>

          {budgetFormFeedback && (
            <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--emerald-dark)' }}>
              {budgetFormFeedback}
            </div>
          )}
        </form>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '14px',
          }}
        >
          {allCategories.map((cat) => {
            const meta = getCategoryMeta(cat);
            const limit = budgets[cat] ?? 0;
            const spent = getMonthCategorySpend(transactions, cat);
            const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
            const clampedWidth = Math.min(100, Math.max(0, pct));

            const isExceeded = limit > 0 && pct >= 100;
            const isWarning = limit > 0 && !isExceeded && pct >= 80;

            const isHighlighted = highlightedCategory === cat;
            const statusColor = isExceeded ? 'var(--red)' : isWarning ? 'var(--gold)' : '#34D399';
            const cardBg = isExceeded
              ? 'var(--red-light)'
              : isWarning
                ? 'var(--amber-light)'
                : 'var(--bg-card)';
            const cardBorder = isExceeded
              ? 'var(--red)'
              : isWarning
                ? 'var(--gold)'
                : isHighlighted
                  ? 'var(--emerald)'
                  : 'var(--border-color)';

            return (
              <div
                key={cat}
                className="card"
                data-testid={`budget-card-${cat}`}
                style={{
                  background: cardBg,
                  borderColor: cardBorder,
                  borderWidth: isExceeded || isWarning || isHighlighted ? '3px' : '2px',
                  boxShadow: isHighlighted ? '0 0 0 4px rgba(5, 150, 105, 0.2)' : undefined,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                  <div>
                    <div style={{ fontSize: '21px', fontWeight: 800 }}>{meta.label}</div>
                    <div style={{ fontSize: '16px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                      {meta.hindiLabel}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '4px 12px',
                        borderRadius: '999px',
                        background: 'var(--bg-subtle)',
                        border: `2px solid ${statusColor}`,
                        color: statusColor,
                        fontWeight: 800,
                        fontSize: '16px',
                      }}
                    >
                      {(isExceeded || isWarning) && <AlertTriangle size={18} aria-hidden="true" />}
                      {pct}%
                    </span>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ minHeight: '38px', minWidth: '38px', padding: '6px 10px' }}
                      aria-label={`Remove ${cat} budget category`}
                      title={`Remove ${cat} budget category`}
                      onClick={() => {
                        onRemoveBudgetCategory(cat);
                        if (selectedBudgetCat === cat) {
                          const nextCat = allCategories.find((c) => c !== cat) ?? '__custom__';
                          setSelectedBudgetCat(nextCat);
                        }
                        setBudgetFormFeedback(`${cat} budget category removed.`);
                      }}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Thick Progress Bar */}
                <div
                  role="progressbar"
                  aria-valuenow={pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${cat} budget used ${pct}%`}
                  style={{
                    width: '100%',
                    height: '18px',
                    borderRadius: '999px',
                    background: 'var(--bg-subtle)',
                    overflow: 'hidden',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div
                    style={{
                      width: `${clampedWidth}%`,
                      height: '100%',
                      background: statusColor,
                      borderRadius: '999px',
                      transition: 'width 0.25s ease, background-color 0.25s ease',
                    }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <span className="currency-md" style={{ color: statusColor }}>
                      {formatINR(spent)}
                    </span>{' '}
                    <span style={{ color: 'var(--text-secondary)', fontWeight: 700 }}>
                      / {formatINR(limit)}
                    </span>
                  </div>
                  <span style={{ fontSize: '16px', fontWeight: 700, color: limit <= 0 ? 'var(--text-secondary)' : statusColor }}>
                    {limit <= 0
                      ? 'Not set (₹0)'
                      : limit - spent >= 0
                        ? `${formatINR(limit - spent)} ${msgs.remainingWord}`
                        : `${formatINR(spent - limit)} ${msgs.overWord}`}
                  </span>
                </div>

                {/* Budget Limit Adjusters */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', paddingTop: '6px', borderTop: '1px solid var(--border-color)' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ minHeight: '46px', padding: '6px 12px' }}
                    aria-label={`Decrease ${cat} budget by 500`}
                    onClick={() => onUpdateBudget(cat, Math.max(0, limit - 500))}
                  >
                    <Minus size={18} /> 500
                  </button>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={100}
                    aria-label={`Monthly limit for ${cat}`}
                    className="input-lg"
                    style={{ width: '125px', minHeight: '46px', padding: '6px 10px' }}
                    value={limit}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val) && val >= 0) {
                        onUpdateBudget(cat, Math.round(val));
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ minHeight: '46px', padding: '6px 12px' }}
                    aria-label={`Increase ${cat} budget by 500`}
                    onClick={() => onUpdateBudget(cat, limit + 500)}
                  >
                    <Plus size={18} /> 500
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 1-Tap Recurring Expenses */}
      <section className="card" aria-label="1-Tap Recurring Expenses">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Repeat size={24} color="#34D399" aria-hidden="true" />
            <div>
              <h2 style={{ margin: 0, fontSize: '23px', fontWeight: 800 }}>
                {locale === 'hi-IN'
                  ? '1-Tap Recurring Expenses (Rozana / Mahine ke Kharch)'
                  : '1-Tap Recurring Expenses'}
              </h2>
              <div style={{ fontSize: '16px', color: 'var(--text-secondary)' }}>
                Add &amp; manage recurring expenses, or tap once to log them instantly. Voice: &ldquo;Add recurring Milk 60&rdquo; or &ldquo;Remove Milk recurring&rdquo;.
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowAddRecurring((s) => !s)}
          >
            <PlusCircle size={20} aria-hidden="true" />
            {showAddRecurring ? 'Close' : 'Add Recurring'}
          </button>
        </div>

        {showAddRecurring && (
          <form
            onSubmit={handleAddRecurring}
            style={{
              background: 'var(--bg-subtle)',
              padding: '14px',
              borderRadius: '14px',
              border: '2px solid var(--border-color)',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: '10px',
              alignItems: 'end',
              marginBottom: '14px',
            }}
          >
            <div>
              <label htmlFor="rec-label" style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>
                Name
              </label>
              <input
                id="rec-label"
                type="text"
                required
                placeholder="e.g. Newspaper / Maid"
                className="input-lg"
                value={recLabel}
                onChange={(e) => setRecLabel(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="rec-amount" style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>
                Amount (₹)
              </label>
              <input
                id="rec-amount"
                type="number"
                inputMode="numeric"
                required
                min={1}
                placeholder="500"
                className="input-lg"
                value={recAmount}
                onChange={(e) => setRecAmount(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="rec-cat" style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>
                Category
              </label>
              <select
                id="rec-cat"
                className="input-lg"
                value={recCategory}
                onChange={(e) => setRecCategory(e.target.value as Category)}
              >
                {Array.from(new Set([...allCategories, ...CATEGORIES])).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-primary" style={{ minHeight: '54px' }}>
              Add Shortcut
            </button>
          </form>
        )}

        {recurring.length === 0 ? (
          <div
            style={{
              padding: '22px 16px',
              borderRadius: '14px',
              background: 'var(--bg-subtle)',
              border: '1px dashed var(--border-color)',
              textAlign: 'center',
              color: 'var(--text-secondary)',
              fontWeight: 600,
              fontSize: '16px',
            }}
          >
            No recurring expenses added yet. Click &ldquo;Add Recurring&rdquo; above or say &ldquo;Add recurring Milk 60&rdquo;.
          </div>
        ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: '12px',
          }}
        >
          {recurring.map((item) => {
            const meta = getCategoryMeta(item.category);
            return (
              <div
                key={item.id}
                style={{
                  padding: '16px',
                  borderRadius: '16px',
                  background: 'var(--bg-page)',
                  border: '2px solid var(--border-color)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                  <div>
                    <div style={{ fontSize: '20px', fontWeight: 800 }}>{item.label}</div>
                    <div style={{ fontSize: '16px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                      {locale === 'hi-IN' ? `${item.hindiLabel} • ${item.category}` : item.category}
                    </div>
                    <div className="currency-md" style={{ color: meta.color, marginTop: '6px' }}>
                      {formatINR(item.amount)}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ minHeight: '38px', minWidth: '38px', padding: '6px 10px' }}
                    aria-label={`Remove ${item.label} recurring shortcut`}
                    title={`Remove ${item.label} recurring shortcut`}
                    onClick={() => onRemoveRecurring(item.id)}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  onClick={() => onLogRecurring(item)}
                >
                  <Zap size={20} aria-hidden="true" />
                  1-Tap Log ({formatINR(item.amount)})
                </button>
              </div>
            );
          })}
        </div>
        )}
      </section>
    </div>
  );
}
