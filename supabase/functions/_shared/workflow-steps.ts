// Passos de acao de um workflow (`workflows.steps[].type`).
//
// O editor (`WorkflowEditor.tsx`) oferece 9 tipos de passo, mas `steps[]` só era
// usado para as 3 fases do pipeline (`phase`: scrape/enrich/ipc_score). Passo de
// email, espera, condição, notificação, webhook e tag era exibido, salvo e
// ignorado em silêncio na execução: o usuário montava a automação, ela "rodava
// com sucesso" e nada acontecia.
//
// Este módulo interpreta `steps[]` na ORDEM do editor. As fases continuam no
// motor (precisam do pipeline inteiro); aqui ficam as ações e o controle:
//
//   condition — avalia a condição; `ramo` decide quem roda depois (ver abaixo);
//   wait      — PAUSA o run: o motor persiste os passos restantes e o cron
//               `workflow-engine` com `action: "resume"` retoma na hora marcada.
//               Antes o passo só registrava a duração e seguia na hora, então a
//               espera configurada no editor não existia de verdade;
//   ramo      — qualquer passo pode declarar `config.ramo`:
//               `herdar` (padrão) segue o resultado da última condição,
//               `sempre` roda mesmo com condição falsa e
//               `se_falso` roda apenas quando a condição falhou — é assim que
//               se monta o caminho else sem grafo.
//   tag       — grava a tag em `metadata.tags` da empresa (não existe tabela de
//               tags no schema);
//   webhook   — entrega pela `webhook-delivery` no padrão de `webhook_deliveries`
//               (status pendente, tentativa contada, circuito aberto respeitado);
//   notify    — grava na caixa de notificações do dono do fluxo;
//   filter    — limita os passos seguintes às empresas que passam no teste;
//   scrape/enrich — fase do pipeline, executada pelo motor;
//   source/action — formato antigo: coleta e "Salvar no Banco", também do motor;
//   search/segment — vocabulário da tela de criação anterior ao motor: "search"
//               era a coleta e "segment" a escolha da carteira. Os dois são
//               etapa interna do motor, não passo desconhecido.

export const TIPOS_DE_PASSO_DE_ACAO = [
  "email",
  "wait",
  "condition",
  "notify",
  "webhook",
  "tag",
  "filter",
] as const;

export const TIPOS_DE_FASE = ["scrape", "enrich"] as const;

/** Teto de empresas por passo de e-mail: coleta grande não vira disparo sem fim. */
export const MAX_DESTINATARIOS_POR_PASSO = 200;

/** Teto do laço: workflow com centenas de passos é erro de configuração. */
export const MAX_PASSOS = 50;

export interface PassoWorkflow {
  id?: string;
  type: string;
  label?: string;
  config?: Record<string, unknown>;
  phase?: string;
}

export type EmpresaDoPasso = Record<string, unknown> & { id?: string };

export interface ResultadoPasso {
  stepId: string | null;
  type: string;
  label: string;
  status: "completed" | "failed" | "skipped";
  message: string;
  detail?: Record<string, unknown>;
}

export interface ContextoExecucao {
  /** Empresas que o run produziu; `filter`/`condition` reduzem a lista. */
  empresas: EmpresaDoPasso[];
  /** Variáveis já resolvidas pelos passos anteriores (ex.: `wait`). */
  variaveis: Record<string, string>;
  /** Destino padrão do `email` quando o passo não traz `to`. */
  emailPadrao?: string | null;
  /** `stop`: condição falsa encerra os passos seguintes. */
  condicaoFalsa: boolean;
  /**
   * Preenchido quando a execução parou num passo `wait`. O motor persiste os
   * passos restantes e retoma depois de `aguardar_ms`.
   */
  pausadoEm?: PausaDePasso | null;
}

/** Passo de espera que interrompeu o run. */
export interface PausaDePasso {
  /** Índice (na lista de resultados) do passo de espera que pausou o run. */
  indice: number;
  aguardar_ms: number;
  step_id: string | null;
}

/** Ids das empresas que os filtros mantiveram, guardados em `results.em_curso`. */
export function idsEmCurso(empresas: EmpresaDoPasso[]): string[] {
  return empresas
    .map((e) => e.id)
    .filter((id): id is string => typeof id === "string");
}

