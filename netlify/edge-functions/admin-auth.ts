/* Can Trencadis — Netlify Edge Function for /admin* HTTP Basic Auth (fail-closed) */

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function unauthorizedResponse(reason: string): Response {
  return new Response(reason, {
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

export default async function adminAuth(
  request: Request,
  context: { next: () => Promise<Response> }
): Promise<Response> {
  const netlifyEnv = (globalThis as unknown as { Netlify?: { env?: { get(key: string): string | undefined } } }).Netlify?.env;
  const expected = netlifyEnv?.get('ADMIN_BASIC_AUTH') || '';
  if (!expected || !expected.includes(':')) {
    return unauthorizedResponse('Admin authentication is not configured (set ADMIN_BASIC_AUTH in Netlify env).');
  }

  const authHeader = request.headers.get('authorization') || '';
  if (!authHeader.startsWith('Basic ')) {
    return unauthorizedResponse('Authentication required.');
  }

  let decoded = '';
  try {
    decoded = atob(authHeader.slice(6).trim());
  } catch {
    return unauthorizedResponse('Invalid credentials.');
  }

  if (!timingSafeEqualStr(decoded, expected)) {
    return unauthorizedResponse('Invalid credentials.');
  }

  return context.next();
}
