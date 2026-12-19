/* Can Trencadis — Vercel Edge Middleware for /admin* protection (fail-closed) */

export const config = {
  matcher: ['/admin', '/admin.html', '/admin/:path*'],
};

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function unauthorized(message: string): Response {
  return new Response(message, {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="Can Trencadis Admin", charset="UTF-8"',
      'Cache-Control': 'no-store, max-age=0',
      'X-Robots-Tag': 'noindex, nofollow, noarchive',
      'X-Frame-Options': 'DENY',
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
}

export default function middleware(request: Request): Response | undefined {
  const procEnv = (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }).process?.env;
  const expected = procEnv?.ADMIN_BASIC_AUTH || '';

  if (!expected || !expected.includes(':')) {
    return unauthorized('Admin authentication is not configured (set ADMIN_BASIC_AUTH in Vercel env).');
  }

  const authHeader = request.headers.get('authorization') || '';
  if (!authHeader.startsWith('Basic ')) {
    return unauthorized('Authentication required.');
  }

  let decoded = '';
  try {
    decoded = atob(authHeader.slice(6).trim());
  } catch {
    return unauthorized('Invalid credentials.');
  }

  if (!timingSafeEqualStr(decoded, expected)) {
    return unauthorized('Invalid credentials.');
  }

  return undefined;
}
