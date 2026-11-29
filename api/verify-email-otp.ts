import type { ServerResponse } from 'node:http';
import {
  applyCorsHeaders,
  type JsonHttpRequest,
  readRequestJson,
  sendJson,
  verifyOtpChallenge,
} from '../server/otpCore.ts';

export default async function handler(req: JsonHttpRequest, res: ServerResponse): Promise<void> {
  applyCorsHeaders(req, res);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    return;
  }

  try {
    const body = await readRequestJson(req);
    const result = verifyOtpChallenge({
      email: String(body.email ?? ''),
      otp: String(body.otp ?? ''),
      challengeToken: typeof body.challengeToken === 'string' ? body.challengeToken : undefined,
      env: process.env,
    });
    sendJson(res, result.status, result.payload);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Email OTP verification error';
    sendJson(res, 500, { ok: false, error: msg });
  }
}
