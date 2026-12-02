// shortcut: in-memory, so each Vercel instance counts on its own. Good enough to
// stop a single script hammering /api/*; for a global limit add a Vercel Firewall
// rule or a shared store (docs/seguridad-migraciones.md).
const hits = new Map<string, number[]>();

/** Sliding-window limiter. Returns true when the call is allowed. */
export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return true;
}

export function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}
