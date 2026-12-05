/**
 * IP do cliente a partir dos cabecalhos de proxy do Supabase.
 *
 * `x-forwarded-for` e uma lista: o cliente pode mandar o proprio valor e o
 * proxy acrescenta o IP real no FIM. Ler o primeiro elemento deixava qualquer
 * um forjar o IP (e furar allowlist, rate limit por IP e registro de auditoria).
 * O ultimo elemento e o unico preenchido pela infraestrutura.
 *
 * `x-real-ip`, quando presente, e escrito pelo proxy e tem prioridade.
 */
export function getClientIp(req: Request): string | null {
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const encaminhado = req.headers.get("x-forwarded-for");
  if (!encaminhado) return null;

  const partes = encaminhado
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  return partes.length ? partes[partes.length - 1] : null;
}
