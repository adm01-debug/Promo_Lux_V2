// Gap G5: mesma regra de `public.public_api_url_publica()` (migration
// 20261223050000), em TypeScript puro, para o teste offline poder afirmar o que
// a RPC faz sem subir Postgres. Se a regra mudar, mude nos dois.
//
// Por que a checagem existe: a edge roda com service_role e a assinatura de
// webhook e' feita por uma chave de API do cliente. Sem o filtro, um Zapier
// configurado com `http://169.254.169.254/latest/meta-data` faria o Supabase
// buscar a metadata do proprio host.
export function ehUrlPublica(url: string | null | undefined): boolean {
  if (!url || url.length > 2048 || !/^https?:\/\//i.test(url)) return false;
  const semEsquema = url.replace(/^[a-z]+:\/\//i, "");
  // IPv6 literal vem em colchetes e o ":" dentro dele nao separa porta:
  // `[::1]` nao pode virar host `[` na divisao por ":".
  const comPorta = semEsquema.split("/")[0];
  const host = (
    comPorta.startsWith("[")
      ? comPorta.slice(0, comPorta.indexOf("]") + 1)
      : comPorta.split(":")[0]
  ).toLowerCase();
  if (host === "") return false;
  if (/\.(local|internal|localdomain)$/.test(host)) return false;
  if (["localhost", "::1", "[::1]"].includes(host)) return false;

  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (a === 10 || a === 127 || a === 0) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a === 169 && b === 254) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
  }
  const limpo = host.replace(/^\[|\]$/g, "");
  if (limpo === "::1" || /^f[cd]/.test(limpo) || /^fe[89ab]/.test(limpo))
    return false;
  return true;
}
