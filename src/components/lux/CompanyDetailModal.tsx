import { useState, useEffect } from "react";
import { useResetOnChange } from "@/hooks/useSyncedState";
import {
  Building2, MapPin, Tag, Globe, Mail, Phone, Radar, ExternalLink,
  Briefcase, DollarSign, Users, Loader2,
  Clock, Zap, User, History, Camera, ShieldCheck, AlertTriangle
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { getScoreTextClass, getScoreBgClass, lifecycleBadgeClass, lifecycleLabel } from "@/components/lux/company-filters-utils";
import { getInitials } from "@/components/lux/stakeholders/stakeholder-utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/hooks/use-toast";
import { useCompanyDetails } from "@/hooks/useCompanyDetails";
import { useDemo } from "@/contexts/demo-context";
import { useCnpjEnrich } from "@/hooks/useCnpjEnrich";
import { useCompanyLifecycle } from "@/hooks/useCompanyLifecycle";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { sanitizeUrl } from "@/lib/sanitize";
import { exigirLinhaGravada } from "@/lib/write-guard";
import { CopyButton } from "@/components/lux/company-detail/CopyButton";
import { SignalsTab } from "@/components/lux/company-detail/tabs/SignalsTab";
import { ContactsTab } from "@/components/lux/company-detail/tabs/ContactsTab";
import { TimelineTab } from "@/components/lux/company-detail/tabs/TimelineTab";
import { TechStackTab } from "@/components/lux/company-detail/tabs/TechStackTab";
import { GoogleTab } from "@/components/lux/company-detail/tabs/GoogleTab";
import { LifecycleTab } from "@/components/lux/company-detail/tabs/LifecycleTab";
import { SocialTab } from "@/components/lux/company-detail/tabs/SocialTab";
import { ConsentTab } from "@/components/lux/company-detail/tabs/ConsentTab";
import { FirmographicsPanel } from "@/components/lux/company-detail/FirmographicsPanel";
import { AvisoSemCnpj } from "@/components/lux/company-detail/AvisoSemCnpj";

const getScoreColor = (score: number) => getScoreTextClass(score);

const getScoreBg = (score: number) => getScoreBgClass(score, "padrao");

import { supabase } from "@/integrations/supabase/client";
import { db, getActiveOrgId } from "@/integrations/supabase/withOrg";
import { camposDoEnriquecimento } from "@/lib/cnpjEnrichPatch";

interface Company {
  id: string;
  name: string;
  cnpj?: string | null;
  sector: string;
  location: string;
  ipcScore: number;
  source: string;
  website?: string;
  linkedin_url?: string;
  instagram_url?: string;
  employees: string;
  revenue: string;
  email?: string;
  phone?: string;
  description?: string;
  enriched: boolean;
  starred: boolean;
  /** Coluna `companies.version`, usada pelo optimistic locking do withOrg. */
  version?: number;
}

interface CompanyDetailModalProps {
  company: Company | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Posição da empresa na lista demo, para escolher o conjunto de exemplo. */
  demoIndex?: number;
  /** E101: abre o cadastro desta empresa para preencher o CNPJ. */
  onEditarEmpresa?: () => void;
}

export const CompanyDetailModal = ({ company, open, onOpenChange, demoIndex = 0, onEditarEmpresa }: CompanyDetailModalProps) => {
  const { isDemoMode } = useDemo();
  const { data, isLoading } = useCompanyDetails(company?.id, open && !!company, { ativo: isDemoMode, indice: demoIndex });
  const { data: ciclo, isLoading: cicloCarregando } = useCompanyLifecycle(company?.id, open && !!company);
  const queryClient = useQueryClient();
  const { activeOrgId } = useActiveOrganization();
  const { enrich: enrichCnpj } = useCnpjEnrich();
  const [enriching, setEnriching] = useState(false);
  // E101: CNPJ gravado nesta sessao. A prop `company` vem da lista e nao e
  // recarregada pelo modal, entao sem este estado o aviso continuaria na tela
  // depois de a pessoa preencher o CNPJ.
  const [cnpjGravado, setCnpjGravado] = useState<string | null>(null);
  const cnpjAtual = cnpjGravado ?? company?.cnpj ?? null;
  const [crmSyncing, setCrmSyncing] = useState(false);
  const [buscandoContato, setBuscandoContato] = useState(false);
  const chaveGmb = `${company?.id ?? ""}|${open}`;
  const [gmbData, setGmbData] = useResetOnChange<{ open_hours: unknown; rating: number | null; review_count: number | null } | null>(
    chaveGmb,
    null,
  );

  useEffect(() => {
    if (!company?.id || !open) return;
    // Sem organização ativa (modo demonstração) o `withOrg` lançaria
    // MissingOrgContextError e derrubava a tela de Empresas no ErrorBoundary.
    if (!getActiveOrgId()) return;
    let cancelled = false;
    db
      .from("companies")
      .select("open_hours, rating, review_count")
      .eq("id", company.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled && data) setGmbData(data as typeof gmbData);
      });
    return () => { cancelled = true; };
  }, [company?.id, open, setGmbData]);

  if (!company) return null;

  const contacts = data?.contacts ?? [];
  const signals = data?.signals ?? [];
  const timeline = data?.timeline ?? [];
  const technologies = data?.technologies ?? [];

  const visitSite = () => {
    const url = sanitizeUrl(company.website ?? "");
    if (!url) {
      toast({ title: "Site indisponível", description: "Esta empresa não tem um site válido cadastrado.", variant: "destructive" });
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const sendEmail = () => {
    const to = contacts.find((c) => c.email)?.email ?? company.email ?? "";
    if (!to) {
      toast({ title: "Sem e-mail", description: "Nenhum contato desta empresa tem e-mail cadastrado.", variant: "destructive" });
      return;
    }
    window.open(`mailto:${to}`, "_blank", "noopener,noreferrer");
  };

  /**
   * E101 / G02-D8: grava o CNPJ digitado na ficha e manda a empresa para o
   * enriquecimento pelo caminho que ja existe (`enrichCnpj` -> edge
   * `cnpj-enrich`, que enfileira em `cnpj_enrich_queue` quando precisa). Antes
   * disso, empresa sem CNPJ nao tinha como sair desse estado pela tela.
   */
  const salvarCnpj = async (cnpj: string) => {
    if (!company) return;
    const { data: gravado, error } = await db
      .from("companies")
      .update({ cnpj })
      .eq("id", company.id)
      .select("id");
    if (error) throw error;
    exigirLinhaGravada(
      gravado,
      "O CNPJ não foi gravado: sem permissão para alterar esta empresa ou ela foi modificada por outra pessoa.",
    );

    setCnpjGravado(cnpj);
    queryClient.invalidateQueries({ queryKey: ["companies-list"] });
    queryClient.invalidateQueries({ queryKey: ["company-details", company.id] });
    toast({ title: "CNPJ salvo", description: "Buscando os dados oficiais da empresa." });

    // Depois de gravar, segue para o enriquecimento. Falha aqui nao desfaz o
    // CNPJ: a rotina diaria recolhe a empresa por ter CNPJ valido.
    await enrichCompany(cnpj);
  };

  const enrichCompany = async (cnpjInformado?: string) => {
    const cnpjParaEnriquecer = cnpjInformado ?? cnpjAtual;
    if (!cnpjParaEnriquecer) {
      toast({ title: "CNPJ não cadastrado", description: "Cadastre o CNPJ da empresa para enriquecer pelo provedor.", variant: "destructive" });
      return;
    }
    setEnriching(true);
    try {
      const result = await enrichCnpj(cnpjParaEnriquecer);
      if (!result) {
        toast({ title: "Enriquecimento indisponível", description: "O provedor não retornou dados para este CNPJ. Tente novamente em alguns minutos.", variant: "destructive" });
        return;
      }
      const patch = camposDoEnriquecimento(company, result);
      const filled = Object.keys(patch).length;
      // Envia `version` para o optimistic locking do withOrg (`.eq("version", ...)`):
      // se outro usuario salvou a empresa enquanto este modal estava aberto, o
      // UPDATE acerta 0 linhas em vez de sobrescrever o trabalho dele.
      // Sem `version` conhecida o withOrg nao aplica o `.eq("version", ...)`,
      // entao ela so vai quando ha valor.
      const { data: gravado, error } = await db
        .from("companies")
        .update({
          ...patch,
          enriched: true,
          ...(typeof company.version === "number" ? { version: company.version } : {}),
        })
        .eq("id", company.id)
        .select("id");
      if (error) throw error;
      exigirLinhaGravada(
        gravado,
        "Os dados do CNPJ não foram gravados: sem permissão para alterar esta empresa ou ela foi modificada por outra pessoa.",
      );

      // Confere se o UPDATE realmente pegou: com version divergente ele acerta 0
      // linhas em silencio, e sem esta checagem a tela diria "enriquecida"
      // enquanto o banco segue com os dados do outro usuario.
      if (typeof company.version === "number") {
        const { data: atual, error: erroLeitura } = await db
          .from("companies")
          .select("version")
          .eq("id", company.id)
          .maybeSingle();
        if (erroLeitura) throw erroLeitura;
        if (atual && typeof atual.version === "number" && atual.version === company.version) {
          throw new Error("Esta empresa foi alterada por outra pessoa enquanto você enriquecia. Reabra o cadastro e tente novamente.");
        }
      }
      queryClient.invalidateQueries({ queryKey: ["companies-list"] });
      queryClient.invalidateQueries({ queryKey: ["company-details", company.id] });
      toast({
        title: "Empresa enriquecida",
        description: filled > 0 ? `${filled} campo(s) preenchido(s) com dados oficiais do CNPJ.` : "CNPJ conferido: nenhum campo vazio para preencher.",
      });
    } catch (err) {
      toast({ title: "Erro ao enriquecer", description: err instanceof Error ? err.message : "Falha ao salvar os dados enriquecidos.", variant: "destructive" });
    } finally {
      setEnriching(false);
    }
  };

  /**
   * E078 / D22-A: busca o e-mail de contato no site da empresa. A gravação é
   * feita pela edge `company-find-site-email`, que nunca sobrescreve um e-mail
   * já preenchido por uma pessoa.
   */
  const buscarContatoNoSite = async () => {
    setBuscandoContato(true);
    try {
      const { data: resp, error } = await supabase.functions.invoke<{
        encontrado?: string | null;
        gravado?: boolean;
        motivo?: string;
        error?: string;
        detail?: string;
      }>("company-find-site-email", { body: { company_id: company.id } });
      if (error) {
        const ctx = (error as { context?: Response }).context;
        const body = ctx ? await ctx.json().catch(() => null) : null;
        throw new Error(body?.detail ?? body?.error ?? error.message);
      }
      if (resp?.error) throw new Error(resp.detail ?? resp.error);
      if (!resp?.encontrado) {
        const motivo =
          resp?.motivo === "campo_ja_preenchido"
            ? "Esta empresa já tem e-mail cadastrado."
            : "O site da empresa não publica um e-mail de contato.";
        toast({ title: "Nenhum contato encontrado", description: motivo });
        return;
      }
      if (resp.gravado) {
        queryClient.invalidateQueries({ queryKey: ["companies-list"] });
        queryClient.invalidateQueries({ queryKey: ["company-details", company.id] });
      }
      toast({
        title: resp.gravado ? "Contato encontrado e salvo" : "Contato encontrado",
        description: resp.encontrado,
      });
    } catch (err) {
      toast({
        title: "Erro ao buscar contato",
        description: err instanceof Error ? err.message : "Falha ao ler o site da empresa.",
        variant: "destructive",
      });
    } finally {
      setBuscandoContato(false);
    }
  };

  const addToCrm = async () => {    if (!activeOrgId) {
      toast({ title: "Organização não selecionada", description: "Selecione uma organização para enviar ao CRM.", variant: "destructive" });
      return;
    }
    setCrmSyncing(true);
    try {
      const { data: resp, error } = await supabase.functions.invoke<{ error?: string; created?: number; updated?: number; failed?: number }>("hubspot-sync", {
        body: { org_id: activeOrgId, company_id: company.id },
      });
      if (error) {
        const ctx = (error as { context?: Response }).context;
        const body = ctx ? await ctx.json().catch(() => null) : null;
        throw new Error((body as { error?: string } | null)?.error ?? error.message);
      }
      if (resp?.error) throw new Error(resp.error);
      if (resp?.failed) throw new Error("O CRM recusou o envio. Confira a conexão do HubSpot nas integrações.");
      queryClient.invalidateQueries({ queryKey: ["company-details", company.id] });
      toast({
        title: resp?.created ? "Empresa criada no CRM" : "Empresa atualizada no CRM",
        description: "Sincronização com o HubSpot concluída.",
      });
    } catch (err) {
      toast({ title: "Erro ao enviar ao CRM", description: err instanceof Error ? err.message : "Falha na sincronização.", variant: "destructive" });
    } finally {
      setCrmSyncing(false);
    }
  };

  // E054 / I05-I15: o logo vinha de `logo.clearbit.com`, mas a política de
  // conteúdo do site não libera esse domínio — o navegador bloqueava e a ficha
  // mostrava sempre o ícone padrão. Sem contratar serviço de logo, o lugar
  // passa a mostrar as iniciais da empresa.
  const iniciais = getInitials(company.name || "");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl bg-card border-border/50 p-0 gap-0 max-h-[90vh] flex flex-col">

        {/* Header */}
        <div className="p-6 pb-4 flex-shrink-0">
          <DialogHeader>
            <div className="flex items-start gap-4">
              <div
                className="h-14 w-14 rounded-xl bg-secondary flex items-center justify-center flex-shrink-0 overflow-hidden"
                aria-hidden="true"
              >
                {iniciais ? (
                  <span className="text-lg font-bold text-primary tracking-tight">{iniciais}</span>
                ) : (
                  <Building2 className="h-7 w-7 text-primary" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <DialogTitle className="text-xl font-bold text-foreground">{company.name}</DialogTitle>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  <Badge variant="outline" className="text-xs gap-1 bg-secondary/50">
                    <Tag className="h-3 w-3" />{company.sector}
                  </Badge>
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <MapPin className="h-3 w-3" />{company.location}
                  </span>
                  <Badge variant="outline" className="text-[10px] bg-secondary/50 uppercase">{company.source}</Badge>
                  <Badge variant="outline" className={`text-[10px] ${lifecycleBadgeClass(ciclo?.stage)}`}>
                    Ciclo de vida: {lifecycleLabel(ciclo?.stage)}
                  </Badge>
                  {cnpjAtual && (
                    <Badge variant="outline" className="text-[10px] bg-secondary/50 font-mono">CNPJ: {cnpjAtual}</Badge>
                  )}
                  {company.enriched ? (
                    <Badge variant="outline" className="text-[10px] bg-success/10 text-success border-success/30">Enriquecido</Badge>
                  ) : (
                    <Badge variant="outline" className="text-[10px] bg-muted text-muted-foreground">Pendente</Badge>
                  )}
                </div>
                {!company.cnpj && (
                  <div
                    data-testid="aviso-sem-cnpj"
                    role="status"
                    className="mt-2 flex items-center gap-2 rounded-md border border-warning/30 bg-warning/10 px-2.5 py-1.5 text-[11px] text-warning"
                  >
                    <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0" />
                    <span className="flex-1">
                      Sem CNPJ: sem ele não há enriquecimento oficial, nem checagem de situação na Receita.
                    </span>
                    {onEditarEmpresa && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-6 px-2 text-[11px]"
                        onClick={onEditarEmpresa}
                      >
                        Preencher CNPJ
                      </Button>
                    )}
                  </div>
                )}
              </div>
              <div className="text-center flex-shrink-0">
                <div className={`h-14 w-14 rounded-xl border flex items-center justify-center font-mono font-bold text-xl ${getScoreColor(company.ipcScore)} ${getScoreBg(company.ipcScore)}`}>
                  {company.ipcScore}
                </div>
                <span className="text-[9px] text-muted-foreground mt-1 block">Score IPC</span>
              </div>
            </div>
          </DialogHeader>

          {/* E101 / G02-D8: sem CNPJ a empresa fica fora do enriquecimento
              automatico e do rodizio de carteira. O aviso existe para isso
              nao passar em branco. */}
          {!cnpjAtual && (
            <AvisoSemCnpj companyName={company.name} onSalvar={salvarCnpj} />
          )}

          {/* Quick info row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
            <div className="glass rounded-lg p-2.5 space-y-0.5">
              <span className="text-[9px] uppercase tracking-widest text-muted-foreground">Funcionários</span>
              <p className="text-xs font-medium text-foreground flex items-center gap-1">
                <Users className="h-3 w-3 text-primary/70" />{company.employees}
              </p>
            </div>
            <div className="glass rounded-lg p-2.5 space-y-0.5">
              <span className="text-[9px] uppercase tracking-widest text-muted-foreground">Faturamento</span>
              <p className="text-xs font-medium text-foreground flex items-center gap-1">
                <DollarSign className="h-3 w-3 text-primary/70" />{company.revenue}
              </p>
            </div>
            {company.email && (
              <div className="glass rounded-lg p-2.5 space-y-0.5">
                <span className="text-[9px] uppercase tracking-widest text-muted-foreground">Email</span>
                <p className="text-xs font-medium text-foreground flex items-center gap-1">
                  <Mail className="h-3 w-3 text-primary/70" />
                  <span className="truncate">{company.email}</span>
                  <CopyButton text={company.email} />
                </p>
              </div>
            )}
            {company.phone && (
              <div className="glass rounded-lg p-2.5 space-y-0.5">
                <span className="text-[9px] uppercase tracking-widest text-muted-foreground">Telefone</span>
                <p className="text-xs font-medium text-foreground flex items-center gap-1">
                  <Phone className="h-3 w-3 text-primary/70" />{company.phone}
                  <CopyButton text={company.phone} />
                </p>
              </div>
            )}
          </div>
          {company.description && (
            <p className="mt-4 text-sm text-muted-foreground line-clamp-2 italic">
              "{company.description}"
            </p>
          )}
        </div>

        <Separator className="bg-border/30 flex-shrink-0" />

        {/* Tabbed content */}
        <Tabs defaultValue="signals" className="flex-1 flex flex-col min-h-0">
          <TabsList className="w-full justify-start rounded-none border-b border-border/30 bg-transparent px-6 h-10 flex-shrink-0">
            <TabsTrigger value="signals" className="text-xs data-[state=active]:bg-primary/10 data-[state=active]:text-primary rounded-md gap-1.5">
              <Radar className="h-3 w-3" /> Sinais ({signals.length})
            </TabsTrigger>
            <TabsTrigger value="contacts" className="text-xs data-[state=active]:bg-primary/10 data-[state=active]:text-primary rounded-md gap-1.5">
              <User className="h-3 w-3" /> Contatos ({contacts.length})
            </TabsTrigger>
            <TabsTrigger value="timeline" className="text-xs data-[state=active]:bg-primary/10 data-[state=active]:text-primary rounded-md gap-1.5">
              <Clock className="h-3 w-3" /> Timeline ({timeline.length})
            </TabsTrigger>
            <TabsTrigger value="tech" className="text-xs data-[state=active]:bg-primary/10 data-[state=active]:text-primary rounded-md gap-1.5">
              <Globe className="h-3 w-3" /> Tech Stack
            </TabsTrigger>
            <TabsTrigger value="ciclo" className="text-xs data-[state=active]:bg-primary/10 data-[state=active]:text-primary rounded-md gap-1.5">
              <History className="h-3 w-3" /> Ciclo de vida ({ciclo?.transitions.length ?? 0})
            </TabsTrigger>
            <TabsTrigger value="gmb" className="text-xs data-[state=active]:bg-primary/10 data-[state=active]:text-primary rounded-md gap-1.5">
              <MapPin className="h-3 w-3" /> Google
            </TabsTrigger>
            <TabsTrigger value="social" className="text-xs data-[state=active]:bg-primary/10 data-[state=active]:text-primary rounded-md gap-1.5">
              <Camera className="h-3 w-3" /> Social
            </TabsTrigger>
            <TabsTrigger value="consent" className="text-xs data-[state=active]:bg-primary/10 data-[state=active]:text-primary rounded-md gap-1.5">
              <ShieldCheck className="h-3 w-3" /> Consentimento
            </TabsTrigger>
          </TabsList>


          <div className="flex-1 overflow-y-auto">
            {/* Signals Tab */}
            <TabsContent value="signals" className="p-5 space-y-2 mt-0">
              <FirmographicsPanel companyId={company.id} cnpj={cnpjAtual} />
              <Separator className="my-3" />
              <SignalsTab signals={signals} isLoading={isLoading} />
            </TabsContent>

            {/* Contacts Tab */}
            <TabsContent value="contacts" className="p-5 space-y-2 mt-0">
              <ContactsTab contacts={contacts} isLoading={isLoading} />
            </TabsContent>

            {/* Consent Tab — H16 */}
            <TabsContent value="consent" className="p-5 space-y-3 mt-0">
              <ConsentTab companyId={company.id} contacts={contacts} isLoading={isLoading} />
            </TabsContent>

            {/* Timeline Tab */}
            <TabsContent value="timeline" className="p-5 mt-0">
              <TimelineTab timeline={timeline} isLoading={isLoading} />
            </TabsContent>

            {/* Tech Stack Tab */}
            <TabsContent value="tech" className="p-5 space-y-4 mt-0">
              <TechStackTab technologies={technologies} website={company.website} source={company.source} />
            </TabsContent>

            {/* Google (GMB) Tab */}
            <TabsContent value="gmb" className="p-5 space-y-4 mt-0">
              <GoogleTab gmbData={gmbData} companyId={company.id} />
            </TabsContent>

            {/* Ciclo de vida Tab — item 29 */}
            <TabsContent value="ciclo" className="p-5 space-y-3 mt-0">
              <LifecycleTab ciclo={ciclo} isLoading={cicloCarregando} />
            </TabsContent>

            {/* Social Tab — gap D6 */}
            <TabsContent value="social" className="p-5 space-y-3 mt-0">
              <SocialTab instagramUrl={company.instagram_url} />
            </TabsContent>
          </div>
        </Tabs>


        <Separator className="bg-border/30 flex-shrink-0" />

        {/* Actions */}
        <div className="p-4 flex gap-2 flex-wrap flex-shrink-0">
          <Button size="sm" className="gap-1.5 text-xs" onClick={sendEmail}>
            <Mail className="h-3.5 w-3.5" />Enviar Email
          </Button>
          <Button size="sm" variant="outline" className="gap-1.5 text-xs" onClick={addToCrm} disabled={crmSyncing} aria-busy={crmSyncing}>
            {crmSyncing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Briefcase className="h-3.5 w-3.5" />}
            {crmSyncing ? "Enviando..." : "Adicionar ao CRM"}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5 text-xs"
            onClick={() => void enrichCompany()}
            disabled={enriching}
            aria-busy={enriching}
            title={cnpjAtual ? "Preencher campos vazios com dados oficiais do CNPJ" : "Cadastre o CNPJ para enriquecer"}
          >
            {enriching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Zap className="h-3.5 w-3.5" />}
            {enriching ? "Enriquecendo..." : "Enriquecer"}
          </Button>
          {company.website && !company.email && (
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 text-xs"
              onClick={buscarContatoNoSite}
              disabled={buscandoContato}
              aria-busy={buscandoContato}
              title="Ler o site da empresa e salvar o e-mail de contato encontrado"
            >
              {buscandoContato ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Globe className="h-3.5 w-3.5" />}
              {buscandoContato ? "Buscando..." : "Buscar contato no site"}
            </Button>
          )}
          {company.website && (
            <Button size="sm" variant="ghost" className="gap-1.5 text-xs ml-auto" onClick={visitSite}>
              <ExternalLink className="h-3.5 w-3.5" />Visitar Site
            </Button>
          )}        </div>
      </DialogContent>
    </Dialog>
  );
};
