import type { Variants } from "framer-motion";

/**
 * Animação dos blocos internos de uma página. Pensada para rodar junto com o
 * container `MotionSection` (`./PageTransition`): o pai usa `animate="animate"`
 * com `staggerChildren`, então cada filho com estas variants entra em cascata.
 */
export const itemVariants: Variants = {
  initial: { opacity: 0, y: 20 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
  },
};
