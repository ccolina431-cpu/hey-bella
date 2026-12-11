/**
 * Normaliza un teléfono español a formato E.164 (+34XXXXXXXXX) para que un
 * mismo número escrito de formas distintas (con espacios, con o sin prefijo
 * de país) converja al mismo valor guardado. Si no reconoce un número
 * español de 9 dígitos, devuelve el valor recortado tal cual, sin inventar
 * un prefijo ni rechazar el dato (puede ser un número extranjero real).
 */
export function normalizePhone(raw: string): string {
  const stripped = raw.replace(/[^\d+]/g, "").replace(/^\+/, "");
  let national: string | null = null;
  if (stripped.length === 9) {
    national = stripped;
  } else if (stripped.startsWith("34") && stripped.length === 11) {
    national = stripped.slice(2);
  } else if (stripped.startsWith("0034") && stripped.length === 13) {
    national = stripped.slice(4);
  }
  return national ? `+34${national}` : raw.trim();
}

/**
 * Los últimos 9 dígitos de un teléfono, usados para emparejar a una misma
 * clienta aunque el prefijo de país o el formato cambien entre una reserva y
 * otra. Devuelve null si hay menos de 9 dígitos (dato demasiado corto para
 * emparejar con seguridad sin riesgo de falsos positivos).
 */
export function phoneMatchSuffix(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  return digits.length >= 9 ? digits.slice(-9) : null;
}
