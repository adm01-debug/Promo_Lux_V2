import { createContext, useCallback, useContext, useState } from "react";
import {
  Trash2,
  ChevronUp,
  ChevronDown,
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
  GripVertical,
} from "lucide-react";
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

// O passo do editor e o que o motor executa sao o mesmo contrato: o tipo
// canonico vive em `@/lib/api/workflows` e e reexportado aqui para nao
// divergirem (um campo em um e nao no outro quebrava a compilacao da tela).
import type { WorkflowPhase, WorkflowStep } from "@/lib/api/workflows";
export type { WorkflowStep };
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

export interface WorkflowEditorProps {
  initialSteps?: WorkflowStep[];
  onSave?: (steps: WorkflowStep[]) => void;
  readOnly?: boolean;
  saving?: boolean;
  className?: string;
}

const STEP_META: Record<
  StepType,
  { icon: React.ReactNode; label: string; color: string; phase?: string }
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
            onValueChange={(v) => onChange({ field: v })}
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
            </SelectContent>
          </Select>
        </div>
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
 * E102: cada passo pode ser arrastado para mudar de posicao. Os botoes subir e
 * descer continuam na linha, para quem usa teclado ou leitor de tela — o
 * arrasto usa o `KeyboardSensor` do dnd-kit, mas o botao e o caminho previsivel.
 *
 * O arraste comeca so na alca (`PassoAlca`): o resto do cartao continua
 * respondendo ao toque para expandir e editar.
 */
const AlcancaPasso = createContext<{
  refAlca: (no: HTMLElement | null) => void;
  listeners: Record<string, unknown> | undefined;
}>({ refAlca: () => {}, listeners: undefined });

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

function PassoArrastavel({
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
      className={cn(isDragging && "opacity-60")}
      {...attributes}
      data-passo-arrastavel={id}
      data-passo-id={id}
      aria-label={`Passo arrastavel ${id}`}
    >
      <AlcancaPasso.Provider value={{ refAlca: setActivatorNodeRef, listeners }}>
        {children}
      </AlcancaPasso.Provider>
    </div>
  );
}

/**
 * E102: nova ordem depois de soltar o passo `origem` sobre `destino`. Id
 * desconhecido ou igual devolve a mesma lista, para não mexer no que não mudou.
 */
export function reordenaPassos<T extends { id: string }>(
  passos: T[],
  origem: string,
  destino: string,
): T[] {
  if (origem === destino) return passos;
  const de = passos.findIndex((p) => p.id === origem);
  const para = passos.findIndex((p) => p.id === destino);
  if (de < 0 || para < 0) return passos;
  return arrayMove(passos, de, para);
}

export function WorkflowEditor({
  initialSteps = [],
  onSave,
  readOnly = false,
  saving = false,
  className,
}: WorkflowEditorProps) {
  const [steps, setSteps] = useState<WorkflowStep[]>(initialSteps);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const addStep = useCallback((type: StepType) => {
    const meta = STEP_META[type];
    const newStep: WorkflowStep = {
      id: `step-${Date.now()}`,
      type,
      label: meta.label,
      config: defaultConfig(type),
      ...(meta.phase ? { phase: meta.phase as WorkflowPhase } : {}),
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

  // Arrastar: troca a posicao do passo de origem com o de destino.
  const reordenarPasso = useCallback((origem: string, destino: string) => {
    if (origem === destino) return;
    setSteps((prev) => {
      const de = prev.findIndex((s) => s.id === origem);
      const para = prev.findIndex((s) => s.id === destino);
      if (de < 0 || para < 0) return prev;
      return arrayMove(prev, de, para);
    });
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const aoTerminarArrasto = useCallback(
    (evento: DragEndEvent) => {
      const { active, over } = evento;
      if (over) reordenarPasso(String(active.id), String(over.id));
    },
    [reordenarPasso],
  );

  const moveStep = useCallback((id: string, dir: -1 | 1) => {
    setSteps((prev) => {
      const idx = prev.findIndex((s) => s.id === id);
      if (idx < 0) return prev;
      const next = idx + dir;
      if (next < 0 || next >= prev.length) return prev;
      const arr = [...prev];
      [arr[idx], arr[next]] = [arr[next], arr[idx]];
      return arr;
    });
  }, []);


  return (
    <div className={cn("space-y-3", className)}>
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

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={aoTerminarArrasto}>
      <SortableContext items={steps.map((s) => s.id)} strategy={verticalListSortingStrategy}>
      <div className="space-y-2">
        {steps.map((step, idx) => {
          const meta = STEP_META[step.type];
          const isExpanded = expandedId === step.id;
          return (
            <PassoArrastavel key={step.id} id={step.id} readOnly={readOnly}>
            <div
              className={cn(
                "rounded-md border p-2.5",
                meta.color,
                "bg-opacity-10",
              )}
            >
              <div className="flex items-start gap-1.5">
                <PassoAlca indice={idx + 1} readOnly={readOnly} />
              <div className="flex items-center gap-2">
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
              </div>
            </div>
            </PassoArrastavel>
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
