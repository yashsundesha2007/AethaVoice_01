export interface OtpApiResult {
  ok: boolean;
  error?: string;
  staticOtp?: string;
}

const staticOtpStore = new Map<string, string>();
const challengeTokenStore = new Map<string, string>();

function getOtpApiBaseUrl(): string {
  const configured = (import.meta.env.VITE_OTP_API_BASE_URL as string | undefined)?.trim() || '';
  return configured.replace(/\/+$/, '');
}

function buildOtpEndpoint(path: string): string {
  const base = getOtpApiBaseUrl();
  return base ? `${base}${path}` : path;
}

export async function sendEmailOtp(email: string, name: string): Promise<OtpApiResult> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = name.trim() || 'User';
  const hasRemoteApi = Boolean(getOtpApiBaseUrl());

  try {
    const res = await fetch(buildOtpEndpoint('/api/send-email-otp'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, name: cleanName }),
    });

    const contentType = res.headers.get('content-type') || '';
    if (!hasRemoteApi && (res.status === 404 || !contentType.includes('application/json'))) {
      // Running on static hosting (e.g. GitHub Pages) with no backend configured
      const fallbackOtp = String(Math.floor(100000 + Math.random() * 900000));
      staticOtpStore.set(cleanEmail, fallbackOtp);
      challengeTokenStore.delete(cleanEmail);
      return { ok: true, staticOtp: fallbackOtp };
    }

    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      challengeToken?: string;
    };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Could not send Email OTP.' };
    }

    staticOtpStore.delete(cleanEmail);
    if (data.challengeToken) {
      challengeTokenStore.set(cleanEmail, data.challengeToken);
    } else {
      challengeTokenStore.delete(cleanEmail);
    }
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
    const challengeToken = challengeTokenStore.get(cleanEmail);
    const res = await fetch(buildOtpEndpoint('/api/verify-email-otp'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, otp: cleanOtp, challengeToken }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Invalid or expired OTP.' };
    }
    challengeTokenStore.delete(cleanEmail);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Network error while verifying Email OTP.' };
  }
}
