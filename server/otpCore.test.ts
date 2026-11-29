import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { sendOtpChallenge, verifyOtpChallenge } from './otpCore.ts';

describe('server/otpCore', () => {
  it('returns 503 when SMTP credentials are not configured', async () => {
    const res = await sendOtpChallenge({
      email: 'yash@gmail.com',
      name: 'Yash',
      env: {},
    });
    expect(res.status).toBe(503);
    expect(res.payload.ok).toBe(false);
    expect(res.payload.needsSmtpConfig).toBe(true);
  });

  it('verifies valid stateless HMAC challenge tokens and rejects tampered or expired tokens', () => {
    const env = {
      SMTP_USER: 'sender@gmail.com',
      SMTP_PASS: 'app-pass-1234',
      OTP_SECRET: 'test-secret',
    };
    const email = 'user@gmail.com';
    const otp = '482910';
    const expiresAt = Date.now() + 60_000;
    const validHmac = crypto
      .createHmac('sha256', env.OTP_SECRET)
      .update(`${email}:${otp}:${expiresAt}`)
      .digest('hex');

    const okRes = verifyOtpChallenge({
      email,
      otp,
      challengeToken: `${expiresAt}.${validHmac}`,
      env,
    });
    expect(okRes.status).toBe(200);
    expect(okRes.payload.ok).toBe(true);

    const wrongOtpRes = verifyOtpChallenge({
      email,
      otp: '111111',
      challengeToken: `${expiresAt}.${validHmac}`,
      env,
    });
    expect(wrongOtpRes.status).toBe(400);
    expect(wrongOtpRes.payload.ok).toBe(false);

    const pastExpiresAt = Date.now() - 10_000;
    const expiredHmac = crypto
      .createHmac('sha256', env.OTP_SECRET)
      .update(`${email}:${otp}:${pastExpiresAt}`)
      .digest('hex');
    const expiredRes = verifyOtpChallenge({
      email,
      otp,
      challengeToken: `${pastExpiresAt}.${expiredHmac}`,
      env,
    });
    expect(expiredRes.status).toBe(400);
    expect(expiredRes.payload.ok).toBe(false);
  });
});
