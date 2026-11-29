import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Edit3,
  MessageSquareText,
  Mic,
  MicOff,
  Minus,
  Plus,
  Send,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  getCategoryMeta,
  INDIAN_SPEECH_LANGUAGES,
  SAMPLE_VOICE_PHRASES,
} from '../constants';
import type {
  BudgetAlert,
  Category,
  DetectedLanguage,
  PendingExpense,
  QueryAnswer,
  SpeechLocale,
} from '../types';
import { formatINR } from '../utils/dateUtils';
import { getLocaleMessages } from '../utils/i18n';

interface VoiceHomeTabProps {
  todayTotal: number;
  monthTotal: number;
  activeAlerts: BudgetAlert[];
  isListening: boolean;
  isSpeaking: boolean;
  isMicMuted: boolean;
  speechSupported: boolean;
  interimTranscript: string;
  lastTranscript: string;
  detectedLanguage: DetectedLanguage | null;
  assistantMessage: string;
  noiseWarning: boolean;
  noiseLevel: 'quiet' | 'moderate' | 'loud';
  micError: string | null;
  waveformBars: number[];
  recognitionLang: SpeechLocale;
  onChangeRecognitionLang: (lang: SpeechLocale) => void;
  pendingItems: PendingExpense[];
  budgetCategories?: readonly Category[];
  queryAnswer: QueryAnswer | null;
  onMicToggle: () => void;
  onToggleMicMute: () => void;
  onStopSpeaking: () => void;
  onSubmitTextCommand: (text: string) => void;
  onUpdatePendingItem: (tempId: string, patch: Partial<PendingExpense>) => void;
  onRemovePendingItem: (tempId: string) => void;
  onConfirmSave: () => void;
  onCancelPending: () => void;
  onSpeakText: (text: string) => void;
}

