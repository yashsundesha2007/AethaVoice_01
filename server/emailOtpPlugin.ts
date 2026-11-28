import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import nodemailer from 'nodemailer';
import type { Plugin, ViteDevServer, PreviewServer } from 'vite';
import { loadEnv } from 'vite';

interface OtpRecord {
  otp: string;
  expiresAt: number;
}

const otpStore = new Map<string, OtpRecord>();
const OTP_TTL_MS = 5 * 60 * 1000;

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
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

function sendJson(res: ServerResponse, status: number, payload: Record<string, unknown>): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function attachOtpMiddleware(
  middlewares: ViteDevServer['middlewares'] | PreviewServer['middlewares'],
  env: Record<string, string>,
): void {
  middlewares.use(async (req, res, next) => {
    const url = req.url?.split('?')[0];
    if (req.method !== 'POST' || (url !== '/api/send-email-otp' && url !== '/api/verify-email-otp')) {
      next();
      return;
    }

    try {
      const body = await readJsonBody(req);

      if (url === '/api/send-email-otp') {
        const email = String(body.email ?? '').trim().toLowerCase();
        const name = String(body.name ?? 'User').trim() || 'User';

        if (!isValidEmail(email)) {
          sendJson(res, 400, { ok: false, error: 'Kripya sahi email address dalein (Enter a valid email).' });
          return;
        }

        const smtpUser = env.SMTP_USER?.trim();
        const smtpPass = env.SMTP_PASS?.replace(/\s+/g, '').trim();
        if (!smtpUser || !smtpPass) {
          sendJson(res, 503, {
            ok: false,
            needsSmtpConfig: true,
            error:
              'Email OTP service is not configured yet. Add SMTP_USER (your Gmail) and SMTP_PASS (Gmail App Password) to .env and restart npm run dev.',
          });
          return;
        }

        const otp = String(crypto.randomInt(100000, 1000000));
        otpStore.set(email, { otp, expiresAt: Date.now() + OTP_TTL_MS });

        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: smtpUser,
            pass: smtpPass,
          },
        });

        await transporter.sendMail({
          from: `"ArthaVoice" <${smtpUser}>`,
          to: email,
          subject: `ArthaVoice Login OTP: ${otp}`,
          text: `Namaste ${name},\n\nYour ArthaVoice login verification OTP is: ${otp}\n\nThis code is valid for 5 minutes.\n\n— ArthaVoice: Speak your money. In your words.`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 20px; border: 2px solid #059669; border-radius: 14px;">
              <h2 style="color: #059669; margin-top: 0;">ArthaVoice Login Verification</h2>
              <p style="font-size: 16px; color: #0F172A;">Namaste <strong>${name}</strong>,</p>
              <p style="font-size: 16px; color: #334155;">Your 6-digit OTP to log in to ArthaVoice is:</p>
              <div style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #0F172A; background: #ECFDF5; padding: 14px 20px; border-radius: 10px; text-align: center; border: 1px solid #6EE7B7;">
                ${otp}
              </div>
              <p style="font-size: 14px; color: #475569; margin-top: 16px;">Valid for 5 minutes. Do not share this OTP with anyone.</p>
            </div>
          `,
        });

        sendJson(res, 200, { ok: true, message: 'OTP sent to email.' });
        return;
      }

      if (url === '/api/verify-email-otp') {
        const email = String(body.email ?? '').trim().toLowerCase();
        const otp = String(body.otp ?? '').replace(/\D/g, '');
        const record = otpStore.get(email);

        if (!record) {
          sendJson(res, 400, {
            ok: false,
            error: 'OTP expired or not sent. Please request a new Email OTP.',
          });
          return;
        }

        if (Date.now() > record.expiresAt) {
          otpStore.delete(email);
          sendJson(res, 400, {
            ok: false,
            error: 'OTP expire ho gaya hai. Kripya Resend OTP dabayein.',
          });
          return;
        }

        if (record.otp !== otp) {
          sendJson(res, 400, {
            ok: false,
            error: 'Galat OTP hai. Kripya email mein aaya sahi 6-digit OTP dalein.',
          });
          return;
        }

        otpStore.delete(email);
        sendJson(res, 200, { ok: true });
        return;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Email OTP server error';
      sendJson(res, 500, { ok: false, error: msg });
    }
  });
}

export function emailOtpPlugin(): Plugin {
  return {
    name: 'arthavoice-email-otp',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '');
      attachOtpMiddleware(server.middlewares, env);
    },
    configurePreviewServer(server) {
      const env = loadEnv('production', process.cwd(), '');
      attachOtpMiddleware(server.middlewares, env);
    },
  };
}
