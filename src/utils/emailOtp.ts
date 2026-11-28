export interface OtpApiResult {
  ok: boolean;
  error?: string;
}

export async function sendEmailOtp(email: string, name: string): Promise<OtpApiResult> {
  try {
    const res = await fetch('/api/send-email-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), name: name.trim() }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Could not send Email OTP.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Network error while sending Email OTP.' };
  }
}

export async function verifyEmailOtp(email: string, otp: string): Promise<OtpApiResult> {
  try {
    const res = await fetch('/api/verify-email-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), otp: otp.replace(/\D/g, '') }),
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