/**
 * Empresas com que o run volta da espera. Sem `em_curso` (run pausado antes de
 * ele existir) valem todas, como era.
 */
export function empresasDaRetomada(
  empresas: EmpresaDoPasso[],
  results: Record<string, unknown> | null,
): EmpresaDoPasso[] {
  const mantidas = results?.em_curso;
  if (!Array.isArray(mantidas)) return empresas;
  const ids = new Set(mantidas);
  return empresas.filter((e) => ids.has(e.id));
}

/** Diz se algum passo restante pergunta quem respondeu. */
export function perguntaQuemRespondeu(steps: unknown): boolean {
  return passosDeAcao(steps).some((p) => p.config?.field === "respondeu");
}

export const RAMOS_DE_PASSO = ["herdar", "sempre", "se_verdadeiro", "se_falso"] as const;
export type RamoDePasso = (typeof RAMOS_DE_PASSO)[number];

/** Decide se um passo roda considerando o ramo declarado e a última condição. */
export function passoDoRamo(
  ramo: RamoDePasso,
  condicaoFalsa: boolean,
): boolean {
  switch (ramo) {
    case "sempre":
      return true;
    case "se_falso":
      return condicaoFalsa;
    case "se_verdadeiro":
      return !condicaoFalsa;
    default:
      return !condicaoFalsa;
  }
}

export function passosDeAcao(steps: unknown): PassoWorkflow[] {
  if (!Array.isArray(steps)) return [];
  return steps
    .filter(
      (s): s is PassoWorkflow =>
        !!s &&
        typeof s === "object" &&
        typeof (s as PassoWorkflow).type === "string",
    )
    .slice(0, MAX_PASSOS);
}

/**
 * Nomes em português que o editor sugere (`{{nome}}`, `{{empresa}}`) para as
 * colunas em inglês de `companies`.
 */
const ALIAS_DE_EMPRESA: Record<string, string> = {
  nome: "name",
  empresa: "name",
  segmento: "sector",
  setor: "sector",
  cidade: "location",
  local: "location",
  email_empresa: "email",
  telefone: "phone",
  funcionarios: "employees",
  site: "website",
};

/** Substitui `{{nome}}`, `{{empresa}}` e variáveis salvas por passos anteriores. */
export function resolverTemplate(
  texto: string,
  empresa: EmpresaDoPasso | null,
  variaveis: Record<string, string>,
): string {
  return texto.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_todo, chave: string) => {
    if (chave in variaveis) return variaveis[chave];
    const coluna = ALIAS_DE_EMPRESA[chave] ?? chave;
    const valor = empresa ? empresa[coluna] : undefined;
    if (valor === null || valor === undefined || valor === "") return "";
    if (typeof valor === "object") return JSON.stringify(valor);
    return String(valor);
  });
}

function numero(v: unknown): number {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : NaN;
}

/**
 * O editor grava as palavras-chave como texto separado por vírgula, mas o
 * worker de scrape exige array (`Array.isArray`): string fazia o job ser
 * descartado sem coletar nada. Normaliza as duas formas para o motor.
 */
export function normalizarKeywords(bruto: unknown): string[] {
  const itens = Array.isArray(bruto)
    ? bruto
    : typeof bruto === "string"
      ? bruto.split(",")
      : [];
  return itens.map((k) => String(k).trim()).filter((k) => k.length > 0);
}

/**
 * Configuracao da coleta. O editor grava palavras-chave, local e raio dentro do
 * passo `scrape`; a tela de criacao grava em `workflows.config`. Vale o passo, e
 * o que ele deixou em branco vem da configuracao geral.
 */
export function configDaColeta(
  steps: unknown,
  configGeral: unknown,
): Record<string, unknown> {
  const passo = Array.isArray(steps)
    ? (steps as Array<Record<string, unknown> | null>).find(
        (s) => s?.type === "scrape" || s?.phase === "scrape",
      )
    : undefined;
  const preenchidos = Object.entries(
    (passo?.config ?? {}) as Record<string, unknown>,
  ).filter(([, v]) => v !== undefined && v !== null && v !== "");
  return {
    ...((configGeral ?? {}) as Record<string, unknown>),
    ...Object.fromEntries(preenchidos),
  };
}

/**
 * O passo `scrape` guarda o local separado das palavras-chave, mas o scraper e
 * o fallback Places buscam por texto: sem juntar, a cidade do workflow nunca
 * entrava na busca.
 */
