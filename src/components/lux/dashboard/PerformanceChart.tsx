import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useThemeColors } from "@/hooks/useThemeColors";

interface ChartPoint {
  day: string;
  raspadas: number;
  qualificadas: number;
}

interface TooltipPayloadItem {
  dataKey: string;
  value: number;
  color: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}

const CustomTooltip = ({ active, payload, label }: CustomTooltipProps) => {
  if (active && payload && payload.length) {
    return (
      <div className="glass rounded-xl p-3.5 border border-primary/20 shadow-[0_8px_32px_rgba(0,0,0,0.3),0_0_20px_hsl(var(--primary)/0.08)] backdrop-blur-xl">
        <p className="text-[10px] font-semibold text-primary uppercase tracking-widest mb-2">
          {label}
        </p>
        <div className="space-y-1.5">
          {payload.map((p) => (
            <div key={p.dataKey} className="flex items-center gap-2.5">
              <div
                className="h-2 w-2 rounded-full shadow-sm"
                style={{
                  backgroundColor: p.color,
                  boxShadow: `0 0 6px ${p.color}40`,
                }}
              />
              <span className="text-[11px] text-muted-foreground">
                {p.dataKey === "raspadas" ? "Raspadas" : "Qualificadas"}
              </span>
              <span className="font-mono font-bold text-xs text-foreground ml-auto">
                {p.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

/**
 * Grafico de performance semanal isolado num chunk proprio: o `recharts`
 * pesa mais que o resto do painel e so precisa existir quando este widget aparece.
 */
export default function PerformanceChart({ data }: { data: ChartPoint[] }) {
  const colors = useThemeColors();
  const gridColor = colors.border;
  const axisColor = colors.mutedFg;
  const primaryStroke = colors.primary;
  const successStroke = colors.success;

  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart
        data={data}
        margin={{ top: 5, right: 5, left: -10, bottom: 0 }}
      >
        <defs>
          <linearGradient id="gradientRaspadas" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={primaryStroke} stopOpacity={0.35} />
            <stop offset="100%" stopColor={primaryStroke} stopOpacity={0.02} />
          </linearGradient>
          <linearGradient id="gradientQualificadas" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={successStroke} stopOpacity={0.35} />
            <stop offset="100%" stopColor={successStroke} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} opacity={0.5} />
        <XAxis
          dataKey="day"
          stroke={axisColor}
          fontSize={11}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          stroke={axisColor}
          fontSize={11}
          tickLine={false}
          axisLine={false}
          width={35}
        />
        <Tooltip content={<CustomTooltip />} />
        <Area
          type="monotone"
          dataKey="raspadas"
          stroke={primaryStroke}
          fill="url(#gradientRaspadas)"
          strokeWidth={2.5}
          dot={{ r: 3, fill: primaryStroke, strokeWidth: 0 }}
          activeDot={{
            r: 6,
            strokeWidth: 2,
            stroke: primaryStroke,
            fill: "var(--background)",
          }}
          animationDuration={1200}
          animationEasing="ease-out"
        />
        <Area
          type="monotone"
          dataKey="qualificadas"
          stroke={successStroke}
          fill="url(#gradientQualificadas)"
          strokeWidth={2.5}
          dot={{ r: 3, fill: successStroke, strokeWidth: 0 }}
          activeDot={{
            r: 6,
            strokeWidth: 2,
            stroke: successStroke,
            fill: "var(--background)",
          }}
          animationDuration={1400}
          animationEasing="ease-out"
          animationBegin={200}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
