import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  LogOut,
  Mail,
  Mic,
  MicOff,
  Phone,
  Save,
  ShieldCheck,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { INDIAN_SPEECH_LANGUAGES } from '../constants';
import type { SpeechLocale, UserData, UserProfile } from '../types';

interface SettingsTabProps {
  profile: UserProfile;
  userData: UserData;
  voiceGuideEnabled: boolean;
  isMicMuted: boolean;
  isAssistantMuted: boolean;
  recognitionLang: SpeechLocale;
  hasNativeVoice?: boolean;
  nativeVoiceName?: string | null;
  onToggleVoiceGuide: () => void;
  onToggleMicMute: () => void;
  onToggleAssistantMute: () => void;
  onChangeRecognitionLang: (lang: SpeechLocale) => void;
  onUpdateProfile: (updates: {
    name: string;
    email?: string;
    mobile: string;
  }) => { ok: true; profile: UserProfile } | { ok: false; error: string };
  onChangePin: (
    currentPin: string,
    newPin: string,
  ) => { ok: true; profile: UserProfile } | { ok: false; error: string };
  onLogout: () => void;
}

export function SettingsTab({
  profile,
  userData,
  voiceGuideEnabled,
  isMicMuted,
  isAssistantMuted,
  recognitionLang,
  hasNativeVoice = false,
  nativeVoiceName = null,
  onToggleVoiceGuide,
  onToggleMicMute,
  onToggleAssistantMute,
  onChangeRecognitionLang,
  onUpdateProfile,
  onChangePin,
  onLogout,
}: SettingsTabProps) {
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email ?? '');
  const [mobile, setMobile] = useState(profile.mobile);
  const [profileMsg, setProfileMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPins, setShowPins] = useState(false);
  const [pinMsg, setPinMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const memberSince = (() => {
    try {
      return new Date(profile.createdAt).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return profile.createdAt;
    }
  })();

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    const res = onUpdateProfile({
      name: name.trim(),
      email: email.trim() || undefined,
      mobile: mobile.replace(/\D/g, ''),
    });
    if (res.ok) {
      setName(res.profile.name);
      setEmail(res.profile.email ?? '');
      setMobile(res.profile.mobile);
      setProfileMsg({ kind: 'ok', text: 'Profile updated successfully!' });
    } else {
      setProfileMsg({ kind: 'err', text: res.error });
    }
  };

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    setPinMsg(null);
    const cleanCurrent = currentPin.replace(/\D/g, '');
    const cleanNew = newPin.replace(/\D/g, '');
    const cleanConfirm = confirmPin.replace(/\D/g, '');

    if (cleanNew.length !== 4) {
      setPinMsg({ kind: 'err', text: 'New PIN must be 4 digits.' });
      return;
    }
    if (cleanNew !== cleanConfirm) {
      setPinMsg({ kind: 'err', text: 'New PIN and Confirm PIN do not match.' });
      return;
    }

    const res = onChangePin(cleanCurrent, cleanNew);
    if (res.ok) {
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
      setPinMsg({ kind: 'ok', text: '4-Digit PIN changed successfully!' });
    } else {
      setPinMsg({ kind: 'err', text: res.error });
    }
  };

  const handleDownloadBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      profile: {
        id: profile.id,
        name: profile.name,
        mobile: profile.mobile,
        email: profile.email ?? null,
        createdAt: profile.createdAt,
      },
      data: userData,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `arthavoice-backup-${profile.mobile}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Account Summary Card */}
      <section className="card" aria-label="Account Profile Overview">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '70px',
                height: '70px',
                borderRadius: '999px',
                border: '3px solid var(--gold)',
                overflow: 'hidden',
                background: '#050910',
                flexShrink: 0,
                boxShadow: '0 0 16px rgba(245, 196, 81, 0.25)',
              }}
            >
              <img
                src="./arthavoice-logo.jpg"
                alt="ArthaVoice Profile"
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '24px', fontWeight: 800, color: 'var(--text-primary)' }}>
                {profile.name}
              </h2>
              <div style={{ fontSize: '15px', color: 'var(--gold)', fontWeight: 700, marginTop: '2px' }}>
                Mobile: {profile.mobile} {profile.email ? `• ${profile.email}` : ''}
              </div>
              <div style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 600, marginTop: '4px' }}>
                Account ID: {profile.id} • Member since {memberSince}
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <div
              style={{
                padding: '10px 14px',
                borderRadius: '12px',
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border-color)',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--emerald-dark)' }}>
                {userData.transactions.length}
              </div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                Entries
              </div>
            </div>
            <div
              style={{
                padding: '10px 14px',
                borderRadius: '12px',
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border-color)',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--gold)' }}>
                {Object.keys(userData.budgets).length}
              </div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                Budgets
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Edit Profile Attributes */}
      <section className="card" aria-label="Edit Profile Details">
        <div style={{ marginBottom: '16px' }}>
          <h3 style={{ margin: 0, fontSize: '22px', fontWeight: 800 }}>
            Profile Details (Naam, Email & Mobile)
          </h3>
          <div style={{ fontSize: '15px', color: 'var(--text-secondary)', fontWeight: 600, marginTop: '4px' }}>
            Update your name, email address for OTP/reset, or registered mobile number.
          </div>
        </div>

        <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label
              htmlFor="settings-name"
              style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, marginBottom: '8px' }}
            >
              <User size={20} color="#34D399" aria-hidden="true" />
              Full Name (Aapka Naam)
            </label>
            <input
              id="settings-name"
              type="text"
              className="input-lg"
              placeholder="e.g. Yash Sundesha"
              value={name}
              onChange={(e) => {
                setProfileMsg(null);
                setName(e.target.value);
              }}
            />
          </div>

          <div>
            <label
              htmlFor="settings-email"
              style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, marginBottom: '8px' }}
            >
              <Mail size={20} color="#38BDF8" aria-hidden="true" />
              Email Address (For OTP & Forgot PIN)
            </label>
            <input
              id="settings-email"
              type="email"
              inputMode="email"
              className="input-lg"
              placeholder="e.g. yash@gmail.com"
              value={email}
              onChange={(e) => {
                setProfileMsg(null);
                setEmail(e.target.value);
              }}
            />
          </div>

          <div>
            <label
              htmlFor="settings-mobile"
              style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, marginBottom: '8px' }}
            >
              <Phone size={20} color="#F5C451" aria-hidden="true" />
              Registered Mobile Number (10 Digits)
            </label>
            <input
              id="settings-mobile"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              className="input-lg"
              placeholder="10-digit mobile number"
              value={mobile}
              onChange={(e) => {
                setProfileMsg(null);
                setMobile(e.target.value.replace(/\D/g, '').slice(0, 10));
              }}
            />
          </div>

          {profileMsg && (
            <div
              role={profileMsg.kind === 'err' ? 'alert' : 'status'}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '12px 16px',
                borderRadius: '12px',
                background: profileMsg.kind === 'ok' ? 'var(--emerald-light)' : 'var(--red-light)',
                border: `2px solid ${profileMsg.kind === 'ok' ? 'var(--emerald)' : 'var(--red)'}`,
                color: profileMsg.kind === 'ok' ? 'var(--emerald-dark)' : 'var(--red)',
                fontWeight: 700,
              }}
            >
              {profileMsg.kind === 'ok' && <CheckCircle2 size={20} aria-hidden="true" />}
              <span>{profileMsg.text}</span>
            </div>
          )}

          <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
            <Save size={20} aria-hidden="true" />
            Save Profile Changes
          </button>
        </form>
      </section>

      {/* Change Password / 4-Digit PIN Card */}
      <section className="card" aria-label="Change Password or 4-Digit PIN">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
            marginBottom: '16px',
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: '22px', fontWeight: 800 }}>
              Change PIN / Password (Security)
            </h3>
            <div style={{ fontSize: '15px', color: 'var(--text-secondary)', fontWeight: 600, marginTop: '4px' }}>
              Verify your current 4-digit PIN to set a new 4-digit login PIN.
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ minHeight: '44px', padding: '6px 14px', fontSize: '15px' }}
            onClick={() => setShowPins((s) => !s)}
          >
            {showPins ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            {showPins ? 'Hide PINs' : 'Show PINs'}
          </button>
        </div>

        <form onSubmit={handleSavePin} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label
              htmlFor="settings-current-pin"
              style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, marginBottom: '8px' }}
            >
              <KeyRound size={20} color="#F5C451" aria-hidden="true" />
              Current 4-Digit PIN
            </label>
            <input
              id="settings-current-pin"
              type={showPins ? 'text' : 'password'}
              inputMode="numeric"
              maxLength={4}
              className="input-lg"
              placeholder="Enter current 4-digit PIN"
              value={currentPin}
              onChange={(e) => {
                setPinMsg(null);
                setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 4));
              }}
            />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: '12px',
            }}
          >
            <div>
              <label
                htmlFor="settings-new-pin"
                style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, marginBottom: '8px' }}
              >
                <ShieldCheck size={20} color="#34D399" aria-hidden="true" />
                New 4-Digit PIN
              </label>
              <input
                id="settings-new-pin"
                type={showPins ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={4}
                className="input-lg"
                placeholder="New 4-digit PIN"
                value={newPin}
                onChange={(e) => {
                  setPinMsg(null);
                  setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                }}
              />
            </div>

            <div>
              <label
                htmlFor="settings-confirm-pin"
                style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, marginBottom: '8px' }}
              >
                <ShieldCheck size={20} color="#38BDF8" aria-hidden="true" />
                Confirm New 4-Digit PIN
              </label>
              <input
                id="settings-confirm-pin"
                type={showPins ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={4}
                className="input-lg"
                placeholder="Re-enter new PIN"
                value={confirmPin}
                onChange={(e) => {
                  setPinMsg(null);
                  setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                }}
              />
            </div>
          </div>

          {pinMsg && (
            <div
              role={pinMsg.kind === 'err' ? 'alert' : 'status'}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '12px 16px',
                borderRadius: '12px',
                background: pinMsg.kind === 'ok' ? 'var(--emerald-light)' : 'var(--red-light)',
                border: `2px solid ${pinMsg.kind === 'ok' ? 'var(--emerald)' : 'var(--red)'}`,
                color: pinMsg.kind === 'ok' ? 'var(--emerald-dark)' : 'var(--red)',
                fontWeight: 700,
              }}
            >
              {pinMsg.kind === 'ok' && <CheckCircle2 size={20} aria-hidden="true" />}
              <span>{pinMsg.text}</span>
            </div>
          )}

          <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
            <ShieldCheck size={20} aria-hidden="true" />
            Change PIN (Password)
          </button>
        </form>
      </section>

      {/* Voice Preferences & Account Actions */}
      <section className="card" aria-label="Voice Preferences and Data Controls">
        <h3 style={{ margin: '0 0 14px', fontSize: '22px', fontWeight: 800 }}>
          Voice &amp; App Preferences
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            <button
              type="button"
              className={`btn ${voiceGuideEnabled ? 'btn-primary' : 'btn-secondary'}`}
              onClick={onToggleVoiceGuide}
              aria-pressed={voiceGuideEnabled}
            >
              <Volume2 size={18} aria-hidden="true" />
              Voice Guide: {voiceGuideEnabled ? 'ON (Chalu)' : 'OFF (Band)'}
            </button>

            <button
              type="button"
              className={`btn ${isAssistantMuted ? 'btn-danger' : 'btn-secondary'}`}
              onClick={onToggleAssistantMute}
              aria-pressed={isAssistantMuted}
            >
              <VolumeX size={18} aria-hidden="true" />
              {isAssistantMuted ? 'Unmute Assistant' : 'Mute Assistant'}
            </button>

            <button
              type="button"
              className={`btn ${isMicMuted ? 'btn-danger' : 'btn-secondary'}`}
              onClick={onToggleMicMute}
              aria-pressed={isMicMuted}
            >
              {isMicMuted ? <MicOff size={18} aria-hidden="true" /> : <Mic size={18} aria-hidden="true" />}
              {isMicMuted ? 'Unmute Mic' : 'Mute Mic'}
            </button>
          </div>

          <div
            style={{
              padding: '14px',
              borderRadius: '14px',
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-color)',
            }}
          >
            <label
              htmlFor="settings-speech-lang"
              style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, marginBottom: '6px' }}
            >
              <Globe size={20} color="#38BDF8" aria-hidden="true" />
              Mic &amp; Voice Language (Multiple Indian Languages)
            </label>
            <div style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 600, marginBottom: '10px' }}>
              Sets Chrome speech recognition accent &amp; assistant voice for your preferred Indian language.
            </div>
            <select
              id="settings-speech-lang"
              className="input-lg"
              value={recognitionLang}
              onChange={(e) => onChangeRecognitionLang(e.target.value as SpeechLocale)}
            >
              {INDIAN_SPEECH_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label} ({lang.code})
                </option>
              ))}
            </select>
            <div style={{ fontSize: '13px', color: hasNativeVoice ? 'var(--emerald-dark)' : 'var(--gold)', fontWeight: 700, marginTop: '8px' }}>
              {hasNativeVoice && nativeVoiceName
                ? `Voice Playback: Native browser voice active (${nativeVoiceName})`
                : 'Voice Playback: Phonetic Indian fallback active (Chrome on desktop has no native regional voice for this script; native script is shown and spoken phonetically)'}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '10px',
              paddingTop: '12px',
              borderTop: '1px solid var(--border-color)',
            }}
          >
            <button type="button" className="btn btn-secondary" onClick={handleDownloadBackup}>
              <Download size={18} aria-hidden="true" />
              Export My Data (JSON Backup)
            </button>

            <button type="button" className="btn btn-danger" onClick={onLogout}>
              <LogOut size={18} aria-hidden="true" />
              Logout from Account
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
