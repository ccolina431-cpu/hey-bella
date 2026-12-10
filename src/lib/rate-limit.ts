const buckets = new Map<string, { count: number; resetAt: number }>();

/**
 * Límite de intentos en memoria, por proceso de servidor. Suficiente para
 * frenar abuso trivial del portal público de reservas en esta primera
 * versión; no sustituye una solución compartida entre instancias (p. ej.
 * Redis) antes de un despliegue a producción con más de un servidor — ver
 * SECURITY.md.
 */
export function checkRateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}
