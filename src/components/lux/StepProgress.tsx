import { motion } from "framer-motion";
import { Check } from "lucide-react";

interface StepProgressProps {
  steps: string[];
  currentStep: number;
  className?: string;
}

export const StepProgress = ({ steps, currentStep, className = "" }: StepProgressProps) => {
  return (
    <div className={`flex items-center gap-1 ${className}`}>
      {steps.map((step, i) => {
        const isComplete = i < currentStep;
        const isCurrent = i === currentStep;
        return (
          <div key={i} className="flex items-center gap-1 flex-1">
            <div className="flex flex-col items-center gap-1 flex-shrink-0">
              <motion.div
                initial={false}
                animate={{
                  scale: isCurrent ? 1.1 : 1,
                  backgroundColor: isComplete
                    ? "hsl(var(--primary))"
                    : isCurrent
                    ? "hsl(var(--primary) / 0.3)"
                    : "hsl(var(--muted))",
                }}
                className="h-7 w-7 rounded-full flex items-center justify-center text-[10px] font-bold border-2 transition-colors"
                style={{
                  borderColor: isComplete || isCurrent
                    ? "hsl(var(--primary))"
                    : "hsl(var(--border))",
                }}
              >
                {isComplete ? (
                  <Check className="h-3.5 w-3.5 text-primary-foreground" />
                ) : (
                  <span className={isCurrent ? "text-primary" : "text-muted-foreground"}>
                    {i + 1}
                  </span>
                )}
              </motion.div>
              <span className={`text-[10px] text-center leading-tight max-w-[60px] ${
                isCurrent ? "text-primary font-medium" : isComplete ? "text-foreground" : "text-muted-foreground"
              }`}>
                {step}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className="flex-1 h-px mx-1 mt-[-14px]">
                <motion.div
                  initial={false}
                  animate={{ scaleX: isComplete ? 1 : 0 }}
                  className="h-full bg-primary origin-left"
                  transition={{ duration: 0.3 }}
                />
                <div className="h-full bg-border -mt-px" />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
