import { useState, useCallback, createContext, useContext, useEffect } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { reordenaPassos } from "./reordenaPassos";
import {
  Trash2,
  ChevronUp,
  ChevronDown,
  GripVertical,
  Mail,
  Clock,
  GitBranch,
  Bell,
  Webhook,
  Tag,
  Globe,
  Database,
  Filter,
  Save,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { EmailTemplatePicker } from "@/components/lux/campaigns/EmailTemplatePicker";
import { configDoPassoDeEmail } from "@/components/automation/email-step-template";
import { WORKFLOW_TEMPLATES, passosDoModelo } from "@/components/automation/workflow-templates";
import type { WorkflowPhase } from "@/lib/api/workflows";

export type StepType =
  | "email"
  | "wait"
  | "condition"
  | "notify"
  | "webhook"
  | "tag"
  | "scrape"
  | "enrich"
  | "filter";

export interface WorkflowStep {
  id: string;
  type: StepType;
  label: string;
  config: Record<string, unknown>;
  /** Fase do motor; é o mesmo tipo que a API aceita desde a E041. */
  phase?: WorkflowPhase;
}

export interface WorkflowEditorProps {
  initialSteps?: WorkflowStep[];
  onSave?: (steps: WorkflowStep[]) => void;
  readOnly?: boolean;
  saving?: boolean;
  /** `true` quando quem edita não tem conta de e-mail pronta para enviar. */
  semContaDeEmail?: boolean;
  className?: string;
}

const STEP_META: Record<
  StepType,
  { icon: React.ReactNode; label: string; color: string; phase?: WorkflowPhase }
> = {
  scrape: {
    icon: <Globe className="h-3.5 w-3.5" />,
    label: "Coletar",
    color: "bg-info/20 text-info-text border-info/30",
    phase: "scrape",
  },
  enrich: {
    icon: <Database className="h-3.5 w-3.5" />,
    label: "Enriquecer",
    color: "bg-primary/20 text-primary-text border-primary/30",
    phase: "enrich",
  },
  filter: {
    icon: <Filter className="h-3.5 w-3.5" />,
    label: "Filtrar",
    color: "bg-warning/20 text-warning-text border-warning/30",
    phase: "ipc_score",
  },
  email: {
    icon: <Mail className="h-3.5 w-3.5" />,
    label: "Enviar Email",
    color: "bg-success/20 text-success-text border-success/30",
  },
  wait: {
    icon: <Clock className="h-3.5 w-3.5" />,
    label: "Aguardar",
    color: "bg-muted-foreground/20 text-muted-foreground border-muted-foreground/30",
  },
  condition: {
    icon: <GitBranch className="h-3.5 w-3.5" />,
    label: "Condição",
    color: "bg-warning/20 text-warning-text border-warning/30",
  },
  notify: {
    icon: <Bell className="h-3.5 w-3.5" />,
    label: "Notificar",
    color: "bg-primary/20 text-primary-text border-primary/30",
  },
  webhook: {
    icon: <Webhook className="h-3.5 w-3.5" />,
    label: "Webhook",
    color: "bg-info/20 text-info-text border-info/30",
  },
  tag: {
    icon: <Tag className="h-3.5 w-3.5" />,
    label: "Adicionar Tag",
    color: "bg-success/20 text-success-text border-success/30",
  },
};

function ConfigFields({
  step,
  onChange,
}: {
  step: WorkflowStep;
  onChange: (patch: Partial<WorkflowStep["config"]>) => void;
}) {
  const cfg = step.config;

  if (step.type === "scrape") {
    return (
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1 col-span-2">
          <Label className="text-[10px] text-muted-foreground">
            Keywords (vírgula)
          </Label>
          <Input
            value={(cfg.keywords as string) ?? ""}
            onChange={(e) => onChange({ keywords: e.target.value })}
            className="h-7 text-xs"
            placeholder="restaurantes, bares"
          />
        </div>
        <div className="space-y-1 col-span-2">
          <Label className="text-[10px] text-muted-foreground">
            Local (cidade/UF)
          </Label>
          <Input
            value={(cfg.location as string) ?? ""}
            onChange={(e) => onChange({ location: e.target.value })}
            className="h-7 text-xs"
            placeholder="São Paulo, SP"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[10px] text-muted-foreground">Raio (m)</Label>
          <Input
            type="number"
            value={(cfg.radius as number) ?? 10000}
            onChange={(e) =>
              onChange({ radius: parseInt(e.target.value) || 10000 })
            }
            className="h-7 text-xs"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[10px] text-muted-foreground">
            Profundidade
          </Label>
          <Input
            type="number"
            min={1}
            max={3}
            value={(cfg.depth as number) ?? 1}
            onChange={(e) => onChange({ depth: parseInt(e.target.value) || 1 })}
            className="h-7 text-xs"
          />
        </div>
      </div>
    );
  }

  if (step.type === "email") {
    return (
      <div className="space-y-2">
        <EmailTemplatePicker
          onApplyTemplate={(template, sequence) =>
            onChange(configDoPassoDeEmail(template, sequence))
          }
        />
        {typeof cfg.template_name === "string" && cfg.template_name ? (
          <p className="text-[10px] text-muted-foreground">
            Baseado no template: {cfg.template_name}
          </p>
        ) : null}
        <Input
          value={(cfg.subject as string) ?? ""}
          onChange={(e) => onChange({ subject: e.target.value })}
          placeholder="Assunto"
          className="h-7 text-xs"
        />
        <Textarea
          value={(cfg.body as string) ?? ""}
          onChange={(e) => onChange({ body: e.target.value })}
          placeholder="Corpo (use {{empresa}}, {{contato}}, {{cargo}}, {{cidade}}, {{segmento}})"
          className="text-xs min-h-[60px]"
        />
        <div className="space-y-1">
          <Label className="text-[10px] text-muted-foreground">Enviar para</Label>
          <Select
            value={cfg.alcance === "todas" ? "todas" : "primeira"}
            onValueChange={(v) => onChange({ alcance: v })}
          >
            <SelectTrigger className="h-7 text-xs" aria-label="Enviar para">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="primeira">Só a primeira empresa do fluxo</SelectItem>
              <SelectItem value="todas">Todas as empresas do fluxo com e-mail</SelectItem>
            </SelectContent>
          </Select>
          {cfg.alcance === "todas" && (
            <p className="text-[10px] text-muted-foreground">
              Até 200 empresas por execução. Quem já recebeu e-mail desta
              automação nos últimos 30 dias fica de fora.
            </p>
          )}
        </div>
      </div>
    );
  }

  if (step.type === "wait") {
    return (
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label className="text-[10px] text-muted-foreground">Duração</Label>
          <Input
            type="number"
            min={1}
            value={(cfg.amount as number) ?? 3}
            onChange={(e) =>
              onChange({ amount: parseInt(e.target.value) || 1 })
            }
            className="h-7 text-xs"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[10px] text-muted-foreground">Unidade</Label>
          <Select
            value={(cfg.unit as string) ?? "days"}
            onValueChange={(v) => onChange({ unit: v })}
          >
            <SelectTrigger className="h-7 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="hours">Horas</SelectItem>
              <SelectItem value="days">Dias</SelectItem>
              <SelectItem value="weeks">Semanas</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <p className="col-span-2 text-[10px] text-muted-foreground">
          O run pausa neste passo e retoma sozinho depois do prazo — os passos
          seguintes só rodam na volta.
        </p>
      </div>
    );
  }

  if (step.type === "condition" || step.type === "filter") {
    return (
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1 col-span-2">
          <Label className="text-[10px] text-muted-foreground">Campo</Label>
          <Select
            value={(cfg.field as string) ?? "ipc_score"}
            onValueChange={(v) =>
              onChange(
                v === "respondeu"
                  ? { field: v, operator: "eq", value: "false" }
                  : cfg.field === "respondeu"
                    ? { field: v, operator: "gte", value: "" }
                    : { field: v },
              )
            }
          >
            <SelectTrigger className="h-7 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ipc_score">IPC Score</SelectItem>
              <SelectItem value="sector">Setor</SelectItem>
              <SelectItem value="employees">Funcionários</SelectItem>
              <SelectItem value="email">Email</SelectItem>
              <SelectItem value="website">Site</SelectItem>
              <SelectItem value="respondeu">Respondeu ao e-mail</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {cfg.field === "respondeu" ? (
          <div className="space-y-1 col-span-2">
            <Label className="text-[10px] text-muted-foreground">Seguir com</Label>
            <Select
              value={cfg.value === "true" ? "true" : "false"}
              onValueChange={(v) => onChange({ operator: "eq", value: v })}
            >
              <SelectTrigger className="h-7 text-xs" aria-label="Seguir com">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="false">Quem não respondeu</SelectItem>
                <SelectItem value="true">Quem respondeu</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-[10px] text-muted-foreground">
              Vale depois de um passo de espera: é na volta que as respostas são
              conferidas.
            </p>
          </div>
        ) : (
        <>
        <div className="space-y-1">
          <Label className="text-[10px] text-muted-foreground">Operador</Label>
          <Select
            value={(cfg.operator as string) ?? "gte"}
            onValueChange={(v) => onChange({ operator: v })}
          >
            <SelectTrigger className="h-7 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="gte">≥</SelectItem>
              <SelectItem value="lte">≤</SelectItem>
              <SelectItem value="eq">==</SelectItem>
              <SelectItem value="contains">contém</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-[10px] text-muted-foreground">Valor</Label>
          <Input
            value={(cfg.value as string) ?? ""}
            onChange={(e) => onChange({ value: e.target.value })}
            className="h-7 text-xs"
          />
        </div>
        </>
        )}
      </div>
    );
  }

  if (step.type === "webhook") {
    return (
      <div className="space-y-2">
        <Input
          value={(cfg.url as string) ?? ""}
          onChange={(e) => onChange({ url: e.target.value })}
          placeholder="https://hooks.example.com/..."
          className="h-7 text-xs"
        />
        <Select
          value={(cfg.method as string) ?? "POST"}
          onValueChange={(v) => onChange({ method: v })}
        >
          <SelectTrigger className="h-7 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="POST">POST</SelectItem>
            <SelectItem value="GET">GET</SelectItem>
            <SelectItem value="PUT">PUT</SelectItem>
          </SelectContent>
        </Select>
      </div>
    );
  }

  if (step.type === "notify") {
    return (
      <Input
        value={(cfg.message as string) ?? ""}
        onChange={(e) => onChange({ message: e.target.value })}
        placeholder="Mensagem da notificação"
        className="h-7 text-xs"
      />
    );
  }

  if (step.type === "tag") {
    return (
      <Input
        value={(cfg.tag as string) ?? ""}
        onChange={(e) => onChange({ tag: e.target.value })}
        placeholder="nome-da-tag"
        className="h-7 text-xs"
      />
    );
  }

  return null;
}

const RAMO_LABEL: Record<string, string> = {
  herdar: "Seguir a última condição",
  sempre: "Sempre (ignora a condição)",
  se_verdadeiro: "Só se a condição foi atendida",
  se_falso: "Só se a condição NÃO foi atendida (else)",
};

function RamoDoPasso({
  ramo,
  onChange,
}: {
  ramo: string;
  onChange: (ramo: string) => void;
}) {
  return (
    <div className="space-y-1">
      <Label className="text-[10px] text-muted-foreground">
        Quando este passo roda
      </Label>
      <Select value={ramo} onValueChange={onChange}>
        <SelectTrigger className="h-7 text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(RAMO_LABEL).map(([valor, rotulo]) => (
            <SelectItem key={valor} value={valor} className="text-xs">
              {rotulo}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p className="text-[10px] text-muted-foreground">
        Use junto com um passo de Condição para montar o caminho "se / senão".
      </p>
    </div>
  );
}

function defaultConfig(type: StepType): Record<string, unknown> {
  switch (type) {
    case "scrape":
      return {
        keywords: "restaurantes",
        location: "",
        radius: 10000,
        depth: 1,
      };
    case "email":
      return { subject: "", body: "" };
    case "wait":
      return { amount: 3, unit: "days" };
    case "condition":
    case "filter":
      return { field: "ipc_score", operator: "gte", value: "50" };
    case "webhook":
      return { url: "", method: "POST" };
    case "notify":
      return { message: "" };
    case "tag":
      return { tag: "" };
    default:
      return {};
  }
}

/**
 * E102: um passo do editor que pode ser arrastado na vertical. O alça é o
 * único ponto que inicia o arraste — o resto do cartão continua respondendo
 * ao toque para expandir e editar.
 */
const AlcancaPasso = createContext<{
  refAlca: (no: HTMLElement | null) => void;
  listeners: Record<string, unknown> | undefined;
}>({ refAlca: () => {}, listeners: undefined });

function PassoOrdenavel({
  id,
  readOnly,
  children,
}: {
  id: string;
  readOnly: boolean;
  children: React.ReactNode;
}) {
  const { attributes, setNodeRef, setActivatorNodeRef, transform, transition, isDragging, listeners } =
    useSortable({ id, disabled: readOnly });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("rounded-md border bg-opacity-10 p-2.5", isDragging && "z-10 shadow-lg opacity-90")}
      data-passo-id={id}
      {...attributes}
    >
      <AlcancaPasso.Provider value={{ refAlca: setActivatorNodeRef, listeners }}>
        {children}
      </AlcancaPasso.Provider>
    </div>
  );
}

