const seniorityConfig: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  "c-level": { label: "C-Level", color: "bg-primary/20 text-primary border-primary/40", icon: null },
  "vp": { label: "VP", color: "bg-warning/20 text-text-warning border-warning/40", icon: null },
  "director": { label: "Diretor", color: "bg-success/20 text-text-success border-success/40", icon: null },
  "manager": { label: "Gerente", color: "bg-info/20 text-text-info border-info/40", icon: null },
  "coordinator": { label: "Coordenador", color: "bg-primary/20 text-text-primary border-primary/40", icon: null },
  "senior": { label: "Sênior", color: "bg-info/20 text-text-info border-info/40", icon: null },
  "analyst": { label: "Analista", color: "bg-muted text-muted-foreground border-border/50", icon: null },
  "unknown": { label: "Outro", color: "bg-muted text-muted-foreground border-border/50", icon: null },
};

export const getSeniority = (s: string | null) => seniorityConfig[s || "unknown"] || seniorityConfig["unknown"];

export const getScoreGradient = (score: number) => {
  if (score >= 85) return "from-success to-success";
  if (score >= 70) return "from-primary to-warning";
  if (score >= 50) return "from-warning to-warning";
  return "from-destructive to-destructive";
};

export const getInitials = (name: string) => {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return parts[0].slice(0, 2).toUpperCase();
};
