import { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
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
  forgotMode: boolean;
  forgotEmail: string;
  forgotOtpInput: string;
  forgotOtpSent: boolean;
  forgotNewPin: string;
  forgotConfirmPin: string;
  forgotSuccessMsg: string | null;
  maskedRegisteredEmail: string | null;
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
  onChangeForgotEmail: (val: string) => void;
  onChangeForgotOtpInput: (val: string) => void;
  onChangeForgotNewPin: (val: string) => void;
  onChangeForgotConfirmPin: (val: string) => void;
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
  onOpenForgotPin: () => void;
  onCloseForgotPin: () => void;
  onRequestForgotOtp: () => void;
  onResendForgotOtp: () => void;
  onResetPinWithOtp: () => void;
  onCancelForgotOtp: () => void;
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
  forgotMode,
  forgotEmail,
  forgotOtpInput,
  forgotOtpSent,
  forgotNewPin,
  forgotConfirmPin,
  forgotSuccessMsg,
  maskedRegisteredEmail,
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
  onChangeForgotEmail,
  onChangeForgotOtpInput,
  onChangeForgotNewPin,
  onChangeForgotConfirmPin,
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
  onOpenForgotPin,
  onCloseForgotPin,
  onRequestForgotOtp,
  onResendForgotOtp,
  onResetPinWithOtp,
  onCancelForgotOtp,
}: LoginScreenProps) {
  const [showPin, setShowPin] = useState(false);
  const [showNewPin, setShowNewPin] = useState(false);
  const [showKeypad, setShowKeypad] = useState(false);
  const [activeField, setActiveField] = useState<
    'mobile' | 'pin' | 'otp' | 'forgot-otp' | 'new-pin' | 'confirm-pin'
  >('mobile');
  const [voiceText, setVoiceText] = useState('');

  const hasValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());

  const loginStep: 'mobile' | 'pin' | 'name' | 'email' | 'otp' | 'new_pin' = forgotMode
    ? mobile.length < 10
      ? 'mobile'
      : !forgotOtpSent
        ? 'email'
        : forgotOtpInput.length < 6
          ? 'otp'
          : 'new_pin'
    : otpSent
      ? 'otp'
      : mobile.length < 10
        ? 'mobile'
        : pin.length < 4 || isExistingUser
          ? 'pin'
          : name.trim().length < 2
            ? 'name'
            : 'email';

  const currentStepPrompt = forgotMode
    ? loginStep === 'mobile'
      ? LOGIN_GUIDE_PROMPTS.askForgotMobile
      : loginStep === 'email'
        ? LOGIN_GUIDE_PROMPTS.askForgotEmail
        : loginStep === 'otp'
          ? LOGIN_GUIDE_PROMPTS.askForgotOtp
          : LOGIN_GUIDE_PROMPTS.askNewPin
    : loginStep === 'mobile'
      ? LOGIN_GUIDE_PROMPTS.askMobile
      : loginStep === 'pin'
        ? LOGIN_GUIDE_PROMPTS.askPin
        : loginStep === 'name'
          ? LOGIN_GUIDE_PROMPTS.askName
          : loginStep === 'email'
            ? LOGIN_GUIDE_PROMPTS.askEmail
            : buildOtpSentSpeech(name.trim() || 'User', email.trim());

  const stepPlaceholder = forgotMode
    ? loginStep === 'mobile'
      ? 'Registered 10-digit mobile (e.g. 9876543210)'
      : loginStep === 'email'
        ? 'Registered email (e.g. yash at gmail dot com)'
        : loginStep === 'otp'
          ? 'Type 6-digit Email OTP'
          : 'Type new 4-digit PIN (e.g. 4321)'
    : loginStep === 'mobile'
      ? 'Type 10-digit number (e.g. 9876543210)'
      : loginStep === 'pin'
        ? 'Type 4-digit PIN (e.g. 1234)'
        : loginStep === 'name'
          ? 'Type your name (e.g. Yash)'
          : loginStep === 'email'
            ? 'Type or say email (e.g. yash at gmail dot com)'
            : 'Type 6-digit Email OTP';

  const stepDisplayHint = forgotMode
    ? loginStep === 'mobile'
      ? 'Forgot PIN: Enter or say your registered 10-digit mobile number.'
      : loginStep === 'email'
        ? 'Forgot PIN: Enter or say your registered email to receive OTP.'
        : loginStep === 'otp'
          ? 'Forgot PIN: Enter or say the 6-digit OTP from your email.'
          : 'Forgot PIN: Enter or say your new 4-digit PIN.'
    : loginStep === 'mobile'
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
    if (forgotMode) {
      if (forgotOtpSent) {
        onResetPinWithOtp();
      } else {
        onRequestForgotOtp();
      }
      return;
    }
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
    if (forgotMode) {
      if (forgotOtpSent) {
        if (activeField === 'new-pin') {
          if (forgotNewPin.length < 4) onChangeForgotNewPin(forgotNewPin + digit);
        } else if (activeField === 'confirm-pin') {
          if (forgotConfirmPin.length < 4) onChangeForgotConfirmPin(forgotConfirmPin + digit);
        } else if (forgotOtpInput.length < 6) {
          onChangeForgotOtpInput(forgotOtpInput + digit);
        }
      } else if (mobile.length < 10) {
        onChangeMobile(mobile + digit);
      }
      return;
    }
    if (activeField === 'otp' && otpSent) {
      if (otpInput.length < 6) onChangeOtpInput(otpInput + digit);
    } else if (activeField === 'mobile') {
      if (mobile.length < 10) onChangeMobile(mobile + digit);
    } else {
      if (pin.length < 4) onChangePin(pin + digit);
    }
  };

  const handleBackspace = () => {
    if (forgotMode) {
      if (forgotOtpSent) {
        if (activeField === 'new-pin') {
          onChangeForgotNewPin(forgotNewPin.slice(0, -1));
        } else if (activeField === 'confirm-pin') {
          onChangeForgotConfirmPin(forgotConfirmPin.slice(0, -1));
        } else {
          onChangeForgotOtpInput(forgotOtpInput.slice(0, -1));
        }
      } else {
        onChangeMobile(mobile.slice(0, -1));
      }
      return;
    }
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
        background: 'transparent',
      }}
    >
      <div style={{ width: '100%', maxWidth: '540px' }}>
        <header style={{ textAlign: 'center', marginBottom: '20px' }}>
          <div
            style={{
              width: '104px',
              height: '104px',
              borderRadius: '999px',
              border: '3px solid var(--gold)',
              overflow: 'hidden',
              background: '#050910',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '12px',
              boxShadow: '0 0 26px rgba(245, 196, 81, 0.32), var(--shadow-md)',
            }}
          >
            <img
              src="./arthavoice-logo.jpg"
              alt="ArthaVoice Logo"
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          </div>
          <h1 style={{ margin: 0, fontSize: '34px', fontWeight: 800, color: 'var(--text-primary)' }}>
            ArthaVoice
          </h1>
          <p style={{ margin: '6px 0 0', fontSize: '20px', fontWeight: 700, color: 'var(--gold)' }}>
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
            background:
              isMicMuted && isAssistantMuted
                ? 'var(--bg-subtle)'
                : 'linear-gradient(135deg, rgba(2, 132, 199, 0.14) 0%, rgba(16, 185, 129, 0.14) 100%)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <button
              type="button"
              data-mic-control="true"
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
                border: '3px solid var(--gold)',
                background: isMicMuted
                  ? '#475569'
                  : isListening
                    ? 'var(--red-solid)'
                    : 'var(--brand-gradient)',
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
            {forgotSuccessMsg && !forgotMode && (
              <div
                role="status"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '12px 16px',
                  borderRadius: '12px',
                  background: 'var(--emerald-light)',
                  border: '2px solid var(--emerald)',
                  color: 'var(--emerald-dark)',
                  fontWeight: 700,
                }}
              >
                <CheckCircle2 size={20} aria-hidden="true" />
                <span>{forgotSuccessMsg}</span>
              </div>
            )}

            {forgotMode ? (
              <>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    flexWrap: 'wrap',
                    paddingBottom: '10px',
                    borderBottom: '1px solid var(--border-color)',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>
                      Forgot PIN / Change PIN
                    </div>
                    <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                      Verify via Email OTP to set a new 4-digit PIN
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ minHeight: '42px', padding: '6px 12px', fontSize: '14px' }}
                    onClick={onCloseForgotPin}
                  >
                    <ArrowLeft size={16} aria-hidden="true" />
                    Back to Login
                  </button>
                </div>

                {!forgotOtpSent ? (
                  <>
                    <div>
                      <label
                        htmlFor="forgot-mobile"
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, marginBottom: '8px' }}
                      >
                        <Phone size={20} color="#34D399" aria-hidden="true" />
                        1. Registered Mobile Number (10 Digits)
                      </label>
                      <input
                        id="forgot-mobile"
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

                    {mobile.length === 10 && (
                      <div
                        style={{
                          padding: '10px 14px',
                          borderRadius: '12px',
                          background: isExistingUser ? 'var(--emerald-light)' : 'var(--red-light)',
                          border: `1px solid ${isExistingUser ? 'var(--emerald)' : '#FCA5A5'}`,
                          color: isExistingUser ? 'var(--emerald-dark)' : 'var(--red)',
                          fontSize: '14px',
                          fontWeight: 700,
                        }}
                      >
                        {isExistingUser
                          ? maskedRegisteredEmail
                            ? `Account found! Registered email hint: ${maskedRegisteredEmail}`
                            : 'Account found! Enter your email below to verify with OTP and set a new PIN.'
                          : 'No account found with this mobile number. Go Back to Login to Sign Up.'}
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="forgot-email"
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, marginBottom: '8px' }}
                      >
                        <Mail size={20} color="#34D399" aria-hidden="true" />
                        2. Registered Email Address (For Verification OTP)
                      </label>
                      <input
                        id="forgot-email"
                        type="email"
                        inputMode="email"
                        placeholder={maskedRegisteredEmail ? `Enter ${maskedRegisteredEmail}` : 'e.g. yash@gmail.com'}
                        className="input-lg"
                        value={forgotEmail}
                        onFocus={onPauseMic}
                        onChange={(e) => {
                          onClearError();
                          onChangeForgotEmail(e.target.value);
                        }}
                      />
                    </div>
                  </>
                ) : (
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
                        {staticOtpCode
                          ? `Instant PIN Reset OTP (${forgotEmail})`
                          : `6-Digit Reset OTP Sent to ${forgotEmail}`}
                      </div>
                      <div style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 600, marginTop: '4px' }}>
                        {staticOtpCode
                          ? 'Static hosting demo mode: use the verification code below to reset your PIN.'
                          : 'Check your email inbox (or spam) and enter the 6-digit code along with your new 4-digit PIN.'}
                      </div>
                      {staticOtpCode && (
                        <div
                          style={{
                            marginTop: '10px',
                            padding: '8px 12px',
                            borderRadius: '10px',
                            background: 'var(--bg-card)',
                            border: '2px dashed var(--emerald)',
                            display: 'inline-block',
                            fontSize: '20px',
                            fontWeight: 800,
                            letterSpacing: '4px',
                            color: 'var(--emerald-dark)',
                          }}
                        >
                          OTP: {staticOtpCode}
                        </div>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="forgot-otp-input"
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, marginBottom: '8px' }}
                      >
                        <KeyRound size={20} color="#34D399" aria-hidden="true" />
                        1. Enter 6-Digit Email OTP
                      </label>
                      <input
                        id="forgot-otp-input"
                        type="tel"
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="6-digit OTP (e.g. 482910)"
                        className="input-lg"
                        style={{ letterSpacing: '4px', fontWeight: 800, textAlign: 'center', fontSize: '24px' }}
                        value={forgotOtpInput}
                        onFocus={() => {
                          onPauseMic();
                          setActiveField('forgot-otp');
                        }}
                        onChange={(e) => {
                          onClearError();
                          onChangeForgotOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                        }}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="forgot-new-pin"
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, marginBottom: '8px' }}
                      >
                        <ShieldCheck size={20} color="#34D399" aria-hidden="true" />
                        2. New 4-Digit PIN
                      </label>
                      <div style={{ display: 'flex', gap: '10px' }}>
                        <input
                          id="forgot-new-pin"
                          type={showNewPin ? 'text' : 'password'}
                          inputMode="numeric"
                          maxLength={4}
                          placeholder="New 4-digit PIN"
                          className="input-lg"
                          value={forgotNewPin}
                          onFocus={() => {
                            onPauseMic();
                            setActiveField('new-pin');
                          }}
                          onChange={(e) => {
                            onClearError();
                            onChangeForgotNewPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                          }}
                        />
                        <button
                          type="button"
                          className="btn btn-secondary btn-icon"
                          onClick={() => setShowNewPin((s) => !s)}
                          aria-label={showNewPin ? 'Hide New PIN' : 'Show New PIN'}
                        >
                          {showNewPin ? <EyeOff size={22} /> : <Eye size={22} />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="forgot-confirm-pin"
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, marginBottom: '8px' }}
                      >
                        <ShieldCheck size={20} color="#34D399" aria-hidden="true" />
                        3. Confirm New 4-Digit PIN
                      </label>
                      <input
                        id="forgot-confirm-pin"
                        type={showNewPin ? 'text' : 'password'}
                        inputMode="numeric"
                        maxLength={4}
                        placeholder="Re-enter 4-digit PIN"
                        className="input-lg"
                        value={forgotConfirmPin}
                        onFocus={() => {
                          onPauseMic();
                          setActiveField('confirm-pin');
                        }}
                        onChange={(e) => {
                          onClearError();
                          onChangeForgotConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                        }}
                      />
                    </div>

                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ flex: 1, minHeight: '46px', fontSize: '15px' }}
                        disabled={otpSending}
                        onClick={onResendForgotOtp}
                      >
                        <RefreshCw size={17} aria-hidden="true" />
                        {otpSending ? 'Sending...' : 'Resend OTP'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ flex: 1, minHeight: '46px', fontSize: '15px' }}
                        onClick={onCancelForgotOtp}
                      >
                        Change Email
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : !otpSent ? (
              <>
                <div>
                  <label
                    htmlFor="login-mobile"
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, marginBottom: '8px' }}
                  >
                    <Phone size={20} color="#34D399" aria-hidden="true" />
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
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      marginBottom: '8px',
                    }}
                  >
                    <label
                      htmlFor="login-pin"
                      style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}
                    >
                      <ShieldCheck size={20} color="#34D399" aria-hidden="true" />
                      2. 4-Digit PIN
                    </label>
                    {isExistingUser && (
                      <button
                        type="button"
                        onClick={onOpenForgotPin}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          padding: '4px 6px',
                          color: 'var(--emerald-dark)',
                          fontWeight: 800,
                          fontSize: '14px',
                          textDecoration: 'underline',
                          cursor: 'pointer',
                        }}
                      >
                        Forgot PIN? (PIN Bhool Gaye?)
                      </button>
                    )}
                  </div>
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
                        <User size={20} color="#34D399" aria-hidden="true" />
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
                        <Mail size={20} color="#34D399" aria-hidden="true" />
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
                          background: 'var(--bg-card)',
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
                    <KeyRound size={20} color="#34D399" aria-hidden="true" />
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
                if (forgotMode) {
                  setActiveField(forgotOtpSent ? 'forgot-otp' : 'mobile');
                } else if (otpSent) {
                  setActiveField('otp');
                }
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
                    {forgotMode
                      ? forgotOtpSent
                        ? activeField === 'new-pin'
                          ? 'New 4-Digit PIN'
                          : activeField === 'confirm-pin'
                            ? 'Confirm New PIN'
                            : '6-Digit Email OTP'
                        : 'Registered Mobile'
                      : activeField === 'otp' && otpSent
                        ? '6-Digit Email OTP'
                        : activeField === 'mobile'
                          ? 'Mobile Number'
                          : '4-Digit PIN'}
                  </span>
                  {forgotMode && forgotOtpSent && (
                    <button
                      type="button"
                      onClick={() =>
                        setActiveField((f) =>
                          f === 'forgot-otp'
                            ? 'new-pin'
                            : f === 'new-pin'
                              ? 'confirm-pin'
                              : 'forgot-otp',
                        )
                      }
                      style={{
                        background: 'var(--bg-card)',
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
                  {!forgotMode && !otpSent && (
                    <button
                      type="button"
                      onClick={() => setActiveField((f) => (f === 'mobile' ? 'pin' : 'mobile'))}
                      style={{
                        background: 'var(--bg-card)',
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
                          if (forgotMode) {
                            if (forgotOtpSent) {
                              if (activeField === 'new-pin') onChangeForgotNewPin('');
                              else if (activeField === 'confirm-pin') onChangeForgotConfirmPin('');
                              else onChangeForgotOtpInput('');
                            } else {
                              onChangeMobile('');
                            }
                          } else if (activeField === 'otp' && otpSent) {
                            onChangeOtpInput('');
                          } else if (activeField === 'mobile') {
                            onChangeMobile('');
                          } else {
                            onChangePin('');
                          }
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
              {forgotMode
                ? forgotOtpSent
                  ? otpVerifying
                    ? 'Verifying OTP & Changing PIN...'
                    : 'Verify Email & Change PIN'
                  : otpSending
                    ? 'Sending Email OTP...'
                    : 'Send OTP to Email (Reset PIN)'
                : otpSent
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