function PassoAlca({ indice, readOnly }: { indice: number; readOnly: boolean }) {
  const { refAlca, listeners } = useContext(AlcancaPasso);
  if (readOnly) return null;
  return (
    <span
      ref={refAlca}
      {...listeners}
      role="button"
      tabIndex={0}
      aria-label={`Mover o passo ${indice}`}
      className="shrink-0 cursor-grab text-muted-foreground active:cursor-grabbing"
    >
      <GripVertical className="h-4 w-4" />
    </span>
  );
}

export function WorkflowEditor({
  initialSteps = [],
  onSave,
  readOnly = false,
  saving = false,
  semContaDeEmail = false,
  className,
}: WorkflowEditorProps) {
  const [steps, setSteps] = useState<WorkflowStep[]>(initialSteps);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  // E393: num diálogo, "Salvar Workflow" precisa entregar os passos a quem monta
  // a criação; sem isso o botão só fechava os ajustes e "Criar & Ativar" ficava
  // travado (o pai só recebia a lista vazia).
  useEffect(() => {
    onSave?.(steps);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só quando a lista muda
  }, [steps]);

  const addStep = useCallback((type: StepType) => {
    const meta = STEP_META[type];
    const newStep: WorkflowStep = {
      id: `step-${Date.now()}`,
      type,
      label: meta.label,
      config: defaultConfig(type),
      ...(meta.phase ? { phase: meta.phase } : {}),
    };
    setSteps((prev) => [...prev, newStep]);
    setExpandedId(newStep.id);
  }, []);

  const updateStep = useCallback((id: string, patch: Partial<WorkflowStep>) => {
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }, []);

  const updateConfig = useCallback(
    (id: string, patch: Partial<WorkflowStep["config"]>) => {
      setSteps((prev) =>
        prev.map((s) =>
          s.id === id ? { ...s, config: { ...s.config, ...patch } } : s,
        ),
      );
    },
    [],
  );

  const removeStep = useCallback((id: string) => {
    setSteps((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const moveStep = useCallback((id: string, dir: -1 | 1) => {
    setSteps((prev) => {
      const idx = prev.findIndex((s) => s.id === id);
      if (idx < 0) return prev;
      const next = idx + dir;
      if (next < 0 || next >= prev.length) return prev;
      return arrayMove(prev, idx, next);
    });
  }, []);

  // E102: arrastar para reordenar, com o teclado do dnd-kit e os botões
  // subir/descer mantidos para quem preferir tecla.
  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const aoSoltar = useCallback((evento: DragEndEvent) => {
    const { active, over } = evento;
    if (!over) return;
    setSteps((prev) => reordenaPassos(prev, String(active.id), String(over.id)));
  }, []);


  return (
    <div className={cn("space-y-3", className)}>
      {semContaDeEmail && steps.some((s) => s.type === "email") && (
        <p
          role="alert"
          className="rounded-md border border-warning/40 bg-warning/10 px-2.5 py-1.5 text-xs text-warning-text"
        >
          Você não tem conta de e-mail conectada: os passos de e-mail vão
          falhar. Conecte uma em Integrações antes de ativar.
        </p>
      )}
      {!readOnly && steps.length === 0 && (
        <div className="flex items-center gap-2">
          <span className="text-[10px] uppercase tracking-widest text-muted-foreground shrink-0">
            Modelo
          </span>
          <Select
            onValueChange={(id) => {
              const t = WORKFLOW_TEMPLATES.find((x) => x.id === id);
              if (t) setSteps(passosDoModelo(t));
            }}
          >
            <SelectTrigger className="h-7 text-xs">
              <SelectValue placeholder="Começar de um modelo pronto" />
            </SelectTrigger>
            <SelectContent>
              {WORKFLOW_TEMPLATES.map((t) => (
                <SelectItem key={t.id} value={t.id} className="text-xs">
                  {t.nome} — {t.descricao}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {steps.length === 0 && (
        <div className="rounded-lg border border-dashed border-border/50 p-6 text-center text-xs text-muted-foreground">
          Nenhum passo configurado. Adicione etapas abaixo.
        </div>
      )}

      <DndContext sensors={sensores} collisionDetection={closestCenter} onDragEnd={aoSoltar}>
      <SortableContext items={steps.map((s) => s.id)} strategy={verticalListSortingStrategy}>
      <div className="space-y-2">
        {steps.map((step, idx) => {
          const meta = STEP_META[step.type];
          const isExpanded = expandedId === step.id;
          return (
            <PassoOrdenavel key={step.id} id={step.id} readOnly={readOnly}>
              <div className="flex items-center gap-2">
                <PassoAlca indice={idx + 1} readOnly={readOnly} />
                <span
                  className={cn(
                    "rounded px-1.5 py-0.5 text-[10px] font-medium border flex items-center gap-1 shrink-0",
                    meta.color,
                  )}
                >
                  {meta.icon}
                  {idx + 1}
                </span>
                <Input
                  value={step.label}
                  onChange={(e) =>
                    updateStep(step.id, { label: e.target.value })
                  }
                  disabled={readOnly}
                  className="h-7 text-xs flex-1 bg-background/60"
                />
                {!readOnly && (
                  <div className="flex gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0"
                      aria-label={isExpanded ? `Fechar ajustes do passo ${idx + 1}` : `Abrir ajustes do passo ${idx + 1}`}
                      aria-expanded={isExpanded}
                      onClick={() => setExpandedId(isExpanded ? null : step.id)}
                    >
                      <span className="text-[10px]">
                        {isExpanded ? "▲" : "▼"}
                      </span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0"
                      aria-label={`Mover o passo ${idx + 1} para cima`}
                      disabled={idx === 0}
                      onClick={() => moveStep(step.id, -1)}
                    >
                      <ChevronUp className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0"
                      aria-label={`Mover o passo ${idx + 1} para baixo`}
                      disabled={idx === steps.length - 1}
                      onClick={() => moveStep(step.id, 1)}
                    >
                      <ChevronDown className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0 text-destructive"
                      aria-label={`Remover o passo ${idx + 1}`}
                      onClick={() => removeStep(step.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                )}
              </div>
              {isExpanded && !readOnly && (
                <div className="mt-2 space-y-2 pl-1">
                  <ConfigFields
                    step={step}
                    onChange={(patch) => updateConfig(step.id, patch)}
                  />
                  {!STEP_META[step.type]?.phase && (
                    <RamoDoPasso
                      ramo={(step.config.ramo as string) ?? "herdar"}
                      onChange={(ramo) => updateConfig(step.id, { ramo })}
                    />
                  )}
                </div>
              )}
            </PassoOrdenavel>
          );
        })}
      </div>
      </SortableContext>
      </DndContext>

      {!readOnly && (
        <div className="space-y-2">
          <Label className="text-[10px] text-muted-foreground uppercase tracking-widest">
            Adicionar etapa
          </Label>
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(STEP_META) as StepType[]).map((type) => {
              const m = STEP_META[type];
              return (
                <Button
                  key={type}
                  variant="outline"
                  size="sm"
                  className={cn("text-xs h-7 gap-1 border", m.color)}
                  onClick={() => addStep(type)}
                >
                  {m.icon}
                  {m.label}
                </Button>
              );
            })}
          </div>
        </div>
      )}

      {onSave && !readOnly && (
        <Button
          onClick={() => onSave(steps)}
          disabled={saving || steps.length === 0}
          className="w-full gap-2"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {saving ? "Salvando..." : "Salvar Workflow"}
        </Button>
      )}
    </div>
  );
}
