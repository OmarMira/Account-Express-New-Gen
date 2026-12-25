import { NextRequest, NextResponse } from 'next/server';
import { createSession } from '@/lib/sessions';
import { reportInstalledActivation } from '@/lib/identity/relay-transport';
import { apiHandler } from '@/lib/api-handler';
import { validateRequest } from '@/lib/validate-request';
import { loginSchema } from '@/lib/validations/auth';
import { AuthService } from '@/lib/services/auth.service';
import { authRateLimiter } from '@/lib/rate-limiter';
import { getClientIp } from '@/lib/security/client-ip';

// ─── POST /api/auth/login ─────────────────────────────────────────────
export const POST = apiHandler(
  async (request: NextRequest) => {
    const ip = getClientIp(request);
    const validated = await validateRequest(request, loginSchema);
    if (validated instanceof NextResponse) return validated;

    const finishAttempt = authRateLimiter.reserveLogin(ip, validated.email);
    if (!finishAttempt) {
      return NextResponse.json(
        {
          error: 'Demasiados intentos de inicio de sesión. Intente nuevamente más tarde.',
          code: 'RATE_LIMIT_EXCEEDED',
        },
        { status: 429 },
      );
    }

    let authenticated = false;
    try {
      const result = await AuthService.login(validated, { resumeVerification: true });
      const token = await createSession(result.user.id);
      // Only retry a pending local registration report; ordinary login never starts one.
      if (process.env.NODE_ENV !== 'test') await reportInstalledActivation(false);

      const response = NextResponse.json({
        user: result.user,
        companies: result.companies,
      });

      const isProd = process.env.NODE_ENV === 'production';
      response.cookies.set(isProd ? '__Host-session' : 'session', token, {
        httpOnly: true,
        secure: isProd,
        sameSite: 'lax',
        path: '/',
        maxAge: 7 * 24 * 60 * 60,
      });

      authenticated = true;
      return response;
    } finally {
      finishAttempt(authenticated);
    }
  },
  { allowAnonymous: true, requireMembership: false },
);
