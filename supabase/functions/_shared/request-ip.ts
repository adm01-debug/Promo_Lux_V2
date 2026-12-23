/**
 * IP do cliente a partir dos cabecalhos de proxy do Supabase.
 *
 * `x-forwarded-for` e uma lista: o cliente pode mandar o proprio valor e o
 * proxy acrescenta o IP real no FIM. Ler o primeiro elemento deixava qualquer
 * um forjar o IP (e furar allowlist, rate limit por IP e registro de auditoria).
 * O ultimo elemento e o unico preenchido pela infraestrutura.
 *
 * `x-real-ip`, quando presente, e escrito pelo proxy e tem prioridade.
 *
 * `cf-connecting-ip` vem antes de todos. Medido em producao em 2026-12-23: o
 * ultimo elemento do `x-forwarded-for` que chega a funcao e um proxy interno, e
 * muda a cada chamada (12 chamadas seguidas, 12 "IPs"), entao o limite por IP
 * nunca acumulava. A Cloudflare escreve `cf-connecting-ip` com o IP real e
 * recusa (403, erro 1000) o pedido que tenta mandar o proprio valor.
 */
export function getClientIp(req: Request): string | null {
  const cloudflareIp = req.headers.get("cf-connecting-ip")?.trim();
  if (cloudflareIp) return cloudflareIp;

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
