import { motion } from "framer-motion";
import { Mail, Shield } from "lucide-react";
import { LinkedinIcon as Linkedin } from "@/components/lux/icons/LinkedinIcon";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/lux/company-detail/CopyButton";
import type { CompanyStakeholder } from "@/hooks/useCompanyDetails";
import { EmptyTab } from "./EmptyTab";

interface ContactsTabProps {
  contacts: CompanyStakeholder[];
  isLoading: boolean;
}

export const ContactsTab = ({ contacts, isLoading }: ContactsTabProps) => {
  if (isLoading) return <EmptyTab text="Carregando contatos..." />;
  if (contacts.length === 0) {
    return <EmptyTab text="Nenhum contato encontrado. Enriqueça a empresa para descobrir stakeholders." />;
  }

  return (
    <>
      {contacts.map((contact, i) => (
        <motion.div
          key={contact.id}
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.05 }}
          className="glass rounded-lg p-3 flex items-center gap-3"
        >
          <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 text-xs font-bold text-primary">
            {contact.full_name.split(" ").map((n) => n[0]).slice(0, 2).join("")}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium text-foreground">{contact.full_name}</p>
              {contact.linkedin_url && <Linkedin className="h-3 w-3 text-info-text" />}
              {(contact.confidence_score ?? 0) >= 70 && <Shield className="h-3 w-3 text-success" />}
            </div>
            {contact.role && <p className="text-[10px] text-muted-foreground">{contact.role}</p>}
            {contact.email && (
              <div className="flex items-center gap-1 mt-0.5">
                <p className="text-[11px] text-foreground/80 font-mono truncate">{contact.email}</p>
                <CopyButton text={contact.email} />
              </div>
            )}
          </div>
          <div className="flex gap-1 flex-shrink-0">
            {contact.email && (
              <Button size="icon" variant="ghost" className="h-7 w-7" title="Enviar email" aria-label={`Enviar e-mail para ${contact.email}`} asChild>
                <a href={`mailto:${contact.email}`}><Mail className="h-3.5 w-3.5" /></a>
              </Button>
            )}
            {contact.linkedin_url && (
              <Button size="icon" variant="ghost" className="h-7 w-7" title="Ver LinkedIn" aria-label="Abrir o LinkedIn do contato" asChild>
                <a href={contact.linkedin_url} target="_blank" rel="noopener noreferrer"><Linkedin className="h-3.5 w-3.5" /></a>
              </Button>
            )}
          </div>
        </motion.div>
      ))}
    </>
  );
};
