import { supabase } from "@/integrations/supabase/client";
import { parseCsv } from "@/lib/csv-import";
import { registrarExportacao } from "@/lib/registrarExportacao";
import { AVISO_EXPORTACAO_DESLIGADA, exportacaoLiberada } from "@/lib/registroDeExportacao";

const FUNCTIONS_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/gmaps-proxy`;

export interface ScrapeJob {
  id: string;
  external_id: string | null;
  name: string;
  status: string;
  source: string;
  config: {
    keywords: string[];
    lang: string;
    radius: number;
    depth: number;
    email: boolean;
    fast_mode: boolean;
    zoom?: number;
    lat?: string;
    lon?: string;
    max_time?: number;
    proxies?: string[];
    // Contrato omkarcloud/google-maps-scraper (opcionais)
    country?: string;
    business_type?: string;
    max_cities?: number;
    max_results?: number;
    max_reviews?: number;
    reviews_sort?: "newest" | "most_relevant" | "highest_rating" | "lowest_rating";
  };
  auto_sync: boolean;
  results_count: number;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateJobRequest {
  name: string;
  keywords: string[];
  auto_sync?: boolean;
  lang?: string;
  zoom?: number;
  lat?: string;
  lon?: string;
  fast_mode?: boolean;
  radius?: number;
  depth?: number;
  email?: boolean;
  max_time?: number;
  proxies?: string[];
  extra_reviews?: boolean;
  /** ISO-3166 alpha-2. Contrato omkar. */
  country?: string;
  business_type?: string;
  max_cities?: number;
  max_results?: number;
  max_reviews?: number;
  reviews_sort?: "newest" | "most_relevant" | "highest_rating" | "lowest_rating";
}

async function callProxy(action: string, options: RequestInit = {}, params: Record<string, string> = {}) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error("Not authenticated");

  const searchParams = new URLSearchParams({ action, ...params });
  const res = await fetch(`${FUNCTIONS_URL}?${searchParams}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${session.access_token}`,
      ...options.headers,
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
    throw new Error(err.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const gmapsApi = {
  async listJobs(): Promise<{ jobs: ScrapeJob[]; api_online: boolean }> {
    return callProxy("list");
  },

  async createJob(data: CreateJobRequest): Promise<{ id: string; external_id: string | null; status: string }> {
    // Transform flat request to structured schema
    const { name, auto_sync, ...config } = data;
    return callProxy("create", {
      method: "POST",
      body: JSON.stringify({ name, auto_sync, config }),
      headers: {
        "idempotency-key": crypto.randomUUID(),
      }
    });
  },

  async deleteJob(id: string): Promise<void> {
    await callProxy("delete", { method: "DELETE" }, { id });
  },

  /**
   * Interrompe a busca em andamento sem apagar o registro: o job fica com
   * `status = "cancelled"` e continua no histórico.
   */
  async cancelJob(id: string): Promise<void> {
    await callProxy("cancel", { method: "DELETE" }, { id });
  },

  /**
   * E038 (A-087): reenfileira a busca que o usuario interrompeu.
   * O proxy limpa o `external_id` antigo, devolve o job para `pending` pela
   * maquina de estados e insere a tarefa em `scrape_queue` — a unica fila que
   * o `scrape-queue-worker` le.
   */
  async retryJob(id: string): Promise<void> {
    await callProxy("retry", { method: "POST" }, { id });
  },

  async syncResults(jobId: string): Promise<{ companies_created: number; total_results: number }> {
    return callProxy("sync-results", {
      method: "POST",
      body: JSON.stringify({ job_id: jobId }),
    });
  },

  /**
   * Geocodificacao no servidor (Nominatim). Antes cada tela chamava o servico
   * de terceiro direto do navegador, expondo o IP do usuario e travando a UI
   * com `setTimeout` para respeitar o limite de 1 req/s.
   */
  async geocode(input: { locations?: string[]; company_ids?: string[] }): Promise<{
    resultados: Array<{ company_id?: string; location: string; lat: number | null; lng: number | null }>;
    gravadas: number;
    /** Empresas alteradas por outra pessoa durante a fila (A-119): não sobrescritas. */
    conflitos: number;
  }> {
    return callProxy("geocode", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async exportJob(jobId: string, format: "csv" | "json" = "csv"): Promise<void> {
    // O erro vai para o toast de quem chamou; sem ele a tela diria "baixado".
    if (!exportacaoLiberada("resultados-do-google-maps")) throw new Error(AVISO_EXPORTACAO_DESLIGADA);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) throw new Error("Not authenticated");
    const params = new URLSearchParams({ action: "export", id: jobId, format });
    const res = await fetch(`${FUNCTIONS_URL}?${params}`, {
      headers: {
        apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${session.access_token}`,
      },
    });
    if (!res.ok) throw new Error(`Export failed: ${res.status}`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const cd = res.headers.get("content-disposition") || "";
    const match = cd.match(/filename="([^"]+)"/);
    a.download = match?.[1] || `export.${format}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    // E177: a funcao nao informa a quantidade, entao conta no proprio arquivo.
    void blob
      .text()
      .then((t): number => (format === "json" ? JSON.parse(t).length : parseCsv(t).length - 1))
      .catch(() => undefined)
      .then((linhas) => registrarExportacao("resultados-do-google-maps", linhas));
  },
};

