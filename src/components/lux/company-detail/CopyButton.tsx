import { useState } from "react";
import { Check, Copy } from "lucide-react";

// Extraido do CompanyDetailModal (N15 do ADR 021).
export const CopyButton = ({ text }: { text: string }) => {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button
      onClick={handleCopy}
      aria-label={copied ? "Copiado" : `Copiar ${text}`}
      className="text-muted-foreground/50 hover:text-foreground transition-colors"
    >
      {copied ? (
        <Check className="h-3 w-3 text-success" aria-hidden="true" />
      ) : (
        <Copy className="h-3 w-3" aria-hidden="true" />
      )}
    </button>
  );
};
