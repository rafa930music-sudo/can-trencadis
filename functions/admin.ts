/* Can Trencadis — Cloudflare Pages Function guard for /admin (fail-closed HTTP Basic Auth) */
import { onRequest as authMiddleware } from './admin/_middleware';

export const onRequest = authMiddleware;
