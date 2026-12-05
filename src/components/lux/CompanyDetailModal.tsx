import { useState, useEffect } from "react";
import {
  Building2, MapPin, Tag, Globe, Mail, Phone, Radar, ExternalLink,
  Briefcase, DollarSign, Users, Star, Copy, Check, Send, Loader2,
  Eye, Clock, Zap, Database, User, Shield
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { LinkedinIcon as Linkedin } from "@/components/lux/icons/LinkedinIcon";
import { getScoreTextClass, getScoreBgClass } from "@/components/lux/company-filters-utils";
import { LuxImage } from "@/components/lux/LuxImage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { motion } from "framer-motion";
import { toast } from "@/hooks/use-toast";
import { useCompanyDetails } from "@/hooks/useCompanyDetails";
import { useCnpjEnrich } from "@/hooks/useCnpjEnrich";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { sanitizeUrl } from "@/lib/sanitize";
import { CompanyOpenHours } from "@/components/lux/CompanyOpenHours";
import { CompanyReviewsList } from "@/components/lux/CompanyReviewsList";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/integrations/supabase/withOrg";

interface Company {
  id: string;
  name: string;
  cnpj?: string;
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
}

const timelineIcons: Record<string, React.ReactNode> = {
  outreach: <Send className="h-3 w-3" />,
  engagement: <Eye className="h-3 w-3" />,
  enrichment: <Database className="h-3 w-3" />,
  qualification: <Star className="h-3 w-3" />,
  workflow: <Zap className="h-3 w-3" />,
  discovery: <Radar className="h-3 w-3" />,
  signal: <Radar className="h-3 w-3" />,
};

const timelineColors: Record<string, string> = {
  outreach: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  engagement: "bg-green-500/20 text-green-400 border-green-500/30",
  enrichment: "bg-purple-500/20 text-purple-400 border-purple-500/30",
  qualification: "bg-primary/20 text-primary border-primary/30",
  workflow: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  discovery: "bg-pink-500/20 text-pink-400 border-pink-500/30",
};

const getScoreColor = (score: number) => getScoreTextClass(score);

const getScoreBg = (score: number) => getScoreBgClass(score, "padrao");

const strengthColors: Record<string, string> = {
  high: "bg-success/20 text-success border-success/30",
  medium: "bg-primary/20 text-primary border-primary/30",
  low: "bg-muted text-muted-foreground",
};

const normalizeStrength = (s: string | null | undefined): "high" | "medium" | "low" => {
  const v = (s ?? "").toLowerCase();
  if (["high", "alta", "forte", "hot"].includes(v)) return "high";
  if (["low", "baixa", "fraca", "cold"].includes(v)) return "low";
  return "medium";
};

const strengthLabel = (s: "high" | "medium" | "low") =>
  s === "high" ? "🔥 Alta" : s === "medium" ? "Média" : "Baixa";

const EmptyTab = ({ text }: { text: string }) => (
  <div className="flex items-center justify-center py-12 text-center">
    <p className="text-xs text-muted-foreground">{text}</p>
  </div>
);


const CopyButton = ({ text }: { text: string }) => {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button
      onClick={handleCopy}
      aria-label={copied ? "Copiado" : `Copiar ${text}`}
      className="text-muted-foreground/50 hover:text-foreground transition-colors"
    >
      {copied ? <Check className="h-3 w-3 text-success" aria-hidden="true" /> : <Copy className="h-3 w-3" aria-hidden="true" />}
    </button>
  );
};

