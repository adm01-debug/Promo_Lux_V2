import { Globe } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

interface TechStackTabProps {
  technologies: string[];
  website?: string;
  source: string;
}

export const TechStackTab = ({ technologies, website, source }: TechStackTabProps) => (
  <>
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
        <p className="text-xs text-primary">{website || "N/A"}</p>

      </div>
      <div className="glass rounded-lg p-3 space-y-1">
        <span className="text-[9px] uppercase tracking-widest text-muted-foreground">Fonte dos dados</span>
        <p className="text-xs text-foreground">{source}</p>
      </div>
    </div>
  </>
);