export function VoiceHomeTab({
  todayTotal,
  monthTotal,
  activeAlerts,
  isListening,
  isSpeaking,
  isMicMuted,
  speechSupported,
  interimTranscript,
  lastTranscript,
  detectedLanguage,
  assistantMessage,
  noiseWarning,
  noiseLevel,
  micError,
  waveformBars,
  recognitionLang,
  onChangeRecognitionLang,
  pendingItems,
  budgetCategories = CATEGORIES,
  queryAnswer,
  onMicToggle,
  onToggleMicMute,
  onStopSpeaking,
  onSubmitTextCommand,
  onUpdatePendingItem,
  onRemovePendingItem,
  onConfirmSave,
  onCancelPending,
  onSpeakText,
}: VoiceHomeTabProps) {
  const [typedInput, setTypedInput] = useState('');
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const msgs = getLocaleMessages(recognitionLang);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedInput.trim()) return;
    onSubmitTextCommand(typedInput.trim());
    setTypedInput('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Today's Spend & Month Summary */}
      <section
        aria-label="Today's Spend Summary"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '14px',
        }}
      >
        <div className="card" style={{ borderColor: 'var(--emerald)', background: 'var(--emerald-light)' }}>
          <div style={{ fontSize: '18px', fontWeight: 700, color: 'var(--emerald-dark)' }}>
            {msgs.todaySpendLabel}
          </div>
          <div className="currency-lg" data-testid="today-spend-total" style={{ color: 'var(--text-primary)', marginTop: '6px' }}>
            {formatINR(todayTotal)}
          </div>
        </div>

        <div className="card">
          <div style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-secondary)' }}>
            {msgs.monthSpendLabel}
          </div>
          <div className="currency-lg" style={{ color: 'var(--text-primary)', marginTop: '6px' }}>
            {formatINR(monthTotal)}
          </div>
        </div>
      </section>

      {/* Proactive Budget Alert Banner */}
      {activeAlerts.length > 0 && (
        <section aria-label="Budget Warnings" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {activeAlerts.map((alert) => {
            const isRed = alert.level === 'exceeded';
            return (
              <div
                key={alert.category}
                role="alert"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  flexWrap: 'wrap',
                  padding: '16px 18px',
                  borderRadius: '16px',
                  background: isRed ? 'var(--red-light)' : 'var(--amber-light)',
                  border: `2px solid ${isRed ? 'var(--red)' : 'var(--gold)'}`,
                  color: 'var(--text-primary)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
                  <AlertTriangle
                    size={28}
                    color={isRed ? '#F87171' : '#F5C451'}
                    aria-hidden="true"
                  />
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '19px', color: isRed ? 'var(--red)' : 'var(--gold)' }}>
                      {isRed ? 'Budget Exceeded Alert' : '80%+ Budget Warning'}
                    </div>
                    <div style={{ fontWeight: 600 }}>{alert.bannerText}</div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ minHeight: '48px' }}
                  onClick={() => onSpeakText(alert.spokenMessage)}
                >
                  <Volume2 size={20} aria-hidden="true" />
                  {msgs.listenBtn}
                </button>
              </div>
            );
          })}
        </section>
      )}

      {/* Central Pulsing Mic Card */}
      <section
        className="card"
        aria-label="Voice Control Center"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          padding: '28px 20px',
          gap: '16px',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
          }}
        >
          <span
            style={{
              padding: '6px 14px',
              borderRadius: '999px',
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-color)',
              fontSize: '15px',
              fontWeight: 700,
            }}
          >
            Auto-Detect: 10+ Indian Languages &bull; Hinglish
          </span>
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '4px 12px',
              borderRadius: '999px',
              background: 'var(--bg-subtle)',
              border: '2px solid var(--emerald)',
              color: 'var(--emerald-dark)',
              fontSize: '15px',
              fontWeight: 700,
              minHeight: '42px',
            }}
          >
            <span>Mic Language:</span>
            <select
              aria-label="Mic Speech Language"
              value={recognitionLang}
              onChange={(e) => onChangeRecognitionLang(e.target.value as SpeechLocale)}
              style={{
                background: 'transparent',
                color: 'var(--text-primary)',
                border: 'none',
                fontWeight: 800,
                fontSize: '15px',
                cursor: 'pointer',
                outline: 'none',
              }}
            >
              {INDIAN_SPEECH_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code} style={{ background: '#0D1624', color: '#F8FAFC' }}>
                  {lang.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <button
          type="button"
          data-mic-control="true"
          className={`mic-hero-btn ${isListening ? 'listening' : ''}`}
          style={
            isMicMuted
              ? {
                  background: '#64748B',
                  boxShadow: '0 0 0 6px rgba(100, 116, 139, 0.2), var(--shadow-md)',
                }
              : undefined
          }
          onClick={isMicMuted ? onToggleMicMute : onMicToggle}
          aria-label={isMicMuted ? 'Microphone is muted, tap to unmute' : isListening ? 'Stop listening' : 'Tap to speak expense'}
          aria-pressed={isListening}
        >
          {isMicMuted || isListening ? <MicOff size={48} aria-hidden="true" /> : <Mic size={48} aria-hidden="true" />}
        </button>

        {/* Live Audio Waveform */}
        <div
          aria-hidden="true"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '5px',
            height: '44px',
          }}
        >
          {waveformBars.map((bar, idx) => (
            <span
              key={idx}
              style={{
                width: '7px',
                height: `${Math.round(bar * 40)}px`,
                minHeight: '6px',
                borderRadius: '999px',
                background: isListening
                  ? noiseLevel === 'loud'
                    ? '#F5C451'
                    : '#10B981'
                  : '#334B6E',
                transition: 'height 80ms linear',
              }}
            />
          ))}
        </div>

        <div>
          <div style={{ fontSize: '22px', fontWeight: 800, color: isMicMuted ? 'var(--text-secondary)' : isListening ? 'var(--red)' : 'var(--text-primary)' }}>
            {isMicMuted
              ? 'Mic Muted (Tap "Unmute Mic" above to speak)'
              : isListening
                ? msgs.listeningLabel
                : isSpeaking
                  ? msgs.speakingLabel
                  : pendingItems.length > 0
                    ? msgs.confirmSuffix
                    : msgs.tapMicLabel}
          </div>
          <div style={{ fontSize: '17px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            {isListening
              ? `Noise filter active (${noiseLevel === 'loud' ? 'High street noise detected' : 'Clear audio'})`
              : msgs.sampleExample}
          </div>
        </div>

        {isSpeaking && (
          <button type="button" className="btn btn-secondary" onClick={onStopSpeaking}>
            <VolumeX size={20} aria-hidden="true" />
            Stop Voice Readout
          </button>
        )}

        {micError && (
          <div
            role="alert"
            style={{
              width: '100%',
              background: 'var(--amber-light)',
              border: '2px solid var(--amber)',
              borderRadius: '14px',
              padding: '12px 16px',
              fontWeight: 600,
              color: 'var(--gold)',
            }}
          >
            {micError}
          </div>
        )}

        {!speechSupported && !micError && (
          <div
            style={{
              width: '100%',
              background: 'var(--bg-subtle)',
              border: '2px solid var(--border-color)',
              borderRadius: '14px',
              padding: '12px 16px',
              fontSize: '16px',
              fontWeight: 600,
            }}
          >
            Tip: Live browser speech works best in Chrome/Edge. You can always type or tap sample phrases below!
          </div>
        )}
      </section>

      {/* Live Transcript & Assistant Reply Bubble */}
      {(interimTranscript || lastTranscript || assistantMessage || noiseWarning) && (
        <section
          className="card"
          aria-live="polite"
          aria-label="Conversation Transcript"
          style={{
            borderColor: noiseWarning ? 'var(--gold)' : 'var(--border-color)',
            background: noiseWarning ? 'var(--amber-light)' : 'var(--bg-card)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          {(interimTranscript || lastTranscript) && (
            <div
              style={{
                background: 'var(--bg-subtle)',
                padding: '14px 16px',
                borderRadius: '14px',
                border: '1px solid var(--border-color)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                  You said (Aapne kaha):
                </span>
                {detectedLanguage && (
                  <span
                    style={{
                      fontSize: '14px',
                      fontWeight: 700,
                      padding: '2px 10px',
                      borderRadius: '999px',
                      background: 'var(--emerald-light)',
                      color: 'var(--emerald-dark)',
                      border: '1px solid #6EE7B7',
                    }}
                  >
                    Detected: {detectedLanguage}
                  </span>
                )}
              </div>
              <div style={{ fontSize: '20px', fontWeight: 700, marginTop: '4px' }}>
                &ldquo;{isListening && interimTranscript ? interimTranscript : lastTranscript}&rdquo;
              </div>
            </div>
          )}

          {assistantMessage && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1 }}>
                <Volume2 size={24} color={noiseWarning ? '#F5C451' : '#34D399'} aria-hidden="true" />
                <span style={{ fontSize: '20px', fontWeight: 700 }}>{assistantMessage}</span>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ minHeight: '44px', padding: '8px 14px' }}
                onClick={() => onSpeakText(assistantMessage)}
              >
                Replay
              </button>
            </div>
          )}
        </section>
      )}

      {/* Query Answer Highlight Card */}
      {queryAnswer && (
        <section
          className="card"
          aria-label="Query Answer"
          style={{
            borderColor: 'var(--emerald)',
            background: 'var(--bg-card)',
            boxShadow: '0 0 0 4px rgba(16, 185, 129, 0.16)',
          }}
        >
          <div style={{ fontSize: '18px', fontWeight: 700, color: 'var(--emerald-dark)' }}>
            {queryAnswer.title}
          </div>
          <div className="currency-lg" style={{ margin: '8px 0' }}>
            {queryAnswer.headlineValue}
          </div>
          <div style={{ fontSize: '18px', color: 'var(--text-secondary)' }}>{queryAnswer.detailText}</div>
        </section>
      )}

      {/* High-Contrast Confirmation Card */}
      {pendingItems.length > 0 && (
        <section
          className="card"
          aria-label="Expense Confirmation Card"
          style={{
            borderColor: 'var(--emerald)',
            borderWidth: '3px',
            boxShadow: 'var(--shadow-md)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
            <h2 style={{ margin: 0, fontSize: '22px', fontWeight: 800 }}>
              Confirm Expenses (Kripya Jaanch Lein)
            </h2>
            <span style={{ fontWeight: 700, color: 'var(--emerald-dark)' }}>
              Total: {formatINR(pendingItems.reduce((s, i) => s + i.amount, 0))}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {pendingItems.map((item) => {
              const meta = getCategoryMeta(item.category);
              const isEditing = editingItemId === item.tempId;
              return (
                <div
                  key={item.tempId}
                  style={{
                    padding: '16px',
                    borderRadius: '16px',
                    background: 'var(--bg-page)',
                    border: '2px solid var(--border-color)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      {isEditing ? (
                        <input
                          type="text"
                          className="input-lg"
                          style={{ width: '200px', minHeight: '46px' }}
                          value={item.item}
                          aria-label="Edit item name"
                          onChange={(e) => onUpdatePendingItem(item.tempId, { item: e.target.value })}
                        />
                      ) : (
                        <span style={{ fontSize: '22px', fontWeight: 800 }}>{item.item}</span>
                      )}

                      <span
                        style={{
                          padding: '4px 12px',
                          borderRadius: '999px',
                          background: meta.bgTint,
                          border: `2px solid ${meta.borderTint}`,
                          color: meta.color,
                          fontWeight: 800,
                          fontSize: '16px',
                        }}
                      >
                        {item.category}
                      </span>
                    </div>

                    <div className="currency-md" style={{ color: 'var(--text-primary)' }}>
                      {formatINR(item.amount)}
                    </div>
                  </div>

                  {/* Arthritis/Tremor-friendly large +/- and edit buttons */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-icon"
                      aria-label={`Decrease ${item.item} by 10 rupees`}
                      onClick={() => onUpdatePendingItem(item.tempId, { amount: Math.max(1, item.amount - 10) })}
                    >
                      <Minus size={20} /> 10
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-icon"
                      aria-label={`Increase ${item.item} by 10 rupees`}
                      onClick={() => onUpdatePendingItem(item.tempId, { amount: item.amount + 10 })}
                    >
                      <Plus size={20} /> 10
                    </button>

                    <select
                      aria-label={`Category for ${item.item}`}
                      className="input-lg"
                      style={{ width: 'auto', minHeight: '48px', padding: '8px 12px' }}
                      value={item.category}
                      onChange={(e) => onUpdatePendingItem(item.tempId, { category: e.target.value as Category })}
                    >
                      {(budgetCategories.includes(item.category)
                        ? budgetCategories
                        : [...budgetCategories, item.category]
                      ).map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      className="btn btn-secondary btn-icon"
                      onClick={() => setEditingItemId(isEditing ? null : item.tempId)}
                      aria-label={`Edit ${item.item} details`}
                    >
                      <Edit3 size={20} />
                      {isEditing ? 'Done' : 'Edit'}
                    </button>

                    <button
                      type="button"
                      className="btn btn-danger btn-icon"
                      onClick={() => onRemovePendingItem(item.tempId)}
                      aria-label={`Remove ${item.item}`}
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>

                  {isEditing && (
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <label htmlFor={`amt-${item.tempId}`} style={{ fontWeight: 700 }}>
                        Exact Amount (₹):
                      </label>
                      <input
                        id={`amt-${item.tempId}`}
                        type="number"
                        inputMode="numeric"
                        min={1}
                        className="input-lg"
                        style={{ width: '160px', minHeight: '48px' }}
                        value={item.amount}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          if (!Number.isNaN(v) && v >= 0) {
                            onUpdatePendingItem(item.tempId, { amount: Math.round(v) });
                          }
                        }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '12px',
              marginTop: '18px',
            }}
          >
            <button type="button" className="btn btn-primary" style={{ minHeight: '58px', fontSize: '20px' }} onClick={onConfirmSave}>
              <Check size={24} aria-hidden="true" />
              {msgs.saveButton}
            </button>
            <button type="button" className="btn btn-danger" style={{ minHeight: '58px', fontSize: '19px' }} onClick={onCancelPending}>
              <X size={24} aria-hidden="true" />
              {msgs.cancelButton}
            </button>
          </div>
          <p style={{ margin: '10px 0 0', fontSize: '16px', color: 'var(--text-secondary)', fontWeight: 600 }}>
            {msgs.confirmSuffix}
          </p>
        </section>
      )}

      {/* Accessible Type / Try Spoken Command Bar */}
      <section className="card" aria-label="Type or Try Voice Phrase">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', fontWeight: 800 }}>
          <MessageSquareText size={22} color="#34D399" aria-hidden="true" />
          <span>{msgs.quietModeTitle}</span>
        </div>

        <form onSubmit={handleManualSubmit} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <input
            type="text"
            className="input-lg"
            style={{ flex: '1 1 260px' }}
            placeholder={msgs.sampleExample}
            aria-label="Type spoken command or expense"
            value={typedInput}
            onChange={(e) => setTypedInput(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" style={{ minHeight: '54px' }}>
            <Send size={20} aria-hidden="true" />
            Bolkar Bhejein
          </button>
        </form>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '14px' }}>
          {SAMPLE_VOICE_PHRASES.map((sample) => (
            <button
              key={sample.label}
              type="button"
              className="btn btn-secondary"
              style={{ minHeight: '44px', padding: '8px 14px', fontSize: '16px', fontWeight: 600 }}
              onClick={() => onSubmitTextCommand(sample.phrase)}
            >
              &ldquo;{sample.label}&rdquo;
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
