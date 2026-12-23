/* Can Trencadis — Cloudflare Pages Function: /admin/api/logout (clears browser Basic Auth cache) */

interface Env {
  ADMIN_BASIC_AUTH?: string;
}

interface PagesFunctionContext<E> {
  request: Request;
  env: E;
}

type PagesFunction<E> = (context: PagesFunctionContext<E>) => Response | Promise<Response>;

export const onRequest: PagesFunction<Env> = async () => {
  return new Response('Logged out', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="Admin Can Trencadis", charset="UTF-8"',
      'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      'X-Robots-Tag': 'noindex, nofollow, noarchive',
      'X-Frame-Options': 'DENY',
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
