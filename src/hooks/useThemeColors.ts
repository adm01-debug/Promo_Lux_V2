import { useState, useEffect } from "react";
import { useTheme } from "next-themes";

/**
 * Reads live CSS custom properties from the DOM so charts/canvas
 * elements can use the active skin colors instead of hardcoded values.
 */
export function useThemeColors() {
  const { theme, resolvedTheme } = useTheme();
  const [colors, setColors] = useState(() => readColors());

  useEffect(() => {
    // Small delay to let CSS variables settle after theme/skin change
    const id = setTimeout(() => setColors(readColors()), 50);
    return () => clearTimeout(id);
  }, [theme, resolvedTheme]);

  // Also listen for data-skin attribute changes
  useEffect(() => {
    const observer = new MutationObserver(() => {
      setTimeout(() => setColors(readColors()), 50);
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-skin", "class"],
    });
    return () => observer.disconnect();
  }, []);

  return colors;
}

function readColors() {
  if (typeof window === "undefined") return fallback;
  const s = getComputedStyle(document.documentElement);
  return {
    primary: hslToString(s.getPropertyValue("--primary")),
    primaryFg: hslToString(s.getPropertyValue("--primary-foreground")),
    success: hslToString(s.getPropertyValue("--success")),
    destructive: hslToString(s.getPropertyValue("--destructive")),
    warning: hslToString(s.getPropertyValue("--warning")),
    muted: hslToString(s.getPropertyValue("--muted")),
    mutedFg: hslToString(s.getPropertyValue("--muted-foreground")),
    foreground: hslToString(s.getPropertyValue("--foreground")),
    background: hslToString(s.getPropertyValue("--background")),
    border: hslToString(s.getPropertyValue("--border")),
    card: hslToString(s.getPropertyValue("--card")),
    // E049: as 6 cores de categoria vem do tema, nunca do componente.
    categorias: [1, 2, 3, 4, 5, 6].map((n) =>
      hslToString(s.getPropertyValue(`--categoria-${n}`)),
    ),
  };
}

function hslToString(raw: string): string {
  const v = raw.trim();
  // Sem valor no CSS nao ha cor: devolve vazio e deixa o CSS resolver.
  if (!v) return "";
  if (v.startsWith("hsl")) return v;
  return `hsl(${v})`;
}

// Fallback por token: o navegador resolve var(--token) ao computar o estilo.
const fallback = {
  primary: "hsl(var(--primary))",
  primaryFg: "hsl(var(--primary-foreground))",
  success: "hsl(var(--success))",
  destructive: "hsl(var(--destructive))",
  warning: "hsl(var(--warning))",
  muted: "hsl(var(--muted))",
  mutedFg: "hsl(var(--muted-foreground))",
  foreground: "hsl(var(--foreground))",
  background: "hsl(var(--background))",
  border: "hsl(var(--border))",
  card: "hsl(var(--card))",
  categorias: [1, 2, 3, 4, 5, 6].map((n) => `hsl(var(--categoria-${n}))`),
};
