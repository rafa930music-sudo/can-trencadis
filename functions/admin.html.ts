/* Can Trencadis — Cloudflare Pages Function guard for /admin.html (fail-closed HTTP Basic Auth) */
import { onRequest as authMiddleware } from './admin/_middleware';

export const onRequest = authMiddleware;
