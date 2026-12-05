import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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
}: Props) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<Formulario>(vazio);
  const [novaTag, setNovaTag] = useState("");

  useEffect(() => {
    if (!stakeholder) return;
    setForm({
      full_name: stakeholder.full_name ?? "",
      role: stakeholder.role ?? "",
      department: stakeholder.department ?? "",
      email: stakeholder.email ?? "",
      phone: stakeholder.phone ?? "",
      linkedin_url: stakeholder.linkedin_url ?? "",
      notes: stakeholder.notes ?? "",
      tags: stakeholder.tags ?? [],
    });
    setNovaTag("");
  }, [stakeholder]);

  const salvar = useMutation({
    mutationFn: async (dados: Formulario) => {
      if (!stakeholder) throw new Error("Stakeholder não selecionado");
      const nome = dados.full_name.trim();
      if (!nome) throw new Error("O nome é obrigatório");
      const { error } = await db
        .from("stakeholders")
        .update({
          full_name: nome,
          role: comoOpcional(dados.role),
          department: comoOpcional(dados.department),
          email: comoOpcional(dados.email),
          phone: comoOpcional(dados.phone),
          linkedin_url: comoOpcional(dados.linkedin_url),
          notes: comoOpcional(dados.notes),
          tags: normalizarTags(dados.tags),
        })
        .eq("id", stakeholder.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Stakeholder atualizado",
        description: stakeholder?.full_name,
      });
      void queryClient.invalidateQueries({ queryKey: ["stakeholders"] });
      void queryClient.invalidateQueries({ queryKey: ["stakeholders-resumo"] });
      void queryClient.invalidateQueries({ queryKey: ["company-details"] });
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
          <DialogTitle>Editar stakeholder</DialogTitle>
          <DialogDescription>
            Contato, cargo, tags e anotações deste contato na empresa.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 py-2">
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
            disabled={salvar.isPending}
          >
            {salvar.isPending && (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            )}
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
