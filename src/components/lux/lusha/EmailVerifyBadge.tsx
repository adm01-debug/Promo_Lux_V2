import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Loader2, ShieldCheck, ShieldX, ShieldAlert, Wand2 } from "lucide-react";
import { toast } from "@/lib/aviso";
import { cn } from "@/lib/utils";
import { traduzirErroTecnico } from "@/lib/mensagensDeErro";

interface VerifyResult {
  email: string;
  valid: boolean;
  score: number;
  issues: string[];
  checks: {
    format: boolean;
    domain_exists: boolean;
    has_mx: boolean;
    not_disposable: boolean;
    not_role_account: boolean;
    not_catch_all?: boolean;
  };
  smtp?: "entregavel" | "inexistente" | "catch_all" | "indefinido";
  domain_info?: {
    mx_records: string[];
    has_a_record: boolean;
  };
}

const CHECK_LABELS: { key: keyof VerifyResult["checks"]; label: string }[] = [
  { key: "format", label: "Formato válido" },
  { key: "domain_exists", label: "Domínio existe" },
  { key: "has_mx", label: "Aceita e-mail (MX)" },
  { key: "not_disposable", label: "Não é descartável" },
  { key: "not_role_account", label: "Não é conta de função" },
  { key: "not_catch_all", label: "Não é catch-all" },
];

/**
 * Checks que só existem depois da sondagem SMTP. Ficam fora da lista fixa para
 * que o tooltip não mostre "✕ catch-all" antes de a sondagem ter rodado.
 */
function checksVisiveis(result: VerifyResult) {
  return CHECK_LABELS.filter(({ key }) => key !== "not_catch_all" || result.smtp !== undefined);
}

function tone(r: VerifyResult) {
  if (r.valid && r.score >= 85) return { cls: "text-success border-success/40", Icon: ShieldCheck, label: "Verificado" };
  if (r.valid) return { cls: "text-primary border-primary/40", Icon: ShieldCheck, label: "Entregável" };
  if (r.score >= 40) return { cls: "text-warning border-warning/40", Icon: ShieldAlert, label: "Arriscado" };
  return { cls: "text-destructive border-destructive/40", Icon: ShieldX, label: "Não entregável" };
}

/**
 * Verifica entregabilidade de um e-mail individual via `email-verify`
 * (formato, domínio, MX, descartável, conta de função) e mostra score.
 * Clicar no badge executa a checagem.
 */
