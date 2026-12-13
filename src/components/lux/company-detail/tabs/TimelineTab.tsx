import { motion } from "framer-motion";
import type { CompanyTimelineEntry } from "@/hooks/useCompanyDetails";
import { timelineColors, timelineIcons } from "@/components/lux/company-detail/timeline";
import { EmptyTab } from "./EmptyTab";

interface TimelineTabProps {
  timeline: CompanyTimelineEntry[];
  isLoading: boolean;
}

export const TimelineTab = ({ timeline, isLoading }: TimelineTabProps) => {
  if (isLoading) return <EmptyTab text="Carregando histórico..." />;
  if (timeline.length === 0) return <EmptyTab text="Sem eventos registrados para esta empresa." />;

  return (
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
  );
};
