import { useState } from 'react';
import { HelpCircle, Mic, MicOff, Send, Trash2, Volume2, VolumeX } from 'lucide-react';
import { INDIAN_SPEECH_LANGUAGES } from '../constants';
import type { SpeechLocale, TabId, Transaction } from '../types';
import { formatINR } from '../utils/dateUtils';
import { getLocaleMessages } from '../utils/i18n';
import { getTabGuidePrompt } from '../utils/voiceGuidePrompts';

interface VoiceGuideBarProps {
  activeTab: TabId;
  locale: SpeechLocale;
  voiceGuideEnabled: boolean;
  onToggleVoiceGuide: () => void;
  isListening: boolean;
  isSpeaking: boolean;
  isMicMuted: boolean;
  isAssistantMuted: boolean;
  interimTranscript: string;
  assistantMessage: string;
  micError?: string | null;
  waveformBars: number[];
  pendingDeleteTx: Transaction | null;
  onMicToggle: () => void;
  onToggleMicMute: () => void;
  onToggleAssistantMute: () => void;
  onChangeLocale?: (lang: SpeechLocale) => void;
  onStopSpeaking: () => void;
  onSpeakGuide: () => void;
  onSubmitVoiceText: (text: string) => void;
  onConfirmDelete: () => void;
  onCancelDelete: () => void;
}

