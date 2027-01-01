import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useResetOnChange } from "@/hooks/useSyncedState";
import { Loader2, Pencil, MapPin, CheckCircle2, XCircle, Save, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/lux/FieldError";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { db, getActiveOrgId } from "@/integrations/supabase/withOrg";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { validateCompany } from "@/lib/schemas/company";
import { useUnsavedChanges } from "@/hooks/unsaved-changes-context";
import { OrgMismatchError } from "@/integrations/supabase/withOrg";
import { handleOrgError, runWithOrgRetry } from "@/lib/orgErrorHandler";
import type { TablesUpdate } from "@/integrations/supabase/types";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DESCRICAO_VISIBILIDADE, VISIBILIDADES, normalizarVisibilidade, ROTULO_VISIBILIDADE } from "@/lib/visibility";
import { geocodeLocation } from "@/components/lux/map/MapMarkerIcons";
import { supabase } from "@/integrations/supabase/client";

type GeoStatus = "idle" | "checking" | "found" | "not_found";

interface EditCompanyDialogProps {
  company: {
    id: string;
    name: string;
    cnpj?: string | null;
    sector: string;
    location: string;
    email?: string;
    phone?: string;
    website?: string;
    linkedin_url?: string;
    instagram_url?: string;
    employees: string;
    revenue: string;
    description?: string;
    version?: number;
    organization_id?: string | null;
    visibility?: string | null;
  } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type CamposEmpresa = {
  name: string;
  cnpj: string;
  sector: string;
  location: string;
  email: string;
  phone: string;
  website: string;
  linkedinUrl: string;
  instagramUrl: string;
  employees: string;
  revenue: string;
  description: string;
  visibility: string;
};

const CAMPOS_VAZIOS: CamposEmpresa = {
  name: "",
  cnpj: "",
  sector: "",
  location: "",
  email: "",
  phone: "",
  website: "",
  linkedinUrl: "",
  instagramUrl: "",
  employees: "",
  revenue: "",
  description: "",
  visibility: "org",
};

/**
 * Empresa que ainda nao tinha CNPJ e acabou de receber um: volta para a fila
 * de enriquecimento, senao o CNPJ novo nunca traz razao social, CNAE e
 * situacao cadastral. Dedupe igual ao do reenfileiramento diario.
 */
async function enfileirarEnriquecimento(cnpjLimpo: string): Promise<{ enfileirado: boolean; erro?: string }> {
  try {
    const { data, error } = await supabase.auth.getUser();
    if (!error) {
      const { data: pendente, error: erroConsulta } = await supabase
        .from("cnpj_enrich_queue")
        .select("id")
        .eq("cnpj", cnpjLimpo)
        .in("status", ["pending", "processing"])
        .limit(1)
        .maybeSingle();
      if (erroConsulta) return { enfileirado: false, erro: erroConsulta.message };
      if (pendente) return { enfileirado: true };
    }
    const { error: erroInsercao } = await supabase
      .from("cnpj_enrich_queue")
      .insert({ cnpj: cnpjLimpo, status: "pending", source: "cadastro-manual", requested_by: data?.user?.id ?? null });
    if (erroInsercao) return { enfileirado: false, erro: erroInsercao.message };
    return { enfileirado: true };
  } catch (e) {
    return { enfileirado: false, erro: e instanceof Error ? e.message : "Erro desconhecido" };
  }
}

export const EditCompanyDialog = ({ company, open, onOpenChange }: EditCompanyDialogProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { setHasUnsavedChanges, confirmNavigation } = useUnsavedChanges();
  const [saving, setSaving] = useState(false);
  const chaveFormulario = `${company?.id ?? ""}|${open}`;
  const [fieldErrors, setFieldErrors] = useResetOnChange<Record<string, string>>(chaveFormulario, {});

  // Os campos sao um unico rascunho que comeca do registro ao abrir o dialogo.
  const [campos, setCampos] = useResetOnChange<CamposEmpresa>(chaveFormulario, () =>
    company
      ? {
          name: company.name,
          cnpj: company.cnpj ?? "",
          sector: company.sector === "—" ? "" : company.sector,
          location: company.location === "—" ? "" : company.location,
          email: company.email ?? "",
          phone: company.phone ?? "",
          website: company.website ?? "",
          linkedinUrl: company.linkedin_url ?? "",
          instagramUrl: company.instagram_url ?? "",
          employees: company.employees === "—" ? "" : company.employees,
          revenue: company.revenue === "—" ? "" : company.revenue,
          description: company.description ?? "",
          visibility: normalizarVisibilidade(company.visibility),
        }
      : CAMPOS_VAZIOS,
  );
  const { name, cnpj, sector, location, email, phone, website, linkedinUrl, instagramUrl, employees, revenue, description, visibility } =
    campos ?? CAMPOS_VAZIOS;
  const atualizar = (campo: keyof CamposEmpresa) => (valor: string) =>
    setCampos((atual) => ({ ...(atual ?? CAMPOS_VAZIOS), [campo]: valor }));
  const setName = atualizar("name");
  const setCnpj = atualizar("cnpj");
  const setSector = atualizar("sector");
  const setLocation = atualizar("location");
  const setEmail = atualizar("email");
  const setPhone = atualizar("phone");
  const setWebsite = atualizar("website");
  const setLinkedinUrl = atualizar("linkedinUrl");
  const setInstagramUrl = atualizar("instagramUrl");
  const setEmployees = atualizar("employees");
  const setRevenue = atualizar("revenue");
  const setDescription = atualizar("description");
  const setVisibility = atualizar("visibility");

  const [geoStatus, setGeoStatus] = useResetOnChange<GeoStatus>(chaveFormulario, "idle");
  const [geoCoords, setGeoCoords] = useResetOnChange<{ lat: number; lng: number } | null>(chaveFormulario, null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [dirty, setDirty] = useResetOnChange(chaveFormulario, false);
  // Snapshot da organização do registro carregado (hidden field). Usado
  // para validar no submit que a org ativa não mudou enquanto o usuário
  // editava — bloqueia salvar registro de outra org.
  const [recordOrgId] = useResetOnChange<string | null>(chaveFormulario, () => company?.organization_id ?? null);
  const markDirty = useCallback(() => setDirty(true), [setDirty]);

  // Re-renderiza quando a org ativa muda (evento global emitido pelo
  // WorkspaceSwitcher / useOrganizations).
  const [activeOrgId, setActiveOrgIdState] = useState<string | null>(() => getActiveOrgId());
  useEffect(() => {
    if (!open) return;
    const sync = () => setActiveOrgIdState(getActiveOrgId());
    sync();
    window.addEventListener("lux:active-org-changed", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("lux:active-org-changed", sync);
      window.removeEventListener("storage", sync);
    };
  }, [open]);

  // Quando o usuário troca de organização ativa com o modal aberto,
  // fechamos imediatamente: o registro carregado pode pertencer a outra
  // org e qualquer edição passaria a ser inválida. Mostramos um toast
  // pedindo para recarregar o registro antes de continuar.
  const initialOrgRef = useRef<string | null>(null);
  useEffect(() => {
    if (!open) {
      initialOrgRef.current = null;
      return;
    }
    if (initialOrgRef.current === null) {
      initialOrgRef.current = activeOrgId;
      return;
    }
    if (activeOrgId !== initialOrgRef.current) {
      toast({
        title: "Organização ativa alterada",
        description:
          "O modal foi fechado para evitar edições cruzadas. Recarregue o registro na nova organização antes de continuar.",
        variant: "destructive",
      });
      setDirty(false);
      onOpenChange(false);
    }
  }, [open, activeOrgId, toast, onOpenChange, setDirty]);

  const orgMismatch = useMemo(
    () => Boolean(recordOrgId && activeOrgId && recordOrgId !== activeOrgId),
    [recordOrgId, activeOrgId],
  );
  const locked = orgMismatch;

  // Validação imediata ao abrir: se a org do registro não bate com a
  // org ativa, dispara o pipeline padrão de erro (toast + banner inline +
  // audit log) ANTES de o usuário poder editar qualquer campo. Os campos
  // já ficam `disabled` via `locked`, mas o feedback explícito impede
  // qualquer ambiguidade visual.
  const validatedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!open || !company) {
      validatedRef.current = null;
      return;
    }
    // Evita disparar o erro mais de uma vez por abertura/registro.
    const key = `${company.id}:${activeOrgId ?? ""}`;
    if (validatedRef.current === key) return;
    if (recordOrgId && activeOrgId && recordOrgId !== activeOrgId) {
      validatedRef.current = key;
      handleOrgError(
        new OrgMismatchError("companies", "update", activeOrgId, recordOrgId),
      );
    }
  }, [open, company, recordOrgId, activeOrgId]);

  // Sync local dirty flag with global guard while dialog is open
  useEffect(() => {
    setHasUnsavedChanges(open && dirty);
    return () => setHasUnsavedChanges(false);
  }, [open, dirty, setHasUnsavedChanges]);

  // Intercept dialog close to confirm if dirty
  const handleOpenChange = (next: boolean) => {
    if (!next && dirty) {
      confirmNavigation(() => {
        setDirty(false);
        onOpenChange(false);
      });
      return;
    }
    onOpenChange(next);
  };

  const handleLocationChange = useCallback((value: string) => {
    setLocation(value);
    setDirty(true);
    setGeoCoords(null);
    setFieldErrors((prev) => { const { location: _, ...rest } = prev; return rest; });
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!value.trim()) { setGeoStatus("idle"); return; }
    setGeoStatus("checking");
    debounceRef.current = setTimeout(async () => {
      const coords = await geocodeLocation(value.trim());
      if (coords) { setGeoStatus("found"); setGeoCoords(coords); }
      else setGeoStatus("not_found");
    }, 800);
  }, [setLocation, setDirty, setGeoCoords, setFieldErrors, setGeoStatus]);

  const handleSave = async () => {
    if (!company) return;

    // Defesa em profundidade: bloqueia salvar se a org do registro
    // (snapshot no load) não bate com a org ativa no momento do submit.
    const activeOrg = getActiveOrgId();
    if (recordOrgId && activeOrg && recordOrgId !== activeOrg) {
      toast({
        title: "Organização incompatível",
        description:
          "A organização ativa mudou. Recarregue o registro antes de salvar para evitar alterar dados de outra organização.",
        variant: "destructive",
      });
      return;
    }
    if (!activeOrg) {
      toast({
        title: "Organização não carregada",
        description: "Aguarde a organização ativa carregar antes de salvar.",
        variant: "destructive",
      });
      return;
    }

    const result = validateCompany({ name, cnpj, sector, location, email, phone, website, linkedin_url: linkedinUrl, instagram_url: instagramUrl, employees, revenue, description });
    if (!result.success) {
      setFieldErrors(result.errors);
      toast({ title: "Corrija os campos inválidos", variant: "destructive" });
      return;
    }
    setFieldErrors({});
    setSaving(true);
    try {
      const updateData: TablesUpdate<"companies"> = {
        name: name.trim(),
        cnpj: result.data.cnpj || null,
        sector: sector || null,
        location: location || null,
        email: email || null,
        phone: phone || null,
        website: website || null,
        linkedin_url: linkedinUrl || null,
        instagram_url: instagramUrl || null,
        employees: employees || null,
        // revenue é numérico no banco: o PostgREST converte o texto do form
        // (comportamento já em produção); texto inválido é rejeitado pelo banco.
        revenue: (revenue || null) as TablesUpdate<"companies">["revenue"],
        description: description || null,
        visibility: (visibility || "org") as TablesUpdate<"companies">["visibility"],
      };

      if (geoCoords) {
        updateData.lat = geoCoords.lat;
        updateData.lng = geoCoords.lng;
      }

      // Optimistic locking (R29): incrementa version e exige match no filtro.
      // Se outra sessão gravou primeiro, o update retorna 0 linhas → STALE_WRITE.
      const currentVersion = company.version;
      const { data: updated, error } = await runWithOrgRetry(async () => {
        let q = db.from("companies").update(
          currentVersion !== undefined
            ? { ...updateData, version: currentVersion + 1 }
            : updateData,
        ).eq("id", company.id);
        if (currentVersion !== undefined) q = q.eq("version", currentVersion);
        return await q.select("id").maybeSingle();
      }, "Salvar empresa");
      if (error) throw error;
      if (!updated) {
        toast({
          title: currentVersion !== undefined
            ? "Empresa foi atualizada por outra pessoa"
            : "Empresa não foi atualizada",
          description: currentVersion !== undefined
            ? "Recarregando os dados mais recentes…"
            : "Sem permissão para alterar esta empresa, ou o registro não está mais disponível.",
          variant: "destructive",
        });
        queryClient.invalidateQueries({ queryKey: ["companies-list"] });
        queryClient.invalidateQueries({ queryKey: ["company-details", company.id] });
        setDirty(false);
        onOpenChange(false);
        return;
      }

      toast({ title: "Empresa atualizada!", description: `"${name}" foi atualizada com sucesso.` });
      // CNPJ que a empresa não tinha: enfileira o enriquecimento para o campo
      // novo não ficar só com o número digitado.
      const cnpjAnterior = (company.cnpj ?? "").replace(/\D/g, "");
      const cnpjNovo = (result.data.cnpj ?? "").replace(/\D/g, "");
      if (cnpjAnterior.length !== 14 && cnpjNovo.length === 14) {
        const fila = await enfileirarEnriquecimento(cnpjNovo);
        if (!fila.enfileirado) {
          toast({
            title: "Empresa salva, mas não entrou na fila de enriquecimento",
            description: fila.erro ?? "Tente salvar novamente em instantes.",
            variant: "destructive",
          });
        }
      }
      queryClient.invalidateQueries({ queryKey: ["companies-list"] });
      queryClient.invalidateQueries({ queryKey: ["companies-map"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      setDirty(false);
      onOpenChange(false);
    } catch (err: unknown) {
      toast({ title: "Erro ao atualizar", description: err instanceof Error ? err.message : "Erro desconhecido", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const clearError = (field: string) => setFieldErrors((prev) => { const { [field]: _, ...rest } = prev; return rest; });

  if (!company) return null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[640px] max-h-[85dvh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pencil className="h-5 w-5 text-primary" />
            Editar Empresa
          </DialogTitle>
        </DialogHeader>
        {locked && (
          <div
            role="alert"
            className="mt-2 flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="space-y-0.5">
              <p className="font-medium">Edição bloqueada</p>
              <p className="text-xs text-destructive/90">
                Este registro pertence a outra organização. Volte para a organização
                original para editá-lo.
              </p>
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-4 mt-2 flex-1 min-h-0 overflow-y-auto -mx-1 px-1 py-1">
          <div className="col-span-2 sm:col-span-1">
            <Label htmlFor="editar-empresa-nome">Nome *</Label>
            <Input id="editar-empresa-nome" disabled={locked} value={name} onChange={(e) => { setName(e.target.value); markDirty(); clearError("name"); }} className={`mt-1 ${fieldErrors.name ? "border-destructive" : ""}`} />
            <FieldError message={fieldErrors.name} />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <Label htmlFor="editar-empresa-cnpj">CNPJ</Label>
            <Input id="editar-empresa-cnpj" disabled={locked} value={cnpj} onChange={(e) => { setCnpj(e.target.value); markDirty(); clearError("cnpj"); }} className={`mt-1 ${fieldErrors.cnpj ? "border-destructive" : ""}`} />
            <FieldError message={fieldErrors.cnpj} />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <Label htmlFor="editar-empresa-setor">Setor</Label>
            <Input id="editar-empresa-setor" disabled={locked} value={sector} onChange={(e) => { setSector(e.target.value); markDirty(); clearError("sector"); }} className={`mt-1 ${fieldErrors.sector ? "border-destructive" : ""}`} />
            <FieldError message={fieldErrors.sector} />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <Label htmlFor="editar-empresa-localizacao" className="flex items-center gap-1.5">
              Localização
              {geoStatus === "checking" && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
              {geoStatus === "found" && <CheckCircle2 className="h-3 w-3 text-success-text" />}
              {geoStatus === "not_found" && <XCircle className="h-3 w-3 text-destructive" />}
            </Label>
            <Input id="editar-empresa-localizacao" disabled={locked} value={location} onChange={(e) => handleLocationChange(e.target.value)} className={`mt-1 ${fieldErrors.location ? "border-destructive" : ""}`} />
            {geoStatus === "found" && geoCoords && (
              <p className="text-[10px] text-success-text mt-1 flex items-center gap-1 font-mono">
                <MapPin className="h-2.5 w-2.5" />
                {geoCoords.lat.toFixed(4)}, {geoCoords.lng.toFixed(4)}
              </p>
            )}
            <FieldError message={fieldErrors.location} />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <Label htmlFor="editar-empresa-email">Email</Label>
            <Input id="editar-empresa-email" disabled={locked} type="email" value={email} onChange={(e) => { setEmail(e.target.value); markDirty(); clearError("email"); }} className={`mt-1 ${fieldErrors.email ? "border-destructive" : ""}`} />
            <FieldError message={fieldErrors.email} />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <Label htmlFor="editar-empresa-telefone">Telefone</Label>
            <Input id="editar-empresa-telefone" disabled={locked} value={phone} onChange={(e) => { setPhone(e.target.value); markDirty(); clearError("phone"); }} className={`mt-1 ${fieldErrors.phone ? "border-destructive" : ""}`} />
            <FieldError message={fieldErrors.phone} />
          </div>
          <div className="col-span-2">
            <Label htmlFor="editar-empresa-website">Website</Label>
            <Input id="editar-empresa-website" disabled={locked} value={website} onChange={(e) => { setWebsite(e.target.value); markDirty(); clearError("website"); }} className={`mt-1 ${fieldErrors.website ? "border-destructive" : ""}`} />
            <FieldError message={fieldErrors.website} />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <Label htmlFor="editar-empresa-linkedin">LinkedIn</Label>
            <Input id="editar-empresa-linkedin" disabled={locked} value={linkedinUrl} onChange={(e) => { setLinkedinUrl(e.target.value); markDirty(); clearError("linkedin_url"); }} className={`mt-1 ${fieldErrors.linkedin_url ? "border-destructive" : ""}`} />
            <FieldError message={fieldErrors.linkedin_url} />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <Label htmlFor="editar-empresa-instagram">Instagram</Label>
            <Input id="editar-empresa-instagram" disabled={locked} value={instagramUrl} onChange={(e) => { setInstagramUrl(e.target.value); markDirty(); clearError("instagram_url"); }} className={`mt-1 ${fieldErrors.instagram_url ? "border-destructive" : ""}`} />
            <FieldError message={fieldErrors.instagram_url} />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <Label htmlFor="editar-empresa-funcionarios">Funcionários</Label>
            <Input id="editar-empresa-funcionarios" disabled={locked} value={employees} onChange={(e) => { setEmployees(e.target.value); markDirty(); clearError("employees"); }} className={`mt-1 ${fieldErrors.employees ? "border-destructive" : ""}`} />
            <FieldError message={fieldErrors.employees} />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <Label htmlFor="editar-empresa-faturamento">Faturamento</Label>
            <Input id="editar-empresa-faturamento" disabled={locked} value={revenue} onChange={(e) => { setRevenue(e.target.value); markDirty(); clearError("revenue"); }} className={`mt-1 ${fieldErrors.revenue ? "border-destructive" : ""}`} />
            <FieldError message={fieldErrors.revenue} />
          </div>
          <div className="col-span-2">
            <Label htmlFor="editar-empresa-visibilidade">Visibilidade</Label>
            <Select disabled={locked} value={visibility} onValueChange={(v) => { setVisibility(v); markDirty(); }}>
              <SelectTrigger id="editar-empresa-visibilidade" aria-label="Visibilidade" className="mt-1 h-9 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {VISIBILIDADES.map((v) => (
                  <SelectItem key={v} value={v}>{ROTULO_VISIBILIDADE[v]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[11px] text-muted-foreground mt-1">
              {DESCRICAO_VISIBILIDADE[normalizarVisibilidade(visibility)]}
            </p>
          </div>
          <div className="col-span-2">
            <Label htmlFor="editar-empresa-descricao">Descrição</Label>
            <Input id="editar-empresa-descricao" disabled={locked} value={description} onChange={(e) => { setDescription(e.target.value); markDirty(); clearError("description"); }} className={`mt-1 ${fieldErrors.description ? "border-destructive" : ""}`} />
            <FieldError message={fieldErrors.description} />
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => handleOpenChange(false)}>Cancelar</Button>
          <Button className="gap-2" onClick={handleSave} disabled={saving || locked}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? "Salvando..." : locked ? "Edição bloqueada" : "Salvar Alterações"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
