import { motion } from "framer-motion";
import { useState } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DataError } from "@/components/lux/DataError";
import { AnimatedCounter } from "./AnimatedCounter";
import { CustomTooltip } from "./AnalyticsChartTooltip";
import { useAtribuicao } from "./useAtribuicao";
import { ROTULO_DO_CANAL, type ModeloAtribuicao } from "@/lib/attribution";

const cardVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.1, duration: 0.4 } }),
};

const MODELOS: { id: ModeloAtribuicao; rotulo: string; ajuda: string }[] = [
  { id: "primeiro", rotulo: "Primeiro toque", ajuda: "Credita a campanha que falou com a empresa pela primeira vez" },
  { id: "ultimo", rotulo: "Ultimo toque", ajuda: "Credita a campanha mais recente antes do fechamento" },
  { id: "linear", rotulo: "Linear", ajuda: "Divide a receita entre todas as campanhas que tocaram a empresa" },
];

const moeda = (valor: number) =>
  valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

export const AttributionTab = () => {
  const [modelo, setModelo] = useState<ModeloAtribuicao>("ultimo");
  const { data, isLoading, error, refetch } = useAtribuicao(modelo);

  const modeloAtual = MODELOS.find((m) => m.id === modelo) ?? MODELOS[1];

  return (
    <div className="space-y-6">
      <motion.div custom={0} variants={cardVariants} initial="hidden" animate="visible" className="glass rounded-lg p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-1">Atribuicao de receita por campanha</h3>
            <p className="text-xs text-muted-foreground">{modeloAtual.ajuda}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {MODELOS.map((m) => (
              <Button
                key={m.id}
                size="sm"
                variant={modelo === m.id ? "default" : "outline"}
                className="text-xs"
                onClick={() => setModelo(m.id)}
              >
                {m.rotulo}
              </Button>
            ))}
          </div>
        </div>
      </motion.div>

      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {[0, 1, 2].map((i) => (
            <div key={i} className="glass rounded-lg p-5">
              <Skeleton className="h-4 w-24 mb-3" />
              <Skeleton className="h-8 w-32" />
            </div>
          ))}
        </div>
      ) : error ? (
        <DataError message="Nao foi possivel calcular a atribuicao das campanhas." onRetry={() => refetch()} />
      ) : data ? (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <motion.div custom={1} variants={cardVariants} initial="hidden" animate="visible" className="glass rounded-lg p-5">
              <h3 className="text-sm font-semibold text-foreground mb-1">Receita atribuida</h3>
              <p className="text-xs text-muted-foreground mb-3">Negocios ganhos ligados a uma campanha</p>
              <p className="text-2xl font-mono font-bold text-foreground">{moeda(data.receitaAtribuida)}</p>
              <p className="text-[11px] text-muted-foreground mt-1">
                de {moeda(data.receitaTotal)} ganhos no periodo
              </p>
            </motion.div>

            <motion.div custom={2} variants={cardVariants} initial="hidden" animate="visible" className="glass rounded-lg p-5">
              <h3 className="text-sm font-semibold text-foreground mb-1">Sem campanha</h3>
              <p className="text-xs text-muted-foreground mb-3">Receita que veio de outro canal</p>
              <p className="text-2xl font-mono font-bold text-foreground">{moeda(data.receitaSemAtribuicao)}</p>
              <p className="text-[11px] text-muted-foreground mt-1">
                <AnimatedCounter value={data.negociosSemAtribuicao} /> negocios sem toque de campanha
              </p>
            </motion.div>

            <motion.div custom={3} variants={cardVariants} initial="hidden" animate="visible" className="glass rounded-lg p-5">
              <h3 className="text-sm font-semibold text-foreground mb-1">Cobertura</h3>
              <p className="text-xs text-muted-foreground mb-3">Parcela da receita explicada por campanhas</p>
              <p className="text-2xl font-mono font-bold text-foreground">
                {data.receitaTotal > 0 ? Math.round((data.receitaAtribuida / data.receitaTotal) * 100) : 0}%
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">
                <AnimatedCounter value={data.campanhas.length} /> campanhas com receita
              </p>
            </motion.div>
          </div>

          {data.canais && data.canais.length > 0 && (
            <motion.div custom={4} variants={cardVariants} initial="hidden" animate="visible" className="glass rounded-lg p-5">
              <h3 className="text-sm font-semibold text-foreground mb-1">Receita por canal</h3>
              <p className="text-xs text-muted-foreground mb-4">
                Ligação, reunião, LinkedIn e e-mail passam a contar como toque, além da campanha.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-muted-foreground border-b border-border/50">
                      <th className="text-left font-medium py-2">Canal</th>
                      <th className="text-right font-medium py-2">Negócios</th>
                      <th className="text-right font-medium py-2">Toques</th>
                      <th className="text-right font-medium py-2">Receita</th>
                      <th className="text-right font-medium py-2">Participação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.canais.map((c) => (
                      <tr key={c.canal} className="border-b border-border/20">
                        <td className="py-2 text-foreground">{ROTULO_DO_CANAL[c.canal]}</td>
                        <td className="py-2 text-right font-mono text-foreground">{c.negocios}</td>
                        <td className="py-2 text-right font-mono text-muted-foreground">{c.toques}</td>
                        <td className="py-2 text-right font-mono text-foreground">{moeda(c.receita)}</td>
                        <td className="py-2 text-right font-mono text-foreground">{c.participacao.toFixed(1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}

          {data.campanhas.length === 0 ? (
            <div className="glass rounded-lg p-10 text-center">
              <p className="text-sm text-muted-foreground">
                Nenhuma campanha tocou as empresas dos negocios ganhos neste periodo.
              </p>
            </div>
          ) : (
            <>
              <motion.div custom={4} variants={cardVariants} initial="hidden" animate="visible" className="glass rounded-lg p-5">
                <h3 className="text-sm font-semibold text-foreground mb-1">Receita por campanha</h3>
                <p className="text-xs text-muted-foreground mb-4">Modelo: {modeloAtual.rotulo.toLowerCase()}</p>
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.campanhas.slice(0, 8)} layout="vertical" barSize={18}>
                      <XAxis type="number" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                      <YAxis
                        dataKey="campanha"
                        type="category"
                        tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                        axisLine={false}
                        tickLine={false}
                        width={150}
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="receita" fill="hsl(var(--success))" radius={[0, 4, 4, 0]} name="Receita" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>

              <motion.div custom={5} variants={cardVariants} initial="hidden" animate="visible" className="glass rounded-lg p-5">
                <h3 className="text-sm font-semibold text-foreground mb-4">Detalhe por campanha</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-muted-foreground border-b border-border/50">
                        <th className="text-left font-medium py-2">Campanha</th>
                        <th className="text-right font-medium py-2">Negocios</th>
                        <th className="text-right font-medium py-2">Toques</th>
                        <th className="text-right font-medium py-2">Receita</th>
                        <th className="text-right font-medium py-2">Participacao</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.campanhas.map((c) => (
                        <tr key={c.campaignId} className="border-b border-border/20">
                          <td className="py-2 text-foreground">{c.campanha}</td>
                          <td className="py-2 text-right font-mono text-foreground">{c.negocios}</td>
                          <td className="py-2 text-right font-mono text-muted-foreground">{c.toques}</td>
                          <td className="py-2 text-right font-mono text-foreground">{moeda(c.receita)}</td>
                          <td className="py-2 text-right font-mono text-foreground">{c.participacao.toFixed(1)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            </>
          )}
        </>
      ) : null}
    </div>
  );
};