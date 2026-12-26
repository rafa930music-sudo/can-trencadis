/* Can Trencadis — Cloudflare Pages Function guard + direct serve for /admin */
import { onRequest as authMiddleware } from './admin/_middleware';

export const onRequest: PagesFunction = async (context) => {
  const res = await authMiddleware({
    ...context,
    next: async () => {
      const assetUrl = new URL('/admin.html', context.request.url);
      const assetRes = await context.env.ASSETS.fetch(assetUrl);
      if (assetRes.status >= 300 && assetRes.status < 400 && assetRes.headers.get('location')) {
        return new Response('Admin HTML redirect loop prevented', { status: 500 });
      }
      return new Response(assetRes.body, {
        status: 200,
        headers: assetRes.headers,
      });
    },
  });
  return res;
};
