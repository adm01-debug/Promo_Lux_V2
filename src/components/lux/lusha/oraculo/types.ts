/** Decisor retornado pela busca do Oráculo (linha de `lusha_contacts`). */
export interface OracleContact {
  id: string;
  full_name: string;
  job_title: string | null;
  department_en: string | null;
  linkedin_url: string | null;
  email: string | null;
  phone_formatted: string | null;
  enrichment_status: string | null;
  last_error: string | null;
  bitrix_contact_id: string | null;
  crm_contact_id: string | null;
  crm_card_id: string | null;
  card_stage: string | null;
}
