/**
 * Definição dos CRMs que a tela de Configurações oferece. O painel é um só
 * (`CrmPanel`): muda o rótulo, quais campos de credencial aparecem e o que a
 * edge function exige. Guardar a diferença aqui evita três telas iguais com o
 * mesmo botão de sincronizar.
 */

export interface CampoCredencial {
  /** Chave gravada em `org_integrations.config`. */
  chave: string;
  rotulo: string;
  placeholder: string;
  /** `true` para token/segredo: fica mascarado e vira campo de senha. */
  segredo?: boolean;
  dica?: string;
}

export interface ConectorCrm {
  provider: "hubspot" | "salesforce" | "pipedrive";
  nome: string;
  emoji: string;
  descricao: string;
  funcao: string;
  /** Campo que, existindo, marca o conector como configurado. */
  campoObrigatorio: string;
  campos: CampoCredencial[];
  ajuda: string;
}

export const CONECTORES_CRM: ConectorCrm[] = [
  {
    provider: "hubspot",
    nome: "HubSpot CRM",
    emoji: "🧡",
    descricao:
      "Envia empresas, negócios e contatos ao HubSpot e traz o que mudou lá (no botão e a cada 6 horas): o HubSpot sobrescreve no LUX nome, telefone, cidade e setor da empresa e título, valor e data prevista do negócio.",
    funcao: "hubspot-sync",
    campoObrigatorio: "api_key",
    campos: [
      {
        chave: "api_key",
        rotulo: "API Key (Private App)",
        placeholder: "pat-na1-xxxxxxxx-...",
        segredo: true,
      },
    ],
    ajuda:
      "Crie uma Private App no HubSpot com os escopos de leitura e escrita (.read e .write) de crm.objects.companies, crm.objects.deals e crm.objects.contacts e cole a chave acima.",
  },
  {
    provider: "salesforce",
    nome: "Salesforce",
    emoji: "☁️",
    descricao:
      "Envia as empresas como contas (Account) e traz o que mudou lá (no botão e a cada 6 horas): o Salesforce sobrescreve no LUX nome, telefone, setor e cidade.",
    funcao: "salesforce-sync",
    campoObrigatorio: "instance_url",
    campos: [
      {
        chave: "instance_url",
        rotulo: "URL da instância",
        placeholder: "https://suaempresa.my.salesforce.com",
        dica: "O endereço que aparece na barra do Salesforce quando você está logado.",
      },
      {
        chave: "client_id",
        rotulo: "Consumer Key (Connected App)",
        placeholder: "3MVG9...",
        dica: "Só para renovar o token sozinho; sem ele, cole um access_token.",
      },
      {
        chave: "client_secret",
        rotulo: "Consumer Secret",
        placeholder: "••••••••",
        segredo: true,
      },
      {
        chave: "refresh_token",
        rotulo: "Refresh Token",
        placeholder: "5Aep...",
        segredo: true,
        dica: "Com client_id + client_secret + refresh_token o acesso é renovado a cada sincronização.",
      },
      {
        chave: "access_token",
        rotulo: "Access Token (alternativa ao refresh)",
        placeholder: "00D...!AQ...",
        segredo: true,
        dica: "Expira em poucas horas: use só para testar.",
      },
    ],
    ajuda:
      "Recomendado: Connected App com OAuth (refresh token). O token de acesso expira e, sem refresh, a sincronização para.",
  },
  {
    provider: "pipedrive",
    nome: "Pipedrive",
    emoji: "🟢",
    descricao:
      "Envia as empresas como organizações e traz o que mudou lá (no botão e a cada 6 horas): o Pipedrive sobrescreve no LUX nome e endereço.",
    funcao: "pipedrive-sync",
    campoObrigatorio: "api_token",
    campos: [
      {
        chave: "api_token",
        rotulo: "API Token",
        placeholder: "a1b2c3d4...",
        segredo: true,
        dica: "Em Pipedrive: Configurações pessoais › API.",
      },
    ],
    ajuda:
      "A sincronização casa pela razão social exata da organização; empresa com nome diferente lá vira uma organização nova.",
  },
];
