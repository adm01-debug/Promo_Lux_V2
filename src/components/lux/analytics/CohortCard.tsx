import { motion } from "framer-motion";
import { CalendarRange, Loader2 } from "lucide-react";
import { useCohort } from "./useCohort";
import { percentualDaCelula, rotuloDoMes } from "@/lib/cohort";

const CORES = [
  "bg-primary/70", "bg-primary/50", "bg-primary/35", "bg-primary/20",
  "bg-primary/10", "bg-secondary/40",
];

// F4: quanto de cada coorte de entrada virou negocio 0..5 meses depois.
export const CohortCard = () => {
  const { data, isLoading, error } = useCohort();
  const meses = data?.[0]?.conversoes.length ?? 6;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-lg p-4"
    >
      <div className="flex items-center gap-2 mb-1">
        <CalendarRange className="h-4 w-4 text-primary" />
        <h3 className="font-semibold text-foreground text-sm">Coortes de entrada</h3>
      </div>
      <p className="text-[11px] text-muted-foreground mb-3">
        Das empresas criadas em cada mes, quantas tiveram um negocio aberto nos meses seguintes.
      </p>

      {isLoading ? (
        <div className="flex items-center gap-2 text-xs text-muted-foreground py-6 justify-center">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Carregando coortes...
        </div>
      ) : error ? (
        <p className="text-xs text-destructive py-6 text-center">Nao foi possivel carregar as coortes.</p>
      ) : !data || data.length === 0 ? (
        <p className="text-xs text-muted-foreground py-6 text-center">
          Sem empresas com data de criacao para montar coortes.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="text-muted-foreground">
                <th className="text-left font-medium pb-2 pr-3">Entrada</th>
                <th className="text-right font-medium pb-2 pr-3">Empresas</th>
                {Array.from({ length: meses }, (_, i) => (
                  <th key={i} className="text-center font-medium pb-2 px-1">M{i}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((linha) => (
                <tr key={linha.mes}>
                  <td className="py-1 pr-3 text-foreground whitespace-nowrap">{rotuloDoMes(linha.mes)}</td>
                  <td className="py-1 pr-3 text-right font-mono text-muted-foreground">{linha.tamanho}</td>
                  {Array.from({ length: meses }, (_, i) => {
                    const pct = percentualDaCelula(linha, i);
                    const cor = pct === null ? "bg-secondary/20" : CORES[Math.min(CORES.length - 1, Math.floor(pct / 20))];
                    return (
                      <td key={i} className="py-1 px-1">
                        <div
                          className={`rounded ${cor} px-2 py-1 text-center font-mono text-foreground/90`}
                          title={`${linha.conversoes[i] ?? 0} de ${linha.tamanho} empresas`}
                        >
                          {pct === null ? "-" : `${pct}%`}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </motion.div>
  );
};
