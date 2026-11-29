import { useState } from 'react';
import {
  Eye,
  EyeOff,
  Grid3X3,
  KeyRound,
  Mail,
  Mic,
  MicOff,
  Phone,
  RefreshCw,
  Send,
  ShieldCheck,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { buildOtpSentSpeech, LOGIN_GUIDE_PROMPTS } from '../utils/voiceGuidePrompts';

interface LoginScreenProps {
  mobile: string;
  pin: string;
  name: string;
  email: string;
  otpInput: string;
  otpSent: boolean;
  staticOtpCode: string | null;
  otpSending: boolean;
  otpVerifying: boolean;
  isExistingUser: boolean;
  error: string | null;
  isListening: boolean;
  isSpeaking: boolean;
  isMicMuted: boolean;
  isAssistantMuted: boolean;
  interimTranscript: string;
  voiceFeedback: string;
  waveformBars: number[];
  onChangeMobile: (val: string) => void;
  onChangePin: (val: string) => void;
  onChangeName: (val: string) => void;
  onChangeEmail: (val: string) => void;
  onChangeOtpInput: (val: string) => void;
  onClearError: () => void;
  onMicToggle: () => void;
  onToggleMicMute: () => void;
  onToggleAssistantMute: () => void;
  onPauseMic: () => void;
  onSpeakPrompt: (text: string, listenAfter?: boolean) => void;
  onSubmitVoiceLoginText: (text: string) => void;
  onRequestOtp: () => void;
  onResendOtp: () => void;
  onVerifyOtpAndLogin: () => void;
  onLoginExisting: () => void;
  onCancelOtp: () => void;
}

export function LoginScreen({
  mobile,
  pin,
  name,
  email,
  otpInput,
  otpSent,
  staticOtpCode,
  otpSending,
  otpVerifying,
  isExistingUser,
  error,
  isListening,
  isSpeaking,
  isMicMuted,
  isAssistantMuted,
  interimTranscript,
  voiceFeedback,
  waveformBars,
  onChangeMobile,
  onChangePin,
  onChangeName,
  onChangeEmail,
  onChangeOtpInput,
  onClearError,
  onMicToggle,
  onToggleMicMute,
  onToggleAssistantMute,
  onPauseMic,
  onSpeakPrompt,
  onSubmitVoiceLoginText,
  onRequestOtp,
  onResendOtp,
  onVerifyOtpAndLogin,
  onLoginExisting,
  onCancelOtp,
}: LoginScreenProps) {
  const [showPin, setShowPin] = useState(false);
  const [showKeypad, setShowKeypad] = useState(false);
  const [activeField, setActiveField] = useState<'mobile' | 'pin' | 'otp'>('mobile');
  const [voiceText, setVoiceText] = useState('');

  const hasValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());

  const loginStep: 'mobile' | 'pin' | 'name' | 'email' | 'otp' = otpSent
    ? 'otp'
    : mobile.length < 10
      ? 'mobile'
      : pin.length < 4 || isExistingUser
        ? 'pin'
        : name.trim().length < 2
          ? 'name'
          : 'email';

  const currentStepPrompt =
    loginStep === 'mobile'
      ? LOGIN_GUIDE_PROMPTS.askMobile
      : loginStep === 'pin'
        ? LOGIN_GUIDE_PROMPTS.askPin
        : loginStep === 'name'
          ? LOGIN_GUIDE_PROMPTS.askName
          : loginStep === 'email'
            ? LOGIN_GUIDE_PROMPTS.askEmail
            : buildOtpSentSpeech(name.trim() || 'User', email.trim());

  const stepPlaceholder =
    loginStep === 'mobile'
      ? 'Type 10-digit number (e.g. 9876543210)'
      : loginStep === 'pin'
        ? 'Type 4-digit PIN (e.g. 1234)'
        : loginStep === 'name'
          ? 'Type your name (e.g. Yash)'
          : loginStep === 'email'
            ? 'Type or say email (e.g. yash at gmail dot com)'
            : 'Type 6-digit Email OTP';

  const stepDisplayHint =
    loginStep === 'mobile'
      ? 'Tap Mic & say your 10-digit mobile number.'
      : loginStep === 'pin'
        ? isExistingUser
          ? 'Registered number found! Enter or say your 4-digit PIN to login.'
          : 'Tap Mic & say your 4-digit PIN.'
        : loginStep === 'name'
          ? 'New account: Tap Mic & say your name.'
          : loginStep === 'email'
            ? hasValidEmail
              ? 'Ready! Click "Send OTP to Email" below.'
              : 'New account: Tap Mic & say your email (e.g. "yash at gmail dot com").'
            : 'Tap Mic & say the 6-digit OTP from your email.';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onClearError();
    if (otpSent) {
      onVerifyOtpAndLogin();
    } else if (isExistingUser) {
      onLoginExisting();
    } else {
      onRequestOtp();
    }
  };

  const handleDigitTap = (digit: string) => {
    onClearError();
    if (activeField === 'otp' && otpSent) {
      if (otpInput.length < 6) onChangeOtpInput(otpInput + digit);
    } else if (activeField === 'mobile') {
      if (mobile.length < 10) onChangeMobile(mobile + digit);
    } else {
      if (pin.length < 4) onChangePin(pin + digit);
    }
  };

  const handleBackspace = () => {
    if (activeField === 'otp' && otpSent) {
      onChangeOtpInput(otpInput.slice(0, -1));
    } else if (activeField === 'mobile') {
      onChangeMobile(mobile.slice(0, -1));
    } else {
      onChangePin(pin.slice(0, -1));
    }
  };

  const handleVoiceTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!voiceText.trim()) return;
    onSubmitVoiceLoginText(voiceText.trim());
    setVoiceText('');
  };

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
        background: 'var(--bg-page)',
      }}
    >
      <div style={{ width: '100%', maxWidth: '540px' }}>
        <header style={{ textAlign: 'center', marginBottom: '20px' }}>
          <div
            style={{
              width: '76px',
              height: '76px',
              borderRadius: '24px',
              background: 'var(--emerald)',
              color: '#FFFFFF',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '12px',
              boxShadow: 'var(--shadow-md)',
            }}
          >
            <Mic size={38} aria-hidden="true" />
          </div>
          <h1 style={{ margin: 0, fontSize: '32px', fontWeight: 800, color: 'var(--text-primary)' }}>
            ArthaVoice
          </h1>
          <p style={{ margin: '6px 0 0', fontSize: '20px', fontWeight: 600, color: 'var(--emerald-dark)' }}>
            Speak your money. In your words.
          </p>
        </header>

        {/* Voice Guide Login Card */}
        <section
          className="card"
          aria-label="Voice Guided Login"
          style={{
            marginBottom: '16px',
            borderColor: isMicMuted && isAssistantMuted ? 'var(--border-color)' : 'var(--emerald)',
            background: isMicMuted && isAssistantMuted ? 'var(--bg-subtle)' : 'var(--emerald-light)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={isMicMuted ? onToggleMicMute : onMicToggle}
              aria-label={
                isMicMuted
                  ? 'Microphone is muted. Tap to unmute.'
                  : isListening
                    ? 'Stop voice login mic'
                    : 'Tap to login by voice'
              }
              aria-pressed={isListening}
              style={{
                width: '78px',
                height: '78px',
                minWidth: '78px',
                borderRadius: '999px',
                border: '3px solid #FFFFFF',
                background: isMicMuted ? '#64748B' : isListening ? 'var(--red)' : 'var(--emerald)',
                color: '#FFFFFF',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: 'var(--shadow-md)',
              }}
            >
              {isMicMuted || isListening ? (
                <MicOff size={34} aria-hidden="true" />
              ) : (
                <Mic size={34} aria-hidden="true" />
              )}
            </button>

            <div style={{ flex: '1 1 200px' }}>
              <div
                style={{
                  fontSize: '20px',
                  fontWeight: 800,
                  color: isMicMuted && isAssistantMuted ? 'var(--text-secondary)' : 'var(--emerald-dark)',
                }}
              >
                {isAssistantMuted && isMicMuted
                  ? 'Assistant & Mic Muted (Manual Mode)'
                  : isAssistantMuted
                    ? 'Assistant Muted (Silent Mode)'
                    : isMicMuted
                      ? 'Mic Muted'
                      : isListening
                        ? 'Sun raha hoon... Boliye'
                        : 'Voice Guide Login (Bolkar Login Karein)'}
              </div>
              <div style={{ fontSize: '16px', fontWeight: 600, marginTop: '4px' }}>
                {isAssistantMuted
                  ? 'Assistant will not speak or interrupt while you enter details manually.'
                  : isMicMuted
                    ? 'Mic is muted. Enter details manually below or tap Unmute Mic.'
                    : isListening && interimTranscript
                      ? `"${interimTranscript}"`
                      : voiceFeedback || stepDisplayHint}
              </div>
              {isListening && !isMicMuted && (
                <div
                  aria-hidden="true"
                  style={{ display: 'flex', alignItems: 'center', gap: '4px', height: '24px', marginTop: '6px' }}
                >
                  {waveformBars.slice(0, 14).map((b, i) => (
                    <span
                      key={i}
                      style={{
                        width: '5px',
                        height: `${Math.round(b * 22)}px`,
                        minHeight: '4px',
                        borderRadius: '999px',
                        background: 'var(--red)',
                      }}
                    />
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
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
                disabled={isSpeaking || isAssistantMuted}
                onClick={() => onSpeakPrompt(currentStepPrompt, !isMicMuted)}
              >
                <Volume2 size={18} aria-hidden="true" />
                Guide Suno
              </button>
            </div>
          </div>

          <form onSubmit={handleVoiceTextSubmit} style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
            <input
              type="text"
              className="input-lg"
              style={{ minHeight: '46px', padding: '6px 12px', fontSize: '16px' }}
              placeholder={stepPlaceholder}
              aria-label="Type voice login input"
              value={voiceText}
              onFocus={onPauseMic}
              onChange={(e) => setVoiceText(e.target.value)}
            />
            <button type="submit" className="btn btn-primary" style={{ minHeight: '46px', padding: '6px 14px' }}>
              <Send size={18} aria-hidden="true" />
              Go
            </button>
          </form>
        </section>

        <section className="card" aria-label="Account & Real Email OTP Verification">
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {!otpSent ? (
              <>
                <div>
                  <label
                    htmlFor="login-mobile"
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, marginBottom: '8px' }}
                  >
                    <Phone size={20} color="#059669" aria-hidden="true" />
                    1. Mobile Number (10 Digits)
                  </label>
                  <input
                    id="login-mobile"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="e.g. 9876543210"
                    className="input-lg"
                    value={mobile}
                    onFocus={() => {
                      onPauseMic();
                      setActiveField('mobile');
                    }}
                    onChange={(e) => {
                      onClearError();
                      onChangeMobile(e.target.value.replace(/\D/g, '').slice(0, 10));
                    }}
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-pin"
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, marginBottom: '8px' }}
                  >
                    <ShieldCheck size={20} color="#059669" aria-hidden="true" />
                    2. 4-Digit PIN
                  </label>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <input
                      id="login-pin"
                      type={showPin ? 'text' : 'password'}
                      inputMode="numeric"
                      maxLength={4}
                      placeholder="4-digit PIN"
                      className="input-lg"
                      value={pin}
                      onFocus={() => {
                        onPauseMic();
                        setActiveField('pin');
                      }}
                      onChange={(e) => {
                        onClearError();
                        onChangePin(e.target.value.replace(/\D/g, '').slice(0, 4));
                      }}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary btn-icon"
                      onClick={() => setShowPin((s) => !s)}
                      aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                    >
                      {showPin ? <EyeOff size={22} /> : <Eye size={22} />}
                    </button>
                  </div>
                </div>

                {mobile.length === 10 && (
                  <div
                    style={{
                      padding: '10px 14px',
                      borderRadius: '12px',
                      background: isExistingUser ? 'var(--emerald-light)' : 'var(--bg-subtle)',
                      border: `1px solid ${isExistingUser ? 'var(--emerald)' : 'var(--border-color)'}`,
                      color: isExistingUser ? 'var(--emerald-dark)' : 'var(--text-secondary)',
                      fontSize: '15px',
                      fontWeight: 700,
                    }}
                  >
                    {isExistingUser
                      ? 'Existing account found — log in directly with your 4-digit PIN (no Name or Email OTP required).'
                      : 'New user — enter PIN, Name, and Email to verify with OTP and create your account.'}
                  </div>
                )}

                {!isExistingUser && (
                  <>
                    <div>
                      <label
                        htmlFor="login-name"
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, marginBottom: '8px' }}
                      >
                        <User size={20} color="#059669" aria-hidden="true" />
                        3. Your Name (Aapka Naam)
                      </label>
                      <input
                        id="login-name"
                        type="text"
                        placeholder="e.g. Yash / Meena"
                        className="input-lg"
                        value={name}
                        onFocus={onPauseMic}
                        onChange={(e) => {
                          onClearError();
                          onChangeName(e.target.value);
                        }}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="login-email"
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, marginBottom: '8px' }}
                      >
                        <Mail size={20} color="#059669" aria-hidden="true" />
                        4. Email Address (For New User OTP)
                      </label>
                      <input
                        id="login-email"
                        type="email"
                        inputMode="email"
                        placeholder="e.g. yash@gmail.com"
                        className="input-lg"
                        value={email}
                        onFocus={onPauseMic}
                        onChange={(e) => {
                          onClearError();
                          onChangeEmail(e.target.value);
                        }}
                      />
                    </div>
                  </>
                )}
              </>
            ) : (
              /* Step 5: Real Email OTP Verification */
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: '14px',
                    background: 'var(--emerald-light)',
                    border: '2px solid var(--emerald)',
                  }}
                >
                  <div style={{ fontWeight: 800, color: 'var(--emerald-dark)', fontSize: '18px' }}>
                    {staticOtpCode ? `Instant Verification OTP (${email})` : `6-Digit OTP Sent to ${email}`}
                  </div>
                  {staticOtpCode ? (
                    <div style={{ marginTop: '8px', fontSize: '17px', fontWeight: 700 }}>
                      Your 6-Digit OTP:{' '}
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '2px 12px',
                          borderRadius: '10px',
                          background: '#FFFFFF',
                          border: '2px solid var(--emerald)',
                          fontSize: '24px',
                          letterSpacing: '0.16em',
                          fontWeight: 800,
                        }}
                      >
                        {staticOtpCode}
                      </span>
                    </div>
                  ) : (
                    <div style={{ marginTop: '4px', fontSize: '16px', fontWeight: 600 }}>
                      Hello <strong>{name}</strong>, please check your email inbox (or spam folder) and enter or speak
                      the 6-digit OTP.
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="login-otp"
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, marginBottom: '8px' }}
                  >
                    <KeyRound size={20} color="#059669" aria-hidden="true" />
                    5. Enter 6-Digit Email OTP
                  </label>
                  <input
                    id="login-otp"
                    type="tel"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="6-digit Email OTP"
                    className="input-lg"
                    style={{ fontSize: '24px', letterSpacing: '0.2em', textAlign: 'center' }}
                    value={otpInput}
                    onFocus={() => {
                      onPauseMic();
                      setActiveField('otp');
                    }}
                    onChange={(e) => {
                      onClearError();
                      onChangeOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                    }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ flex: 1, minHeight: '48px' }}
                    disabled={otpSending}
                    onClick={onResendOtp}
                  >
                    <RefreshCw size={18} aria-hidden="true" />
                    {otpSending ? 'Sending...' : 'Resend Email OTP'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ flex: 1, minHeight: '48px' }}
                    onClick={onCancelOtp}
                  >
                    Change Details
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              className="btn btn-secondary"
              style={{ minHeight: '48px', fontSize: '17px' }}
              onClick={() => {
                if (otpSent) setActiveField('otp');
                setShowKeypad((k) => !k);
              }}
              aria-expanded={showKeypad}
            >
              <Grid3X3 size={20} aria-hidden="true" />
              {showKeypad ? 'Hide Large Number Pad' : 'Use Large Touch Number Pad (Easy Tap)'}
            </button>

            {showKeypad && (
              <div
                style={{
                  background: 'var(--bg-subtle)',
                  padding: '14px',
                  borderRadius: '14px',
                  border: '2px solid var(--border-color)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginBottom: '10px',
                    fontSize: '16px',
                    fontWeight: 700,
                  }}
                >
                  <span>
                    Typing into:{' '}
                    {activeField === 'otp' && otpSent
                      ? '6-Digit Email OTP'
                      : activeField === 'mobile'
                        ? 'Mobile Number'
                        : '4-Digit PIN'}
                  </span>
                  {!otpSent && (
                    <button
                      type="button"
                      onClick={() => setActiveField((f) => (f === 'mobile' ? 'pin' : 'mobile'))}
                      style={{
                        background: '#FFFFFF',
                        border: '2px solid var(--emerald)',
                        color: 'var(--emerald-dark)',
                        borderRadius: '10px',
                        padding: '4px 12px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Switch Field
                    </button>
                  )}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Clear', '0', 'Back'].map((key) => (
                    <button
                      key={key}
                      type="button"
                      className="btn btn-secondary"
                      style={{ minHeight: '56px', fontSize: '22px' }}
                      onClick={() => {
                        if (key === 'Clear') {
                          if (activeField === 'otp' && otpSent) onChangeOtpInput('');
                          else if (activeField === 'mobile') onChangeMobile('');
                          else onChangePin('');
                        } else if (key === 'Back') {
                          handleBackspace();
                        } else {
                          handleDigitTap(key);
                        }
                      }}
                    >
                      {key}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                style={{
                  background: 'var(--red-light)',
                  color: 'var(--red)',
                  border: '2px solid #FCA5A5',
                  borderRadius: '12px',
                  padding: '12px 16px',
                  fontWeight: 700,
                }}
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              disabled={otpSending || otpVerifying}
              style={{ minHeight: '58px', fontSize: '20px' }}
            >
              {otpSent
                ? otpVerifying
                  ? 'Verifying OTP...'
                  : 'Verify Email OTP & Sign Up'
                : isExistingUser
                  ? 'Login with Mobile & PIN'
                  : otpSending
                    ? 'Sending Email OTP...'
                    : 'Send OTP to Email (Sign Up)'}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
