import { useResetOnChange } from "@/hooks/useSyncedState";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { db } from "@/integrations/supabase/withOrg";
import { exigirLinhaGravada } from "@/lib/write-guard";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { comoOpcional, normalizarTags } from "./stakeholder-form-utils";

export interface StakeholderEditavel {
  id: string;
  full_name: string;
  role: string | null;
  department: string | null;
  email: string | null;
  phone: string | null;
  linkedin_url: string | null;
  tags: string[] | null;
  notes: string | null;
}

interface Props {
  stakeholder: StakeholderEditavel | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * Empresa a que o contato passa a pertencer. Sem ela o registro nasce sem
   * vínculo e não aparece em nenhuma empresa; obrigatória na criação.
   */
  companyId?: string | null;
  /** Nome da empresa, só para o texto do cabeçalho. */
  companyNome?: string | null;
  /** Chamado depois de gravar, com o id do registro criado ou editado. */
  onSalvo?: (id: string) => void;
}

interface Formulario {
  full_name: string;
  role: string;
  department: string;
  email: string;
  phone: string;
  linkedin_url: string;
  notes: string;
  tags: string[];
}

const vazio: Formulario = {
  full_name: "",
  role: "",
  department: "",
  email: "",
  phone: "",
  linkedin_url: "",
  notes: "",
  tags: [],
};

