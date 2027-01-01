import { useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { TablesUpdate } from "@/integrations/supabase/types";
import { toast } from "@/hooks/use-toast";
import type { DecisionMaker } from "@/components/lux/lusha/types";

import { avisarNoConsole } from "@/lib/consoleDeErro";
/** Traduz os códigos de erro conhecidos do Oráculo para PT-BR. */
export function traduzirErroDeRevelacao(raw: string | undefined): string {
  if (!raw) return "Falha desconhecida ao revelar.";
  const code = raw.toLowerCase();
  if (code.includes("not_found") || code.includes("no_data"))
    return "Sem dados disponíveis para este decisor.";
  if (code.includes("credit"))
    return "Sem créditos suficientes no Oráculo para revelar.";
  if (code.includes("rate") || code.includes("429"))
    return "Limite de requisições atingido — tente novamente em instantes.";
  if (code.includes("unauthor") || code.includes("401") || code.includes("403"))
    return "Credenciais do Oráculo inválidas ou sem permissão.";
  if (code.includes("timeout")) return "Tempo esgotado ao consultar o Oráculo.";
  if (code.includes("network") || code.includes("fetch"))
    return "Falha de rede ao contatar o Oráculo.";
  if (code.includes("invalid"))
    return "Requisição inválida (contactId ou requestId expirado).";
  return raw;
}

const MAX_ATTEMPTS = 3;

function valeTentarDeNovo(raw?: string): boolean {
  if (!raw) return true;
  const c = raw.toLowerCase();
  return (
    c.includes("timeout") ||
    c.includes("network") ||
    c.includes("fetch") ||
    c.includes("rate") ||
    c.includes("429") ||
    c.includes("503") ||
    c.includes("502") ||
    c.includes("500") ||
    c.includes("temporarily")
  );
}

/** Persiste email/telefone revelado em lusha_contacts (por linkedin_url). */
export async function persistirRevelado(
  dm: DecisionMaker,
  entry: {
    emailAddresses?: { email: string; type: string | null }[];
    phoneNumbers?: { number: string; type: string | null }[];
  },
): Promise<void> {
  if (!dm.linkedin) return;
  const email = entry.emailAddresses?.[0]?.email ?? null;
  const phone = entry.phoneNumbers?.[0]?.number ?? null;
  if (!email && !phone) return;
  const update: TablesUpdate<"lusha_contacts"> = {
    // 'enriched' e não 'found': 'found' não existe na CHECK do banco nem no
    // StatusBadge. has_email/has_phone são colunas GENERATED — o banco calcula
    // sozinho a partir de email/phone_formatted. Escrever nelas dá 428C9.
    enrichment_status: "enriched",
    updated_at: new Date().toISOString(),
  };
  if (email) {
    update.email = email;
    update.email_source = "lusha_reveal";
  }
  if (phone) {
    update.phone_formatted = phone;
    update.phone_raw = phone;
    update.phone_source = "lusha_reveal";
  }
  if (entry.emailAddresses?.length)
    update.raw_leadcontact_email = entry.emailAddresses;
  if (entry.phoneNumbers?.length)
    update.raw_leadcontact_phone = entry.phoneNumbers;

  const { data, error } = await supabase
    .from("lusha_contacts")
    .update(update)
    .eq("linkedin_url", dm.linkedin)
    .select("id");
  if (error || !data?.length) {
    const motivo =
      error?.message ??
      "o banco não confirmou a gravação (sem permissão para este contato)";
    avisarNoConsole('query', "[lusha-reveal] falha ao persistir contato", motivo);
    toast({
      title: "Dados revelados, mas não salvos",
      description: `O contato foi revelado na tela, mas falhou ao gravar no banco: ${motivo}`,
      variant: "destructive",
    });
  }
}

export type RevelacaoDoDecisor = {
  emails: { email: string; type: string | null }[];
  phones: { number: string; type: string | null }[];
  error?: string;
};

/**
 * Revela email/telefone de um decisor no Oráculo pago, com até 3 tentativas e
 * backoff exponencial para falhas passageiras, e grava o resultado em
 * lusha_contacts.
 */
export function useRevelarDecisor({
  requestId,
  revelando,
  jaRevelado,
  onRevelado,
  onRevelando,
  organizationId,
}: {
  requestId: string | null;
  revelando: Set<string>;
  jaRevelado: Record<string, unknown>;
  onRevelado: (id: string, dado: RevelacaoDoDecisor) => void;
  onRevelando: (id: string, ativo: boolean) => void;
  /** E015: organizacao ativa da tela; o reveal pago cai nela, nao na padrao. */
  organizationId?: string | null;
}) {
  return useCallback(
    async (dm: DecisionMaker) => {
      if (!requestId) {
        toast({
          title: "Sessão de busca não encontrada",
          description: "Refaça a busca por domínio antes de revelar dados.",
          variant: "destructive",
        });
        return;
      }
      if (revelando.has(dm.id) || jaRevelado[dm.id]) return;

      onRevelando(dm.id, true);
      let attempt = 0;
      let lastError: string | undefined;
      try {
        while (attempt < MAX_ATTEMPTS) {
          attempt++;
          try {
            const { data, error } = await supabase.functions.invoke<{
              requestId: string;
              creditsCharged: number | null;
              totalRevealed: number;
              totalRequested: number;
              revealed: Array<{
                contactId: string;
                error?: string;
                emailAddresses?: { email: string; type: string | null }[];
                phoneNumbers?: {
                  number: string;
                  type: string | null;
                  doNotCall?: boolean | null;
                }[];
              }>;
            }>("lusha-reveal", {
              body: {
                requestId,
                contactIds: [dm.id],
                revealEmails: dm.hasEmail,
                revealPhones: dm.hasPhone,
                ...(organizationId ? { organization_id: organizationId } : {}),
              },
            });
            if (error) throw new Error(error.message || "network_error");
            const entry = data?.revealed?.find((r) => r.contactId === dm.id);
            if (!entry) throw new Error("no_data_returned");

            if (entry.error) {
              lastError = entry.error;
              if (valeTentarDeNovo(entry.error) && attempt < MAX_ATTEMPTS) {
                await new Promise((r) =>
                  setTimeout(r, 600 * 2 ** (attempt - 1)),
                );
                continue;
              }
              onRevelado(dm.id, {
                emails: [],
                phones: [],
                error: traduzirErroDeRevelacao(entry.error),
              });
              toast({
                title: `Falha ao revelar (${attempt}/${MAX_ATTEMPTS})`,
                description: `${dm.fullName}: ${traduzirErroDeRevelacao(entry.error)}`,
                variant: "destructive",
              });
              return;
            }

            onRevelado(dm.id, {
              emails: entry.emailAddresses ?? [],
              phones: entry.phoneNumbers ?? [],
            });
            await persistirRevelado(dm, entry);
            toast({
              title: "Dados revelados",
              description: `${dm.fullName}${data?.creditsCharged != null ? ` — ${data.creditsCharged} crédito(s) consumido(s)` : ""}${attempt > 1 ? ` (tentativa ${attempt})` : ""}.`,
            });
            return;
          } catch (innerErr) {
            lastError =
              innerErr instanceof Error ? innerErr.message : String(innerErr);
            if (attempt < MAX_ATTEMPTS && valeTentarDeNovo(lastError)) {
              await new Promise((r) => setTimeout(r, 600 * 2 ** (attempt - 1)));
              continue;
            }
            throw innerErr;
          }
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        onRevelado(dm.id, {
          emails: [],
          phones: [],
          error: traduzirErroDeRevelacao(msg),
        });
        toast({
          title: `Erro ao revelar (após ${attempt} tentativa(s))`,
          description: `${dm.fullName}: ${traduzirErroDeRevelacao(lastError ?? msg)}`,
          variant: "destructive",
        });
      } finally {
        onRevelando(dm.id, false);
      }
    },
    [requestId, revelando, jaRevelado, onRevelado, onRevelando, organizationId],
  );
}
