import * as React from "react";
import { Database, Eye, Radar, Send, Star, Zap } from "lucide-react";

// Extraido do CompanyDetailModal (N15 do ADR 021): icone e cor por tipo de
// evento da linha do tempo, usados na aba "Timeline".
export const timelineIcons: Record<string, React.ReactNode> = {
  outreach: <Send className="h-3 w-3" />,
  engagement: <Eye className="h-3 w-3" />,
  enrichment: <Database className="h-3 w-3" />,
  qualification: <Star className="h-3 w-3" />,
  workflow: <Zap className="h-3 w-3" />,
  discovery: <Radar className="h-3 w-3" />,
  signal: <Radar className="h-3 w-3" />,
};

export const timelineColors: Record<string, string> = {
  outreach: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  engagement: "bg-green-500/20 text-green-400 border-green-500/30",
  enrichment: "bg-purple-500/20 text-purple-400 border-purple-500/30",
  qualification: "bg-primary/20 text-primary border-primary/30",
  workflow: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  discovery: "bg-pink-500/20 text-pink-400 border-pink-500/30",
  signal: "bg-pink-500/20 text-pink-400 border-pink-500/30",
};