export function StakeholderEditDialog({
  stakeholder,
  open,
  onOpenChange,
  companyId = null,
  companyNome = null,
  onSalvo,
}: Props) {
  const queryClient = useQueryClient();
  const criando = stakeholder === null;

  // Só na criação sem empresa em contexto: a tela de Stakeholder é global, não
  // vem de dentro de uma empresa, então é aqui que o contato ganha vínculo.
  const precisaEscolherEmpresa = criando && !companyId;

  const { data: empresas, isLoading: carregandoEmpresas } = useQuery({
    queryKey: ["empresas-para-stakeholder", precisaEscolherEmpresa],
    enabled: precisaEscolherEmpresa && open,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await db
        .from("companies")
        .select("id, name")
        .is("deleted_at", null)
        .order("name")
        .limit(500);
      if (error) throw error;
      return (data ?? []) as { id: string; name: string }[];
    },
  });

  // Abrir o dialogo recomeca o formulario a partir do registro (ou vazio, no cadastro).
  const [form, setForm] = useResetOnChange<Formulario>(
    `${stakeholder?.id ?? ""}|${open}`,
    () =>
      stakeholder
        ? {
            full_name: stakeholder.full_name ?? "",
            role: stakeholder.role ?? "",
            department: stakeholder.department ?? "",
            email: stakeholder.email ?? "",
            phone: stakeholder.phone ?? "",
            linkedin_url: stakeholder.linkedin_url ?? "",
            notes: stakeholder.notes ?? "",
            tags: stakeholder.tags ?? [],
          }
        : { ...vazio, tags: [] },
  );
  const [novaTag, setNovaTag] = useResetOnChange(`${stakeholder?.id ?? ""}|${open}`, "");
  const [empresaEscolhida, setEmpresaEscolhida] = useResetOnChange(`${stakeholder?.id ?? ""}|${open}`, "");

  // Sem empresa em contexto, o nome exibido no cabecalho vem da escolha feita
  // no proprio dialogo (a tela de Stakeholders e global).
  const nomeEmpresa =
    companyNome ??
    (empresaEscolhida
      ? empresas?.find((e) => e.id === empresaEscolhida)?.name ?? null
      : null);

  const salvar = useMutation({
    mutationFn: async (dados: Formulario) => {
      const nome = dados.full_name.trim();
      if (!nome) throw new Error("O nome é obrigatório");
      const campos = {
        full_name: nome,
        role: comoOpcional(dados.role),
        department: comoOpcional(dados.department),
        email: comoOpcional(dados.email),
        phone: comoOpcional(dados.phone),
        linkedin_url: comoOpcional(dados.linkedin_url),
        notes: comoOpcional(dados.notes),
        tags: normalizarTags(dados.tags),
      };
      if (stakeholder) {
        const { data, error } = await db
          .from("stakeholders")
          .update(campos)
          .eq("id", stakeholder.id)
          .select("id");
        if (error) throw error;
        exigirLinhaGravada(data, "Você não tem permissão para editar este contato.");
        return stakeholder.id;
      }
      const destino = companyId ?? (empresaEscolhida || null);
      if (!destino) {
        throw new Error("Escolha a empresa do contato");
      }
      // `organization_id` e `user_id` têm default no banco (organização ativa
      // e auth.uid()); a policy de INSERT exige papel sdr+ na organização.
      const { data, error } = await db
        .from("stakeholders")
        .insert({ ...campos, company_id: destino })
        .select("id")
        .single();
      if (error) throw error;
      return (data as { id: string }).id;
    },
    onSuccess: (id) => {
      toast({
        title: criando ? "Stakeholder criado" : "Stakeholder atualizado",
        description: form.full_name.trim(),
      });
      void queryClient.invalidateQueries({ queryKey: ["stakeholders"] });
      void queryClient.invalidateQueries({ queryKey: ["stakeholders-resumo"] });
      void queryClient.invalidateQueries({ queryKey: ["company-details"] });
      void queryClient.invalidateQueries({
        queryKey: ["company-stakeholders"],
      });
      onSalvo?.(id);
      onOpenChange(false);
    },
    onError: (err: Error) =>
      toast({
        title: "Erro ao salvar stakeholder",
        description: err.message,
        variant: "destructive",
      }),
  });

  const adicionarTag = () => {
    const atual = normalizarTags([...form.tags, novaTag]);
    if (atual.length === form.tags.length) {
      setNovaTag("");
      return;
    }
    setForm((f) => ({ ...f, tags: atual }));
    setNovaTag("");
  };

  const removerTag = (tag: string) =>
    setForm((f) => ({ ...f, tags: f.tags.filter((t) => t !== tag) }));

  const campo = (chave: keyof Formulario) => ({
    value: form[chave] as string,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [chave]: e.target.value })),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {criando ? "Novo stakeholder" : "Editar stakeholder"}
          </DialogTitle>
          <DialogDescription>
            {criando
              ? `Contato${nomeEmpresa ? ` da empresa ${nomeEmpresa}` : ""}: nome, cargo, tags e anotações.`
              : companyNome
                ? `Contato, cargo, tags e anotações de ${companyNome}.`
                : "Contato, cargo, tags e anotações deste contato na empresa."}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 py-2">
          {precisaEscolherEmpresa && (
            <div className="grid gap-1.5">
              <Label htmlFor="stk-empresa">Empresa *</Label>
              <Select
                value={empresaEscolhida}
                onValueChange={setEmpresaEscolhida}
                disabled={carregandoEmpresas}
              >
                <SelectTrigger id="stk-empresa">
                  <SelectValue
                    placeholder={
                      carregandoEmpresas
                        ? "Carregando empresas..."
                        : "Escolha a empresa"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {(empresas ?? []).map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      {e.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!carregandoEmpresas && (empresas ?? []).length === 0 && (
                <p className="text-[11px] text-muted-foreground">
                  Nenhuma empresa cadastrada ainda — cadastre uma em Empresas
                  para vincular contatos.
                </p>
              )}
            </div>
          )}

          <div className="grid gap-1.5">
            <Label htmlFor="stk-nome">Nome *</Label>
            <Input id="stk-nome" {...campo("full_name")} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="stk-cargo">Cargo</Label>
              <Input id="stk-cargo" {...campo("role")} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="stk-depto">Departamento</Label>
              <Input id="stk-depto" {...campo("department")} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="stk-email">E-mail</Label>
              <Input id="stk-email" type="email" {...campo("email")} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="stk-fone">Telefone</Label>
              <Input id="stk-fone" {...campo("phone")} />
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="stk-linkedin">LinkedIn</Label>
            <Input
              id="stk-linkedin"
              placeholder="https://linkedin.com/in/..."
              {...campo("linkedin_url")}
            />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="stk-tag">Tags</Label>
            <div className="flex gap-2">
              <Input
                id="stk-tag"
                value={novaTag}
                placeholder="Ex.: decisor, indicado por cliente"
                onChange={(e) => setNovaTag(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    adicionarTag();
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={adicionarTag}
                aria-label="Adicionar tag"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {form.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {form.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() => removerTag(tag)}
                      aria-label={`Remover tag ${tag}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="stk-notas">Anotações</Label>
            <Textarea id="stk-notas" rows={3} {...campo("notes")} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={() => salvar.mutate(form)}
            disabled={
              salvar.isPending || (precisaEscolherEmpresa && !empresaEscolhida)
            }
          >
            {salvar.isPending && (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            )}
            {criando ? "Criar" : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
