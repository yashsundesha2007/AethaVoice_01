import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import nodemailer from 'nodemailer';

const OTP_TTL_MS = 5 * 60 * 1000;

interface OtpRecord {
  otp: string;
  expiresAt: number;
}

const memoryOtpStore = new Map<string, OtpRecord>();

export type NodeEnvMap = Record<string, string | undefined>;

export interface JsonHttpRequest extends IncomingMessage {
  body?: unknown;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function applyCorsHeaders(req: IncomingMessage, res: ServerResponse): void {
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin : '*';
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export function sendJson(res: ServerResponse, status: number, payload: Record<string, unknown>): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export function readRequestJson(req: JsonHttpRequest): Promise<Record<string, unknown>> {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'object') {
      return Promise.resolve(req.body as Record<string, unknown>);
    }
    if (typeof req.body === 'string') {
      if (!req.body.trim()) return Promise.resolve({});
      try {
        return Promise.resolve(JSON.parse(req.body) as Record<string, unknown>);
      } catch {
        return Promise.reject(new Error('Invalid JSON body'));
      }
    }
  }

  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk: Buffer | string) => {
      raw += typeof chunk === 'string' ? chunk : chunk.toString('utf8');
      if (raw.length > 32 * 1024) {
        reject(new Error('Request body too large'));
      }
    });
    req.on('end', () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw) as Record<string, unknown>);
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function getSmtpConfig(env: NodeEnvMap): {
  smtpUser: string;
  smtpPass: string;
  hmacSecret: string;
} | null {
  const smtpUser = env.SMTP_USER?.trim() || '';
  const smtpPass = env.SMTP_PASS?.replace(/\s+/g, '').trim() || '';
  if (!smtpUser || !smtpPass) return null;
  const hmacSecret = env.OTP_SECRET?.trim() || `${smtpUser}:${smtpPass}`;
  return { smtpUser, smtpPass, hmacSecret };
}

function signChallengeToken(
  email: string,
  otp: string,
  expiresAt: number,
  hmacSecret: string,
): string {
  const hmac = crypto
    .createHmac('sha256', hmacSecret)
    .update(`${email}:${otp}:${expiresAt}`)
    .digest('hex');
  return `${expiresAt}.${hmac}`;
}

function verifyChallengeToken(
  email: string,
  otp: string,
  challengeToken: string,
  hmacSecret: string,
): 'valid' | 'expired' | 'invalid' {
  const dotIdx = challengeToken.indexOf('.');
  if (dotIdx <= 0) return 'invalid';

  const expiresAt = Number(challengeToken.slice(0, dotIdx));
  const receivedHex = challengeToken.slice(dotIdx + 1);
  if (!Number.isFinite(expiresAt) || !receivedHex) return 'invalid';
  if (Date.now() > expiresAt) return 'expired';

  const expectedHex = crypto
    .createHmac('sha256', hmacSecret)
    .update(`${email}:${otp}:${expiresAt}`)
    .digest('hex');

  const a = Buffer.from(receivedHex, 'utf8');
  const b = Buffer.from(expectedHex, 'utf8');
  if (a.length !== b.length) return 'invalid';
  return crypto.timingSafeEqual(a, b) ? 'valid' : 'invalid';
}

export async function sendOtpChallenge(params: {
  email: string;
  name: string;
  env: NodeEnvMap;
}): Promise<{ status: number; payload: Record<string, unknown> }> {
  const email = params.email.trim().toLowerCase();
  const name = params.name.trim() || 'User';

  if (!isValidEmail(email)) {
    return {
      status: 400,
      payload: { ok: false, error: 'Kripya sahi email address dalein (Enter a valid email).' },
    };
  }

  const smtp = getSmtpConfig(params.env);
  if (!smtp) {
    return {
      status: 503,
      payload: {
        ok: false,
        needsSmtpConfig: true,
        error:
          'Email OTP service is not configured yet. Add SMTP_USER (your Gmail) and SMTP_PASS (Gmail App Password) to .env or your server environment variables.',
      },
    };
  }

  const otp = String(crypto.randomInt(100000, 1000000));
  const expiresAt = Date.now() + OTP_TTL_MS;
  memoryOtpStore.set(email, { otp, expiresAt });
  const challengeToken = signChallengeToken(email, otp, expiresAt, smtp.hmacSecret);
  const safeHtmlName = escapeHtml(name);

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: smtp.smtpUser,
      pass: smtp.smtpPass,
    },
  });

  await transporter.sendMail({
    from: `"ArthaVoice" <${smtp.smtpUser}>`,
    to: email,
    subject: `ArthaVoice Verification OTP: ${otp}`,
    text: `Namaste ${name},\n\nYour ArthaVoice 6-digit verification OTP is: ${otp}\n\nThis code is valid for 5 minutes.\n\n— ArthaVoice: Speak your money. In your words.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 20px; border: 2px solid #059669; border-radius: 14px;">
        <h2 style="color: #059669; margin-top: 0;">ArthaVoice Email Verification</h2>
        <p style="font-size: 16px; color: #0F172A;">Namaste <strong>${safeHtmlName}</strong>,</p>
        <p style="font-size: 16px; color: #334155;">Your 6-digit OTP for ArthaVoice verification is:</p>
        <div style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #0F172A; background: #ECFDF5; padding: 14px 20px; border-radius: 10px; text-align: center; border: 1px solid #6EE7B7;">
          ${otp}
        </div>
        <p style="font-size: 14px; color: #475569; margin-top: 16px;">Valid for 5 minutes. Do not share this OTP with anyone.</p>
      </div>
    `,
  });

  return {
    status: 200,
    payload: { ok: true, message: 'OTP sent to email.', challengeToken },
  };
}

export function verifyOtpChallenge(params: {
  email: string;
  otp: string;
  challengeToken?: string;
  env: NodeEnvMap;
}): { status: number; payload: Record<string, unknown> } {
  const email = params.email.trim().toLowerCase();
  const otp = params.otp.replace(/\D/g, '');
  const challengeToken = params.challengeToken?.trim() || '';

  if (challengeToken) {
    const smtp = getSmtpConfig(params.env);
    if (!smtp) {
      return {
        status: 503,
        payload: { ok: false, error: 'Email OTP server secret is not configured.' },
      };
    }
    const verdict = verifyChallengeToken(email, otp, challengeToken, smtp.hmacSecret);
    if (verdict === 'expired') {
      memoryOtpStore.delete(email);
      return {
        status: 400,
        payload: { ok: false, error: 'OTP expire ho gaya hai. Kripya Resend OTP dabayein.' },
      };
    }
    if (verdict === 'invalid') {
      return {
        status: 400,
        payload: { ok: false, error: 'Galat OTP hai. Kripya email mein aaya sahi 6-digit OTP dalein.' },
      };
    }
    memoryOtpStore.delete(email);
    return { status: 200, payload: { ok: true } };
  }

  const record = memoryOtpStore.get(email);
  if (!record) {
    return {
      status: 400,
      payload: { ok: false, error: 'OTP expired or not sent. Please request a new Email OTP.' },
    };
  }
  if (Date.now() > record.expiresAt) {
    memoryOtpStore.delete(email);
    return {
      status: 400,
      payload: { ok: false, error: 'OTP expire ho gaya hai. Kripya Resend OTP dabayein.' },
    };
  }
  if (record.otp !== otp) {
    return {
      status: 400,
      payload: { ok: false, error: 'Galat OTP hai. Kripya email mein aaya sahi 6-digit OTP dalein.' },
    };
  }

  memoryOtpStore.delete(email);
  return { status: 200, payload: { ok: true } };
}