export function keywordsComLocal(keywords: string[], local: unknown): string[] {
  const lugar = typeof local === "string" ? local.trim() : "";
  if (!lugar) return keywords;
  const alvo = lugar.toLowerCase();
  return keywords.map((k) =>
    k.toLowerCase().includes(alvo) ? k : `${k} ${lugar}`.trim(),
  );
}

/**
 * Avalia a condição do passo. Sem `field` ou com `value` vazio, a condição é
 * verdadeira: passo mal preenchido não pode derrubar a automação inteira.
 */
export function avaliarCondicao(
  config: Record<string, unknown>,
  empresa: EmpresaDoPasso | null,
): boolean {
  const campo = typeof config.field === "string" ? config.field : "";
  if (!campo) return true;
  const bruto = config.value;
  if (bruto === undefined || bruto === null || String(bruto).trim() === "")
    return true;

  // `has_contact` não é coluna: vale e-mail ou telefone preenchido.
  // `respondeu` também não: a retomada preenche com quem respondeu ao e-mail
  // deste run. Antes dela ninguém respondeu.
  const atual = !empresa
    ? undefined
    : campo === "respondeu"
      ? empresa.respondeu === true
      : campo === "has_contact"
      ? [empresa.email, empresa.phone].some(
          (v) => String(v ?? "").trim() !== "",
        )
      : empresa[campo];
  const operador =
    typeof config.operator === "string" ? config.operator : "gte";
  const alvoNumerico = numero(bruto);

  if (operador === "contains") {
    return String(atual ?? "")
      .toLowerCase()
      .includes(String(bruto).toLowerCase());
  }
  if (operador === "eq") {
    if (Number.isFinite(alvoNumerico) && typeof atual === "number")
      return atual === alvoNumerico;
    return String(atual ?? "").toLowerCase() === String(bruto).toLowerCase();
  }
  if (!Number.isFinite(alvoNumerico)) return true;
  const atualNumerico = numero(atual ?? 0);
  if (!Number.isFinite(atualNumerico)) return false;
  if (operador === "lte") return atualNumerico <= alvoNumerico;
  return atualNumerico >= alvoNumerico;
}

export function duracaoEmMs(amount: unknown, unit: unknown): number {
  const n = numero(amount);
  const qtd = Number.isFinite(n) && n > 0 ? n : 1;
  const unidade = typeof unit === "string" ? unit : "days";
  const fator =
    unidade === "hours"
      ? 3_600_000
      : unidade === "weeks"
        ? 7 * 86_400_000
        : 86_400_000;
  return qtd * fator;
}

export type AcaoDePasso =
  | { tipo: "email"; para: string; assunto: string; corpo: string }
  | { tipo: "notify"; mensagem: string }
  | { tipo: "webhook"; url: string; metodo: string; corpo: unknown }
  | { tipo: "tag"; tag: string };

export interface EnvioParaEmpresa {
  acao: Extract<AcaoDePasso, { tipo: "email" }>;
  empresa: EmpresaDoPasso;
}

export interface ExecutorDePassos {
  /** Um envio só, com o texto de cada empresa. Pula quem já recebeu há pouco. */
  enviarEmailParaTodas(
    envios: EnvioParaEmpresa[],
  ): Promise<{ enviados: number; jaContatadas: number; via: string }>;
  enviarEmail(
    acao: Extract<AcaoDePasso, { tipo: "email" }>,
    empresa: EmpresaDoPasso | null,
  ): Promise<string>;
  notificar(acao: Extract<AcaoDePasso, { tipo: "notify" }>): Promise<void>;
  entregarWebhook(
    acao: Extract<AcaoDePasso, { tipo: "webhook" }>,
    empresa: EmpresaDoPasso | null,
  ): Promise<void>;
  marcarTag(
    acao: Extract<AcaoDePasso, { tipo: "tag" }>,
    empresas: EmpresaDoPasso[],
  ): Promise<number>;
  esperar(ms: number, empresa: EmpresaDoPasso | null): Promise<string>;
}

/**
 * Executa os passos de ação na ordem do editor. Devolve um resultado por passo;
 * passo que falha é registrado e a automação CONTINUA (um webhook fora do ar não
 * pode cancelar o resto), exceto `condition`, que interrompe por regra.
 */
