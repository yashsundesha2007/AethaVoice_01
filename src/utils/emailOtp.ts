export interface OtpApiResult {
  ok: boolean;
  error?: string;
  staticOtp?: string;
}

const staticOtpStore = new Map<string, string>();

export async function sendEmailOtp(email: string, name: string): Promise<OtpApiResult> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = name.trim() || 'User';

  try {
    const res = await fetch('/api/send-email-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, name: cleanName }),
    });

    const contentType = res.headers.get('content-type') || '';
    if (res.status === 404 || !contentType.includes('application/json')) {
      // Running on static hosting (e.g. GitHub Pages) with no Node backend
      const fallbackOtp = String(Math.floor(100000 + Math.random() * 900000));
      staticOtpStore.set(cleanEmail, fallbackOtp);
      return { ok: true, staticOtp: fallbackOtp };
    }

    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Could not send Email OTP.' };
    }
    staticOtpStore.delete(cleanEmail);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Network error while sending Email OTP.' };
  }
}

export async function verifyEmailOtp(email: string, otp: string): Promise<OtpApiResult> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanOtp = otp.replace(/\D/g, '');

  const staticExpected = staticOtpStore.get(cleanEmail);
  if (staticExpected) {
    if (cleanOtp === staticExpected) {
      staticOtpStore.delete(cleanEmail);
      return { ok: true };
    }
    return { ok: false, error: 'Galat OTP hai. Kripya sahi 6-digit OTP dalein.' };
  }

  try {
    const res = await fetch('/api/verify-email-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, otp: cleanOtp }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Invalid or expired OTP.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Network error while verifying Email OTP.' };
  }
}
