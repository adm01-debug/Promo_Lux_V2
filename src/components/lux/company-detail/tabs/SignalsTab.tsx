import { motion } from "framer-motion";
import { Radar } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { CompanySignal } from "@/hooks/useCompanyDetails";
import { normalizeStrength, strengthColors, strengthLabel } from "@/components/lux/company-detail/strength";
import { EmptyTab } from "./EmptyTab";

interface SignalsTabProps {
  signals: CompanySignal[];
  isLoading: boolean;
}

export const SignalsTab = ({ signals, isLoading }: SignalsTabProps) => {
  if (isLoading) return <EmptyTab text="Carregando sinais..." />;
  if (signals.length === 0) return <EmptyTab text="Nenhum sinal de intenção registrado para esta empresa." />;

  return (
    <>
      {signals.map((signal, i) => {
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
      })}
    </>
  );
};