export async function executarPassosDeAcao(
  steps: unknown,
  ctx: ContextoExecucao,
  exec: ExecutorDePassos,
): Promise<ResultadoPasso[]> {
  const passos = passosDeAcao(steps);
  const resultados: ResultadoPasso[] = [];
  let empresas = ctx.empresas;
  let primeira: EmpresaDoPasso | null = empresas[0] ?? null;

  for (const passo of passos) {
    const config = passo.config ?? {};
    const base = {
      stepId: passo.id ?? null,
      type: passo.type,
      label: passo.label ?? passo.type,
    };

    if (
      passo.type === "scrape" ||
      passo.type === "enrich" ||
      passo.type === "source"
    ) {
      resultados.push({
        ...base,
        status: "skipped",
        message: "Etapa do pipeline, executada pelo motor",
      });
      continue;
    }

    // "Salvar no Banco" do formato antigo: a gravação já é feita pelo motor.
    // `search`/`segment` são o formato da tela anterior (coleta e carteira):
    // também são etapa interna e não podem virar "tipo desconhecido".
    if (
      passo.type === "action" ||
      passo.type === "search" ||
      passo.type === "segment"
    ) {
      resultados.push({
        ...base,
        status: "skipped",
        message: "Etapa interna do motor",
      });
      continue;
    }

    // Run pausado num `wait`: os passos seguintes ficam para a retomada.
    if (ctx.pausadoEm) {
      resultados.push({
        ...base,
        status: "skipped",
        message: "Aguardando retomada agendada",
      });
      continue;
    }

    const ramo: RamoDePasso =
      typeof config.ramo === "string" &&
      (RAMOS_DE_PASSO as readonly string[]).includes(config.ramo)
        ? (config.ramo as RamoDePasso)
        : "herdar";
    const ehCondicao = passo.type === "condition" || passo.type === "filter";
    if (!ehCondicao && !passoDoRamo(ramo, ctx.condicaoFalsa)) {
      resultados.push({
        ...base,
        status: "skipped",
        message:
          ramo === "se_falso"
            ? "Ramo else: condição anterior foi atendida"
            : "Condição anterior não atendida",
      });
      continue;
    }
    try {
      if (passo.type === "condition") {
        const ok = avaliarCondicao(config, primeira);
        if (!ok) ctx.condicaoFalsa = true;
        resultados.push({
          ...base,
          status: "completed",
          message: ok
            ? "Condição atendida"
            : "Condição não atendida — passos seguintes ignorados",
          detail: {
            field: config.field ?? null,
            operator: config.operator ?? null,
            value: config.value ?? null,
          },
        });
        continue;
      }

      if (passo.type === "filter") {
        const antes = empresas.length;
        empresas = empresas.filter((e) => avaliarCondicao(config, e));
        primeira = empresas[0] ?? null;
        ctx.empresas = empresas;
        resultados.push({
          ...base,
          status: "completed",
          message: `Filtro deixou ${empresas.length} de ${antes} empresa(s)`,
          detail: {
            mantidas: empresas.length,
            descartadas: antes - empresas.length,
          },
        });
        continue;
      }

      if (passo.type === "wait") {
        const ms = duracaoEmMs(config.amount, config.unit);
        const rotulo = await exec.esperar(ms, primeira);
        ctx.variaveis[passo.id ?? "wait"] = rotulo;
        // Sem nada depois do passo de espera o run simplesmente termina.
        if (resultados.length + 1 >= passos.length) {
          resultados.push({
            ...base,
            status: "completed",
            message: rotulo,
            detail: { aguardar_ms: ms },
          });
          continue;
        }
        ctx.pausadoEm = {
          indice: resultados.length,
          aguardar_ms: ms,
          step_id: passo.id ?? null,
        };
        resultados.push({
          ...base,
          status: "completed",
          message: `${rotulo} — run pausado, retoma automaticamente`,
          detail: { aguardar_ms: ms, retomada_agendada: true },
        });
        continue;
      }

      if (passo.type === "notify") {
        const mensagem = resolverTemplate(
          String(config.message ?? ""),
          primeira,
          ctx.variaveis,
        );
        await exec.notificar({ tipo: "notify", mensagem });
        resultados.push({
          ...base,
          status: "completed",
          message: mensagem.slice(0, 200),
        });
        continue;
      }

      if (passo.type === "webhook") {
        const url = resolverTemplate(
          String(config.url ?? ""),
          primeira,
          ctx.variaveis,
        ).trim();
        if (!url) throw new Error("URL do webhook não preenchida");
        const metodo =
          typeof config.method === "string"
            ? config.method.toUpperCase()
            : "POST";
        await exec.entregarWebhook(
          { tipo: "webhook", url, metodo, corpo: config.body ?? null },
          primeira,
        );
        resultados.push({
          ...base,
          status: "completed",
          message: `${metodo} enfileirado`,
        });
        continue;
      }

      if (passo.type === "tag") {
        const tag = resolverTemplate(
          String(config.tag ?? ""),
          primeira,
          ctx.variaveis,
        ).trim();
        if (!tag) throw new Error("Nome da tag não preenchido");
        const marcadas = await exec.marcarTag({ tipo: "tag", tag }, empresas);
        resultados.push({
          ...base,
          status: "completed",
          message: `Tag "${tag}" aplicada a ${marcadas} empresa(s)`,
          detail: { marcadas },
        });
        continue;
      }

      if (passo.type === "email" && config.alcance === "todas") {
        const assunto = String(config.subject ?? "");
        const corpo = String(config.body ?? "");
        if (!assunto.trim() || !corpo.trim())
          throw new Error("Passo de e-mail sem assunto ou corpo configurado");
        const porEmail = new Map<string, EnvioParaEmpresa>();
        for (const empresa of empresas) {
          const para =
            typeof empresa.email === "string" ? empresa.email.trim() : "";
          const chave = para.toLowerCase();
          if (!para.includes("@") || porEmail.has(chave)) continue;
          porEmail.set(chave, {
            empresa,
            acao: {
              tipo: "email",
              para,
              assunto: resolverTemplate(assunto, empresa, ctx.variaveis),
              corpo: resolverTemplate(corpo, empresa, ctx.variaveis),
            },
          });
        }
        const envios = [...porEmail.values()].slice(
          0,
          MAX_DESTINATARIOS_POR_PASSO,
        );
        if (envios.length === 0)
          throw new Error("Nenhuma empresa do fluxo tem e-mail");
        const { enviados, jaContatadas, via } =
          await exec.enviarEmailParaTodas(envios);
        const alemDoTeto = porEmail.size - envios.length;
        resultados.push({
          ...base,
          status: "completed",
          message: [
            `E-mail para ${enviados} empresa(s)`,
            ...(jaContatadas ? [`${jaContatadas} já contatada(s)`] : []),
            ...(alemDoTeto ? [`${alemDoTeto} além do teto por passo`] : []),
          ].join(", "),
          detail: { via, enviados, ja_contatadas: jaContatadas },
        });
        continue;
      }

      if (passo.type === "email") {
        // O editor não pede destinatário: o e-mail vai para a empresa do run.
        // `to` continua aceito para quem monta o step por API.
        const para =
          resolverTemplate(
            String(config.to ?? ""),
            primeira,
            ctx.variaveis,
          ).trim() ||
          (typeof primeira?.email === "string" ? primeira.email.trim() : "") ||
          (ctx.emailPadrao ?? "");
        const assunto = resolverTemplate(
          String(config.subject ?? ""),
          primeira,
          ctx.variaveis,
        );
        const corpo = resolverTemplate(
          String(config.body ?? ""),
          primeira,
          ctx.variaveis,
        );
        if (!assunto.trim() || !corpo.trim())
          throw new Error(
            "Passo de e-mail sem assunto ou corpo configurado",
          );
        if (!para)
          throw new Error(
            "Passo de e-mail sem destinatário e a empresa não tem e-mail",
          );
        const via = await exec.enviarEmail(
          { tipo: "email", para, assunto, corpo },
          primeira,
        );
        resultados.push({
          ...base,
          status: "completed",
          message: `E-mail para ${para} (${via})`,
          detail: { via },
        });
        continue;
      }

      resultados.push({
        ...base,
        status: "skipped",
        message: `Tipo de passo desconhecido: ${passo.type}`,
      });
    } catch (err) {
      resultados.push({
        ...base,
        status: "failed",
        message: (err as Error).message || "Falha no passo",
      });
    }
  }

  return resultados;
}