export function EmailVerifyBadge({
  email,
  contactId,
  podePermutar,
  className,
}: {
  email: string;
  /** Quando informado, o veredito é gravado no contato e o badge já abre com ele. */
  contactId?: string;
  /** Contato sem e-mail: oferece gerar candidatos por nome + domínio. */
  podePermutar?: boolean;
  className?: string;
}) {
  const verify = useMutation({
    mutationFn: async (target: string) => {
      const { data, error } = await supabase.functions.invoke("email-verify", {
        // check_smtp sonda a caixa no servidor de destino (pega catch-all e caixa
        // inexistente). Se a porta 25/587 estiver bloqueada na saida, a funcao
        // devolve `smtp: "indefinido"` e nao muda o veredicto.
        // contact_id faz a funcao gravar em lusha_contacts: sem isso o resultado
        // some ao fechar a tela e a campanha volta a mandar para caixa recusada.
        body: {
          email: target,
          check_mx: true,
          check_smtp: true,
          ...(contactId ? { contact_id: contactId } : {}),
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return data as VerifyResult;
    },
  });

  // PoC C: so oferece quando falta e-mail e temos com o que gerar candidatos.
  // Roda a sondagem SMTP real em varios enderecos, entao fica atras de um menu
  // explicito e nunca dispara sozinha.
  const qc = useQueryClient();
  const permutar = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("email-verify", {
        body: { permutar: true, contact_id: contactId, check_mx: true, check_smtp: true },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return data as {
        candidatos: { email: string; valid: boolean; smtp?: string }[];
        achado: string | null;
        motivo?: string;
      };
    },
    onSuccess: (d) => {
      if (d.achado) {
        toast.success(`E-mail encontrado: ${d.achado}`);
        qc.invalidateQueries({ queryKey: ["lusha-contacts"] });
      } else {
        toast.info(
          d.motivo === "sem_nome_sobrenome_ou_dominio"
            ? "Falta nome completo ou domínio da empresa para gerar candidatos."
            : `Nenhum dos ${d.candidatos.length} candidatos foi confirmado.`,
        );
      }
    },
    onError: (e: Error) => toast.error(`Falha na permutação: ${e.message}`),
  });

  if (podePermutar && contactId) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={() => !permutar.isPending && permutar.mutate()}
            className={cn("inline-flex items-center", className)}
            aria-label="Gerar e confirmar e-mail a partir do nome e do domínio"
          >
            <Badge
              variant="outline"
              className="text-[10px] gap-1 cursor-pointer text-muted-foreground"
            >
              {permutar.isPending ? (
                <Loader2 className="h-2.5 w-2.5 animate-spin" />
              ) : (
                <Wand2 className="h-2.5 w-2.5" />
              )}
              {permutar.isPending ? "Tentando..." : "Descobrir e-mail"}
            </Badge>
          </button>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-xs">
          {permutar.isError ? (
            <p className="text-xs">Falha: {traduzirErroTecnico((permutar.error as Error).message)}</p>
          ) : permutar.data ? (
            <div className="space-y-0.5">
              <p className="text-xs font-medium">
                {permutar.data.achado ? "Confirmado" : "Nenhum confirmado"}
              </p>
              <ul>
                {permutar.data.candidatos.map((c) => (
                  <li key={c.email} className="text-[11px]">
                    {c.valid && c.smtp === "entregavel" ? "✓" : "✕"} {c.email}
                    {c.smtp ? ` · ${c.smtp}` : ""}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-xs">
              Gera endereços a partir do nome e do domínio da empresa e sonda cada um no
              servidor de destino. Só grava o que o servidor confirmar.
            </p>
          )}
        </TooltipContent>
      </Tooltip>
    );
  }

  const result = verify.data;
  const visual = result ? tone(result) : null;
  const Icon = visual?.Icon ?? ShieldCheck;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={() => !verify.isPending && verify.mutate(email)}
          className={cn("inline-flex items-center", className)}
          aria-label={`Verificar entregabilidade de ${email}`}
        >
          <Badge
            variant="outline"
            className={cn("text-[10px] gap-1 cursor-pointer", visual?.cls ?? "text-muted-foreground")}
          >
            {verify.isPending ? (
              <Loader2 className="h-2.5 w-2.5 animate-spin" />
            ) : (
              <Icon className="h-2.5 w-2.5" />
            )}
            {verify.isPending ? "Checando..." : visualize(visual, result)}
          </Badge>
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="max-w-xs">
        {verify.isError ? (
          <p className="text-xs">Falha na verificação: {traduzirErroTecnico((verify.error as Error).message)}</p>
        ) : result ? (
          <div className="space-y-1">
            <p className="text-xs font-medium">
              {visual!.label} · {result.score}/100
            </p>
            <ul className="space-y-0.5">
              {checksVisiveis(result).map(({ key, label }) => (
                <li
                  key={key}
                  className={cn(
                    "text-[11px]",
                    result.checks[key] === undefined
                      ? "text-muted-foreground"
                      : result.checks[key]
                        ? "text-success"
                        : "text-destructive",
                  )}
                >
                  {result.checks[key] === undefined ? "–" : result.checks[key] ? "✓" : "✕"} {label}
                </li>
              ))}
            </ul>
            {!!result.issues.length && (
              <ul className="space-y-0.5 pt-1 border-t border-border/40">
                {result.issues.map((i) => (
                  <li key={i} className="text-[11px] text-warning">· {i}</li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <p className="text-xs">Clique para checar SPF, MX, descartável e conta de função.</p>
        )}
      </TooltipContent>
    </Tooltip>
  );
}

function visualize(visual: { label: string } | null, result: VerifyResult | undefined): string {
  if (!result) return "Verificar";
  return `${visual!.label} · ${result.score}`;
}