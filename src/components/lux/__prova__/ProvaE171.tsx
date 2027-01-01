// Prova B da E171 (temporaria, NAO JUNTAR): consulta crua de proposito para o
// guard de organizacao (Security Scan) acusar. Nao e fluxo de interface.
import { supabase } from "@/integrations/supabase/client";

export function ProvaE171() {
  return supabase.from("deals").select("*").limit(1);
}
