// _shared/web-scrape/robots.ts
// Parser mínimo de robots.txt (User-agent + Disallow/Allow) com cache em banco.
// Determinístico, puro; a chamada de fetch fica isolada em fetchAndCacheRobots.

export interface RobotsRule {
  path: string;
  allow: boolean;
}

export interface RobotsPolicy {
  rules: RobotsRule[];
  /** Segundos entre requests (Crawl-delay). Não aplicado aqui — apenas exposto. */
  crawlDelaySecs?: number;
}

/** Parse muito enxuto: usa apenas grupos User-agent: * e User-agent: lux-web-scraper. */
export function parseRobotsTxt(txt: string, ua = "lux-web-scraper"): RobotsPolicy {
  const lines = txt.split(/\r?\n/).map((l) => l.replace(/#.*$/, "").trim()).filter(Boolean);
  const groups: { agents: string[]; rules: RobotsRule[]; crawlDelay?: number }[] = [];
  let current: { agents: string[]; rules: RobotsRule[]; crawlDelay?: number } | null = null;

  for (const line of lines) {
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const value = m[2].trim();

    if (key === "user-agent") {
      if (!current || current.rules.length > 0) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
    } else if (current) {
      if (key === "disallow") current.rules.push({ path: value || "/", allow: false });
      else if (key === "allow") current.rules.push({ path: value || "/", allow: true });
      else if (key === "crawl-delay") {
        const n = Number(value);
        if (Number.isFinite(n) && n >= 0) current.crawlDelay = n;
      }
    }
  }

  const uaLc = ua.toLowerCase();
  const matched = groups.find((g) => g.agents.includes(uaLc)) ?? groups.find((g) => g.agents.includes("*"));
  return { rules: matched?.rules ?? [], crawlDelaySecs: matched?.crawlDelay };
}

/**
 * Texto aproveitavel de um robots.txt lido com teto. Leitura que falhou no meio
 * lança: "Disallow: /privado" cortado em "Disallow: /" bloquearia o site todo.
 * No corte por tamanho, sai so a ultima linha incompleta.
 */
export function corpoDeRobots(leitura: {
  texto: string;
  truncado: boolean;
  falhou: boolean;
}): string {
  if (leitura.falhou) throw new Error("robots_body_read_failed");
  if (!leitura.truncado) return leitura.texto;
  return leitura.texto.slice(0, leitura.texto.lastIndexOf("\n") + 1);
}

/** Retorna true se o path pode ser buscado segundo a policy. */
export function isAllowed(policy: RobotsPolicy, path: string): boolean {
  if (!policy.rules.length) return true;
  // Precedência: o rule com prefixo mais específico vence (comprimento).
  let best: RobotsRule | null = null;
  for (const rule of policy.rules) {
    if (matchPath(rule.path, path)) {
      if (!best || rule.path.length > best.path.length) best = rule;
    }
  }
  if (!best) return true;
  return best.allow;
}

function matchPath(pattern: string, path: string): boolean {
  if (!pattern) return true;
  // Suporte a `*` glob simples e `$` fim.
  const anchored = pattern.endsWith("$");
  const raw = anchored ? pattern.slice(0, -1) : pattern;
  const parts = raw.split("*").map((p) => p.replace(/[.+?^${}()|[\]\\]/g, "\\$&"));
  const re = new RegExp("^" + parts.join(".*") + (anchored ? "$" : ""));
  return re.test(path);
}

// ---------------------------------------------------------------------------
// Cache em `public.robots_cache`
// ---------------------------------------------------------------------------
// Colunas reais (producao e replay): host, robots_txt (NOT NULL), http_status,
// fetched_at (default now()), expires_at (default now() + 24h). O worker
// gravava `body`, coluna inexistente: o upsert falhava calado e a leitura
// voltava vazia, entao o cache nunca guardou nada. Os dois helpers abaixo
// centralizam os nomes para que isso seja testavel.

export interface LinhaDeCacheDeRobots {
  host: string;
  robots_txt: string;
  http_status: number | null;
  fetched_at: string;
  expires_at: string;
}

/** `true` enquanto a linha do cache ainda vale. Sem linha, nunca vale. */
export function cacheDeRobotsAindaVale(
  linha: { fetched_at?: string | null; expires_at?: string | null } | null | undefined,
  agoraMs: number,
  ttlHoras = 24,
): boolean {
  if (!linha) return false;
  if (linha.expires_at) {
    const expira = new Date(linha.expires_at).getTime();
    return Number.isFinite(expira) && agoraMs < expira;
  }
  if (!linha.fetched_at) return false;
  const buscado = new Date(linha.fetched_at).getTime();
  if (!Number.isFinite(buscado)) return false;
  return agoraMs - buscado < ttlHoras * 3600_000;
}

/** Monta a linha a gravar, com os nomes de coluna que a tabela tem de fato. */
export function linhaDeCacheDeRobots(entrada: {
  host: string;
  robotsTxt: string;
  httpStatus?: number | null;
  agora?: Date;
  ttlHoras?: number;
}): LinhaDeCacheDeRobots {
  const agora = entrada.agora ?? new Date();
  const ttl = entrada.ttlHoras ?? 24;
  return {
    host: entrada.host,
    robots_txt: entrada.robotsTxt ?? "",
    http_status: entrada.httpStatus ?? null,
    fetched_at: agora.toISOString(),
    expires_at: new Date(agora.getTime() + ttl * 3600_000).toISOString(),
  };
}
