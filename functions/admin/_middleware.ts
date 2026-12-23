/* Can Trencadis — Cloudflare Pages Functions Middleware for /admin/* HTTP Basic Auth (fail-closed) */

interface Env {
  ADMIN_BASIC_AUTH?: string;
}

interface PagesFunctionContext<E> {
  request: Request;
  env: E;
  next: () => Promise<Response>;
}

type PagesFunction<E> = (context: PagesFunctionContext<E>) => Response | Promise<Response>;

async function timingSafeEqualStr(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const ha = await crypto.subtle.digest('SHA-256', enc.encode(String(a)));
  const hb = await crypto.subtle.digest('SHA-256', enc.encode(String(b)));
  const ua = new Uint8Array(ha);
  const ub = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < ua.length; i += 1) {
    diff |= ua[i] ^ ub[i];
  }
  return diff === 0;
}

function unauthorizedResponse(reason: string): Response {
  return new Response(reason, {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="Admin Can Trencadis", charset="UTF-8"',
      'Cache-Control': 'no-store, max-age=0',
      'X-Robots-Tag': 'noindex, nofollow, noarchive',
      'X-Frame-Options': 'DENY',
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
}

export const onRequest: PagesFunction<Env> = async (context) => {
  const expected = (context.env.ADMIN_BASIC_AUTH || '').trim();
  if (!expected || !expected.includes(':')) {
    return unauthorizedResponse('Admin authentication is not configured (set ADMIN_BASIC_AUTH in Cloudflare Pages env).');
  }

  const authHeader = context.request.headers.get('authorization') || '';
  if (!authHeader.startsWith('Basic ')) {
    return unauthorizedResponse('Authentication required.');
  }

  let decoded = '';
  try {
    decoded = atob(authHeader.slice(6).trim());
  } catch {
    return unauthorizedResponse('Invalid credentials.');
  }

  if (!(await timingSafeEqualStr(decoded, expected))) {
    return unauthorizedResponse('Invalid credentials.');
  }

  return context.next();
};