export const CompanyDetailModal = ({ company, open, onOpenChange }: CompanyDetailModalProps) => {
  const { data, isLoading } = useCompanyDetails(company?.id, open && !!company);
  const queryClient = useQueryClient();
  const { activeOrgId } = useActiveOrganization();
  const { enrich: enrichCnpj } = useCnpjEnrich();
  const [enriching, setEnriching] = useState(false);
  const [crmSyncing, setCrmSyncing] = useState(false);
  const [gmbData, setGmbData] = useState<{ open_hours: unknown; rating: number | null; review_count: number | null } | null>(null);

  useEffect(() => {
    if (!company?.id || !open) { setGmbData(null); return; }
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
  }, [company?.id, open]);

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

  const enrichCompany = async () => {
    if (!company.cnpj) {
      toast({ title: "CNPJ não cadastrado", description: "Cadastre o CNPJ da empresa para enriquecer pelo provedor.", variant: "destructive" });
      return;
    }
    setEnriching(true);
    try {
      const result = await enrichCnpj(company.cnpj);
      if (!result) {
        toast({ title: "Enriquecimento indisponível", description: "O provedor não retornou dados para este CNPJ. Tente novamente em alguns minutos.", variant: "destructive" });
        return;
      }
      const patch: Record<string, string> = {};
      if (!company.sector && result.sector) patch.sector = result.cnae_code ? `${result.sector} (CNAE ${result.cnae_code})` : result.sector;
      if (!company.location && result.location) patch.location = result.location;
      if (!company.email && result.email) patch.email = result.email;
      if (!company.phone && result.phone) patch.phone = result.phone;
      if (!company.employees && result.size) patch.employees = result.size;
      const filled = Object.keys(patch).length;
      // Envia `version` para o optimistic locking do withOrg (`.eq("version", ...)`):
      // se outro usuario salvou a empresa enquanto este modal estava aberto, o
      // UPDATE acerta 0 linhas em vez de sobrescrever o trabalho dele.
      // Sem `version` conhecida o withOrg nao aplica o `.eq("version", ...)`,
      // entao ela so vai quando ha valor.
      const { error } = await db
        .from("companies")
        .update({
          ...patch,
          enriched: true,
          ...(typeof company.version === "number" ? { version: company.version } : {}),
        })
        .eq("id", company.id);
      if (error) throw error;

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

  const addToCrm = async () => {
    if (!activeOrgId) {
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

  // `new URL()` lança com string vazia e derrubava o modal inteiro.
  const logoHost = (() => {
    try {
      return new URL(company.website || "").hostname || null;
    } catch {
      return null;
    }
  })();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl bg-card border-border/50 p-0 gap-0 max-h-[90vh] flex flex-col">

        {/* Header */}
        <div className="p-6 pb-4 flex-shrink-0">
          <DialogHeader>
            <div className="flex items-start gap-4">
              <div className="h-14 w-14 rounded-xl bg-secondary flex items-center justify-center flex-shrink-0 overflow-hidden">
                {logoHost ? (
                  <LuxImage
                    src={`https://logo.clearbit.com/${logoHost}`}
                    alt={company.name ? `Logo de ${company.name}` : ""}
                    className="h-full w-full object-cover"
                    fallbackIcon={<Building2 className="h-7 w-7 text-primary" />}
                  />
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
                  {company.cnpj && (
                    <Badge variant="outline" className="text-[10px] bg-secondary/50 font-mono">CNPJ: {company.cnpj}</Badge>
                  )}
                  {company.enriched ? (
                    <Badge variant="outline" className="text-[10px] bg-success/10 text-success border-success/30">Enriquecido</Badge>
                  ) : (
                    <Badge variant="outline" className="text-[10px] bg-muted text-muted-foreground">Pendente</Badge>
                  )}
                </div>
              </div>
              <div className="text-center flex-shrink-0">
                <div className={`h-14 w-14 rounded-xl border flex items-center justify-center font-mono font-bold text-xl ${getScoreColor(company.ipcScore)} ${getScoreBg(company.ipcScore)}`}>
                  {company.ipcScore}
                </div>
                <span className="text-[9px] text-muted-foreground mt-1 block">Score IPC</span>
              </div>
            </div>
          </DialogHeader>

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
            <TabsTrigger value="gmb" className="text-xs data-[state=active]:bg-primary/10 data-[state=active]:text-primary rounded-md gap-1.5">
              <MapPin className="h-3 w-3" /> Google
            </TabsTrigger>
          </TabsList>


          <div className="flex-1 overflow-y-auto">
            {/* Signals Tab */}
            <TabsContent value="signals" className="p-5 space-y-2 mt-0">
              {isLoading ? (
                <EmptyTab text="Carregando sinais..." />
              ) : signals.length === 0 ? (
                <EmptyTab text="Nenhum sinal de intenção registrado para esta empresa." />
              ) : (
                signals.map((signal, i) => {
                  const strength = normalizeStrength(signal.strength);
                  return (
                    <motion.div
                      key={signal.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="glass rounded-lg p-3 flex items-center gap-3"
                    >
                      <div className={`h-8 w-8 rounded-lg flex items-center justify-center border flex-shrink-0 ${strengthColors[strength]}`}>
                        <Radar className="h-3.5 w-3.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground">{signal.signal}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {signal.type}{signal.details ? ` — ${signal.details}` : ""}
                        </p>
                      </div>
                      <Badge variant="outline" className={`text-[10px] flex-shrink-0 ${strengthColors[strength]}`}>
                        {strengthLabel(strength)}
                      </Badge>
                    </motion.div>
                  );
                })
              )}
            </TabsContent>

            {/* Contacts Tab */}
            <TabsContent value="contacts" className="p-5 space-y-2 mt-0">
              {isLoading ? (
                <EmptyTab text="Carregando contatos..." />
              ) : contacts.length === 0 ? (
                <EmptyTab text="Nenhum contato encontrado. Enriqueça a empresa para descobrir stakeholders." />
              ) : (
                contacts.map((contact, i) => (
                  <motion.div
                    key={contact.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="glass rounded-lg p-3 flex items-center gap-3"
                  >
                    <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 text-xs font-bold text-primary">
                      {contact.full_name.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-foreground">{contact.full_name}</p>
                        {contact.linkedin_url && <Linkedin className="h-3 w-3 text-blue-400" />}
                        {(contact.confidence_score ?? 0) >= 70 && <Shield className="h-3 w-3 text-success" />}
                      </div>
                      {contact.role && <p className="text-[10px] text-muted-foreground">{contact.role}</p>}
                      {contact.email && (
                        <div className="flex items-center gap-1 mt-0.5">
                          <p className="text-[11px] text-foreground/80 font-mono truncate">{contact.email}</p>
                          <CopyButton text={contact.email} />
                        </div>
                      )}
                    </div>
                    <div className="flex gap-1 flex-shrink-0">
                      {contact.email && (
                        <Button size="icon" variant="ghost" className="h-7 w-7" title="Enviar email" asChild>
                          <a href={`mailto:${contact.email}`}><Mail className="h-3.5 w-3.5" /></a>
                        </Button>
                      )}
                      {contact.linkedin_url && (
                        <Button size="icon" variant="ghost" className="h-7 w-7" title="Ver LinkedIn" asChild>
                          <a href={contact.linkedin_url} target="_blank" rel="noopener noreferrer"><Linkedin className="h-3.5 w-3.5" /></a>
                        </Button>
                      )}
                    </div>
                  </motion.div>
                ))
              )}
            </TabsContent>

            {/* Timeline Tab */}
            <TabsContent value="timeline" className="p-5 mt-0">
              {isLoading ? (
                <EmptyTab text="Carregando histórico..." />
              ) : timeline.length === 0 ? (
                <EmptyTab text="Sem eventos registrados para esta empresa." />
              ) : (
                <div className="relative">
                  <div className="absolute left-[15px] top-2 bottom-2 w-px bg-border/30" />
                  <div className="space-y-4">
                    {timeline.map((entry, i) => (
                      <motion.div
                        key={entry.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.04 }}
                        className="flex gap-3 relative"
                      >
                        <div className={`h-[30px] w-[30px] rounded-full border flex items-center justify-center flex-shrink-0 z-10 ${timelineColors[entry.type] ?? timelineColors.discovery}`}>
                          {timelineIcons[entry.type] ?? timelineIcons.discovery}
                        </div>
                        <div className="flex-1 pb-1">
                          <p className="text-sm font-medium text-foreground leading-tight">{entry.action}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">{entry.detail}</p>
                          <p className="text-[10px] text-muted-foreground/60 mt-1">{entry.date}</p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}
            </TabsContent>

            {/* Tech Stack Tab */}
            <TabsContent value="tech" className="p-5 space-y-4 mt-0">
              <div>
                <h4 className="text-xs uppercase tracking-widest text-muted-foreground mb-3">Tecnologias Detectadas</h4>
                {technologies.length === 0 ? (
                  <p className="text-xs text-muted-foreground">Nenhuma tecnologia detectada para esta empresa.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {technologies.map((tech) => (
                      <Badge key={tech} variant="outline" className="text-xs bg-secondary/50 gap-1">
                        <Globe className="h-3 w-3 text-primary/70" />{tech}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
              <Separator className="bg-border/20" />
              <div className="grid grid-cols-2 gap-3">
                <div className="glass rounded-lg p-3 space-y-1">
                  <span className="text-[9px] uppercase tracking-widest text-muted-foreground">Website</span>
                  <p className="text-xs text-primary">{company.website || "N/A"}</p>

                </div>
                <div className="glass rounded-lg p-3 space-y-1">
                  <span className="text-[9px] uppercase tracking-widest text-muted-foreground">Fonte dos dados</span>
                  <p className="text-xs text-foreground">{company.source}</p>
                </div>
              </div>
            </TabsContent>

            {/* Google (GMB) Tab */}
            <TabsContent value="gmb" className="p-5 space-y-4 mt-0">
              {gmbData?.rating != null && (
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 fill-warning text-warning" />
                    <span className="font-mono text-foreground font-semibold">{gmbData.rating.toFixed(1)}</span>
                  </div>
                  {gmbData.review_count != null && (
                    <span>· {gmbData.review_count} avaliações totais</span>
                  )}
                </div>
              )}
              <CompanyOpenHours data={gmbData?.open_hours} />
              <div>
                <div className="text-xs font-medium text-foreground mb-2 flex items-center gap-1.5">
                  <Star className="h-3 w-3 text-primary" /> Avaliações recentes
                </div>
                <CompanyReviewsList companyId={company.id} />
              </div>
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
            onClick={enrichCompany}
            disabled={enriching}
            aria-busy={enriching}
            title={company.cnpj ? "Preencher campos vazios com dados oficiais do CNPJ" : "Cadastre o CNPJ para enriquecer"}
          >
            {enriching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Zap className="h-3.5 w-3.5" />}
            {enriching ? "Enriquecendo..." : "Enriquecer"}
          </Button>
          {company.website && (
            <Button size="sm" variant="ghost" className="gap-1.5 text-xs ml-auto" onClick={visitSite}>
              <ExternalLink className="h-3.5 w-3.5" />Visitar Site
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
