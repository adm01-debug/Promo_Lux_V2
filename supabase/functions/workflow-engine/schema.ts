/**
 * Schemas de entrada do motor de workflows.
 *
 * Este endpoint é o único com mais de um corpo: a forma depende de `?action=`.
 * Por isso os schemas moram aqui, um por ação, e o `index.ts` escolhe o schema
 * no `case` correspondente. Eram declarações inline no `index.ts`; o conteúdo
 * de cada um não mudou.
 *
 * Mudança de comportamento, declarada: corpo que não é JSON deixa de estourar
 * no catch global (500 `internal_error`) e passa a 400 `json_invalido`, e a
 * falha de campo sai no formato único de 422 em vez do 400 com
 * `error.flatten().fieldErrors`. `retry-step` passa a exigir `step_id` como
 * texto não vazio — antes bastava ser verdadeiro, então um número passava.
 */

import { z } from "https://esm.sh/zod@3.23.8";
import {
  EVENTOS_DE_WORKFLOW,
  MAX_GATILHOS,
  type EventoDeWorkflow,
} from "./eventos.ts";

const EVENTOS = EVENTOS_DE_WORKFLOW as unknown as [
  EventoDeWorkflow,
  ...EventoDeWorkflow[],
];

export const CreateWorkflowSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().max(1000).optional().default(""),
  steps: z.array(z.record(z.unknown())).min(1).max(20),
  config: z.record(z.unknown()).default({}),
  /** Org alvo; se omitida usa a primeira organização do usuário. */
  organization_id: z.string().uuid("Invalid organization_id").optional(),
});

export const RunWorkflowSchema = z.object({
  workflow_id: z.string().uuid("Invalid workflow_id"),
  /**
   * Etapa 098: recalcula a pontuacao de empresas ja pontuadas.
   * Padrao `false`: o motor continua pontuando so `ipc_score = 0`, para nao
   * reprocessar 500 empresas em cada execucao agendada.
   */
  recalculate: z.boolean().optional().default(false),
});

export const ToggleStatusSchema = z.object({
  workflow_id: z.string().uuid("Invalid workflow_id"),
  new_status: z.enum(["active", "paused", "draft"]),
});

/**
 * Agenda do workflow: `config.schedule_minutes` e o que o agendador
 * (`run-scheduled`) le para decidir a janela entre execucoes. `null` remove a
 * chave e o workflow volta a rodar so pelo botao. Teto de 7 dias.
 */
export const UpdateScheduleSchema = z.object({
  workflow_id: z.string().uuid("Invalid workflow_id"),
  /** `0` = so pelo botao; `null` = volta ao padrao do motor (360 min). */
  schedule_minutes: z
    .number()
    .int()
    .min(0)
    .max(10080)
    .refine((m) => m === 0 || m >= 15, {
      message: "Use 0 (manual) ou pelo menos 15 minutos",
    })
    .nullable(),
});

export const GatilhoEventoSchema = z.object({
  event: z.enum(EVENTOS),
  filtro: z.record(z.string(), z.string()).optional(),
});

export const UpdateTriggersSchema = z.object({
  workflow_id: z.string().uuid("Invalid workflow_id"),
  triggers: z.array(GatilhoEventoSchema).max(MAX_GATILHOS),
});

export const EmitirEventoSchema = z.object({
  event: z.enum(EVENTOS),
  organization_id: z.string().uuid("Invalid organization_id").nullish(),
  contexto: z
    .record(
      z.string(),
      z.union([z.string(), z.number(), z.boolean(), z.null()]),
    )
    .optional(),
});

export const RecalculateSchema = z.object({
  organization_id: z.string().uuid("Invalid organization_id"),
});

/** `retry-step`: o `index.ts` só precisa saber qual etapa repetir. */
export const CorpoRetryStep = z.object({
  step_id: z.string().trim().min(1),
});

/** `delete`: o id pode vir do corpo ou de `?id=`; a checagem é a mesma. */
export const CorpoExclusao = z.object({
  workflow_id: z.string().uuid("Valid UUID required"),
});

export const ActionSchema = z.enum([
  "list",
  "create",
  "run",
  "run-scheduled",
  "resume",
  "retry-step",
  "toggle-status",
  "update-schedule",
  "update-triggers",
  "emitir-evento",
  "delete",
  "recalculate-scores",
]);
