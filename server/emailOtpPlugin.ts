import type { Plugin, PreviewServer, ViteDevServer } from 'vite';
import { loadEnv } from 'vite';
import {
  readRequestJson,
  sendJson,
  sendOtpChallenge,
  verifyOtpChallenge,
} from './otpCore.ts';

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
      const body = await readRequestJson(req);

      if (url === '/api/send-email-otp') {
        const result = await sendOtpChallenge({
          email: String(body.email ?? ''),
          name: String(body.name ?? 'User'),
          env,
        });
        sendJson(res, result.status, result.payload);
        return;
      }

      const result = verifyOtpChallenge({
        email: String(body.email ?? ''),
        otp: String(body.otp ?? ''),
        challengeToken: typeof body.challengeToken === 'string' ? body.challengeToken : undefined,
        env,
      });
      sendJson(res, result.status, result.payload);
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
