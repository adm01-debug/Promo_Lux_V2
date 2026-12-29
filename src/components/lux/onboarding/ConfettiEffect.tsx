import { useEffect } from "react";
import { useResetOnChange } from "@/hooks/useSyncedState";
import { motion, AnimatePresence } from "framer-motion";

const COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--success))",
  "hsl(var(--categoria-2))",
  "hsl(var(--warning))",
  "hsl(var(--info))",
  "hsl(var(--categoria-5))",
];

interface Particle {
  id: number;
  x: number;
  y: number;
  rotation: number;
  color: string;
  size: number;
  delay: number;
  /** Queda final em % da altura e duracao em segundos, sorteadas uma unica vez. */
  queda: number;
  duracao: number;
}

export function ConfettiEffect({ active }: { active: boolean }) {
  // O sorteio acontece na inicializacao do estado, nao no render.
  const [particles, setParticles] = useResetOnChange<Particle[]>(String(active), () =>
    active
      ? Array.from({ length: 40 }).map((_, i) => ({
          id: i,
          x: Math.random() * 100,
          y: -10 - Math.random() * 20,
          rotation: Math.random() * 720 - 360,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          size: 4 + Math.random() * 6,
          delay: Math.random() * 0.5,
          queda: 100 + Math.random() * 20,
          duracao: 2 + Math.random(),
        }))
      : [],
  );

  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => setParticles([]), 3000);
    return () => clearTimeout(timer);
  }, [active, setParticles]);

  return (
    <AnimatePresence>
      {particles.length > 0 && (
        <div className="fixed inset-0 z-[300] pointer-events-none overflow-hidden">
          {particles.map((p: Particle) => (
            <motion.div
              key={p.id}
              initial={{
                left: `${p.x}%`,
                top: `${p.y}%`,
                rotate: 0,
                opacity: 1,
              }}
              animate={{
                top: `${p.queda}%`,
                rotate: p.rotation,
                opacity: 0,
              }}
              transition={{
                duration: p.duracao,
                delay: p.delay,
                ease: [0.25, 0.46, 0.45, 0.94],
              }}
              className="absolute rounded-sm"
              style={{
                width: p.size,
                height: p.size * 0.6,
                backgroundColor: p.color,
              }}
            />
          ))}
        </div>
      )}
    </AnimatePresence>
  );
}