export function VoiceGuideBar({
  activeTab,
  locale,
  voiceGuideEnabled,
  onToggleVoiceGuide,
  isListening,
  isSpeaking,
  isMicMuted,
  isAssistantMuted,
  interimTranscript,
  assistantMessage,
  micError = null,
  waveformBars,
  pendingDeleteTx,
  onMicToggle,
  onToggleMicMute,
  onToggleAssistantMute,
  onChangeLocale,
  onStopSpeaking,
  onSpeakGuide,
  onSubmitVoiceText,
  onConfirmDelete,
  onCancelDelete,
}: VoiceGuideBarProps) {
  const [quickCmd, setQuickCmd] = useState('');
  const msgs = getLocaleMessages(locale);
  const guide = getTabGuidePrompt(activeTab, locale);
  const showFullControls = activeTab !== 'home';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickCmd.trim()) return;
    onSubmitVoiceText(quickCmd.trim());
    setQuickCmd('');
  };

  return (
    <section
      aria-label="Voice Guide Controls"
      style={{
        maxWidth: '1040px',
        width: '100%',
        margin: '14px auto 0',
        padding: '0 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <div
        className="card"
        style={{
          padding: '14px 18px',
          borderColor: isListening ? 'var(--red)' : 'var(--emerald)',
          background: isListening ? 'var(--red-light)' : 'var(--bg-card)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: '1 1 280px' }}>
            {showFullControls && (
              <button
                type="button"
                data-mic-control="true"
                onClick={isMicMuted ? onToggleMicMute : onMicToggle}
                aria-label={
                  isMicMuted
                    ? 'Mic is muted. Tap to unmute.'
                    : isListening
                      ? 'Stop voice guide mic'
                      : 'Tap to speak command'
                }
                aria-pressed={isListening}
                style={{
                  width: '68px',
                  height: '68px',
                  minWidth: '68px',
                  borderRadius: '999px',
                  border: '3px solid var(--gold)',
                  background: isMicMuted ? '#475569' : isListening ? 'var(--red-solid)' : 'var(--brand-gradient)',
                  color: '#FFFFFF',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  boxShadow: 'var(--shadow-md)',
                }}
              >
                {isMicMuted || isListening ? (
                  <MicOff size={30} aria-hidden="true" />
                ) : (
                  <Mic size={30} aria-hidden="true" />
                )}
              </button>
            )}

            <div style={{ flex: 1 }}>
              <div
                style={{
                  fontSize: '16px',
                  fontWeight: 800,
                  color: isAssistantMuted ? 'var(--text-secondary)' : 'var(--emerald-dark)',
                }}
              >
                {isAssistantMuted
                  ? 'Assistant Muted (Silent Mode)'
                  : isMicMuted
                    ? 'Mic Muted'
                    : `Voice Guide ${voiceGuideEnabled ? msgs.voiceGuideOn : msgs.voiceGuideOff}${isListening ? ` • ${msgs.listeningLabel}` : ''}`}
              </div>
              <div style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>
                {isAssistantMuted
                  ? 'Assistant is muted and will not interrupt manual actions.'
                  : isMicMuted
                    ? 'Microphone is muted. Tap "Unmute Mic" to speak.'
                    : isListening && interimTranscript
                      ? `"${interimTranscript}"`
                      : showFullControls && assistantMessage
                        ? assistantMessage
                        : guide.shortHint}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              data-mute-assistant="true"
              className={`btn ${isAssistantMuted ? 'btn-primary' : 'btn-danger'}`}
              style={{ minHeight: '44px', padding: '6px 12px', fontSize: '15px' }}
              onClick={onToggleAssistantMute}
              aria-pressed={isAssistantMuted}
            >
              {isAssistantMuted ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
              {isAssistantMuted ? 'Unmute Assistant' : 'Mute Assistant'}
            </button>

            <button
              type="button"
              className={`btn ${isMicMuted ? 'btn-primary' : 'btn-secondary'}`}
              style={{ minHeight: '44px', padding: '6px 12px', fontSize: '15px' }}
              onClick={onToggleMicMute}
              aria-pressed={isMicMuted}
            >
              <MicOff size={18} aria-hidden="true" />
              {isMicMuted ? 'Unmute Mic' : 'Mute Mic'}
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              style={{ minHeight: '44px', padding: '6px 12px', fontSize: '15px' }}
              disabled={isAssistantMuted}
              onClick={onSpeakGuide}
            >
              <HelpCircle size={18} aria-hidden="true" />
              {msgs.hearGuideBtn}
            </button>

            <button
              type="button"
              className={`btn ${voiceGuideEnabled ? 'btn-primary' : 'btn-secondary'}`}
              style={{ minHeight: '44px', padding: '6px 12px', fontSize: '16px' }}
              onClick={onToggleVoiceGuide}
              aria-pressed={voiceGuideEnabled}
            >
              {voiceGuideEnabled ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
              {voiceGuideEnabled ? msgs.guideOnBtn : msgs.guideOffBtn}
            </button>

            {isSpeaking && (
              <button
                type="button"
                className="btn btn-danger"
                style={{ minHeight: '44px', padding: '6px 12px', fontSize: '16px' }}
                onClick={onStopSpeaking}
              >
                {msgs.stopBtn}
              </button>
            )}

            {onChangeLocale && (
              <select
                aria-label="Mic Speech Language"
                value={locale}
                onChange={(e) => onChangeLocale(e.target.value as SpeechLocale)}
                style={{
                  minHeight: '44px',
                  padding: '6px 10px',
                  borderRadius: '10px',
                  background: 'var(--bg-subtle)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-color)',
                  fontSize: '14px',
                  fontWeight: 700,
                }}
              >
                {INDIAN_SPEECH_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code} style={{ background: '#0D1624', color: '#F8FAFC' }}>
                    {lang.label}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {micError && showFullControls && (
          <div
            role="alert"
            style={{
              padding: '8px 12px',
              borderRadius: '8px',
              background: 'var(--red-light)',
              border: '1px solid var(--red)',
              color: 'var(--red)',
              fontSize: '14px',
              fontWeight: 600,
            }}
          >
            {micError}
          </div>
        )}

        {/* Compact waveform + voice command box when user is on History / Budgets / Reports */}
        {showFullControls && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            {isListening && (
              <div aria-hidden="true" style={{ display: 'flex', alignItems: 'center', gap: '3px', height: '28px' }}>
                {waveformBars.slice(0, 12).map((b, idx) => (
                  <span
                    key={idx}
                    style={{
                      width: '5px',
                      height: `${Math.round(b * 26)}px`,
                      minHeight: '4px',
                      borderRadius: '999px',
                      background: 'var(--red)',
                    }}
                  />
                ))}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flex: 1, gap: '8px', minWidth: '240px' }}>
              <input
                type="text"
                className="input-lg"
                style={{ minHeight: '46px', padding: '6px 12px', fontSize: '16px' }}
                placeholder={msgs.quickInputPlaceholder}
                aria-label="Global voice guide command"
                value={quickCmd}
                onChange={(e) => setQuickCmd(e.target.value)}
              />
              <button type="submit" className="btn btn-primary" style={{ minHeight: '46px', padding: '6px 14px' }}>
                <Send size={18} aria-hidden="true" />
                Go
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Spoken Delete Confirmation Card */}
      {pendingDeleteTx && (
        <div
          role="alertdialog"
          aria-label="Confirm Delete Transaction"
          className="card"
          style={{
            borderColor: 'var(--red)',
            borderWidth: '3px',
            background: 'var(--red-light)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Trash2 size={24} color="var(--red)" aria-hidden="true" />
            <div>
              <div style={{ fontWeight: 800, fontSize: '19px', color: 'var(--red)' }}>
                Delete &ldquo;{pendingDeleteTx.item}&rdquo; ({formatINR(pendingDeleteTx.amount)})?
              </div>
              <div style={{ fontSize: '16px', fontWeight: 600 }}>
                Say &ldquo;Haan&rdquo; to delete or &ldquo;Nahi&rdquo; to keep it.
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button type="button" className="btn btn-danger" style={{ minHeight: '48px' }} onClick={onConfirmDelete}>
              Haan, Delete
            </button>
            <button type="button" className="btn btn-secondary" style={{ minHeight: '48px' }} onClick={onCancelDelete}>
              Nahi
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
