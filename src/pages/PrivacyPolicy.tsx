import { Link } from "react-router-dom";
import { ArrowLeft, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ENCARREGADO } from "@/lib/encarregado-dados";

/**
 * Página pública de privacidade exigida pelo art. 41, §1 da LGPD: a identidade e
 * o contato do encarregado (DPO) precisam estar divulgados de forma pública e
 * acessível. Espelha `docs/LGPD.md` §1 — mudar um lado exige mudar o outro.
 */
<<<<<<< HEAD
const ATUALIZADA_EM = "4 de janeiro de 2027";
||||||| parent of 347c754d4 (chore(lgpd): registro de operacoes, fichas de operador e politica publicada (E180/E181))
const ATUALIZADA_EM = "17 de dezembro de 2026";
=======
const ATUALIZADA_EM = "27 de dezembro de 2026";
>>>>>>> 347c754d4 (chore(lgpd): registro de operacoes, fichas de operador e politica publicada (E180/E181))

const SECOES: { titulo: string; texto: string }[] = [
  {
    titulo: "Quem somos",
    texto:
      "A LUX IA é a controladora dos dados pessoais tratados na plataforma de inteligência comercial. Nos contratos multi-tenant, a organização contratante é a controladora dos dados que insere e a LUX IA atua como operadora.",
  },
  {
    titulo: "Quais dados coletamos",
    texto:
      "De quem usa a plataforma: nome, e-mail e senha (armazenada e verificada apenas pelo provedor de autenticação), registros de acesso (endereço IP, agente do navegador, horário e rota) e trilha de auditoria. De profissionais que são contato de empresas prospectadas: nome, cargo, e-mail corporativo, telefone, perfil no LinkedIn e histórico de interação — obtidos por cadastro do cliente, importação, raspagem de fontes públicas e provedores de enriquecimento. De destinatários de campanha: e-mail, abertura, clique, resposta, IP e agente. De quem responde pesquisa de satisfação: e-mail de contato, nota e comentário. Dados sensíveis (art. 5º, II) não são coletados.",
  },
  {
    titulo: "Para que usamos",
    texto:
      "Executar a plataforma contratada, autenticar o acesso, registrar a trilha de auditoria exigida por lei, prospectar empresas no mercado B2B, enviar e medir campanhas de e-mail do cliente, pontuar e priorizar oportunidades comerciais, prevenir fraude e abuso e atender solicitações do titular. Não vendemos dados pessoais e não usamos os dados para publicidade de terceiros.",
  },
  {
    titulo: "Com quem compartilhamos",
    texto:
<<<<<<< HEAD
      "Apenas com operadores que sustentam o serviço, cada um recebendo só o dado necessário à sua função: Supabase (banco de dados e autenticação, em servidores da AWS) e Vercel (hospedagem da interface e das funções); Lusha, LeadContact, HikerAPI, Bright Data e Apify (enriquecimento de contato profissional); CNPJá e Google Places (dados públicos de empresa e de estabelecimento); Google (Gmail API) e Microsoft (Graph) quando o cliente conecta a própria caixa de e-mail para enviar e ler campanhas; HubSpot, Pipedrive e Salesforce quando o cliente espelha empresas no próprio CRM; Twilio e WhatsApp Cloud API (Meta) no envio de SMS e de mensagem de WhatsApp; Cloudflare na proteção e no repasse do endereço IP; OpenStreetMap (Nominatim) na conversão de endereço em coordenada do mapa; e um provedor de inteligência artificial (gateway de IA, modelo Gemini do Google) que recebe o texto enviado para análise — por exemplo nome, cargo e empresa do contato na pontuação de lead, e o conteúdo da conversa na análise de atendimento. A ficha de cada operador, com o dado exato que o sistema envia, está em docs/LGPD-DPA.md. Não há compartilhamento para fins de publicidade.",
||||||| parent of 347c754d4 (chore(lgpd): registro de operacoes, fichas de operador e politica publicada (E180/E181))
      "Apenas com operadores que sustentam o serviço, cada um recebendo só o dado necessário à sua função: Supabase (banco de dados e autenticação, em servidores da AWS) e Vercel (hospedagem da interface e das funções); Lusha, LeadContact, HikerAPI, Bright Data e Apify (enriquecimento de contato profissional); CNPJá e Google Places (dados públicos de empresa e de estabelecimento); Google (Gmail API) e Microsoft (Graph) quando o cliente conecta a própria caixa de e-mail para enviar e ler campanhas; HubSpot quando o cliente espelha empresas no próprio CRM; e um provedor de inteligência artificial (gateway de IA, modelo Gemini do Google) que recebe o texto enviado para análise — por exemplo nome, cargo e empresa do contato na pontuação de lead, e o conteúdo da conversa na análise de atendimento. A ficha de cada operador, com o dado exato que o sistema envia, está em docs/LGPD-DPA.md. Não há compartilhamento para fins de publicidade.",
=======
      "Apenas com operadores que sustentam o serviço, cada um recebendo só o dado necessário à sua função: Supabase (banco de dados e autenticação, em servidores da AWS) e Vercel (hospedagem da interface e das funções); Lusha, LeadContact, HikerAPI, Bright Data e Apify (enriquecimento de contato profissional); CNPJá e Google Places (dados públicos de empresa e de estabelecimento); Google (Gmail API) e Microsoft (Graph) quando o cliente conecta a própria caixa de e-mail para enviar e ler campanhas e para espelhar na agenda o evento da tarefa marcada; HubSpot, Salesforce e Pipedrive quando o cliente espelha empresas no próprio CRM; Twilio (SMS) e Meta / WhatsApp Cloud API (mensagem de WhatsApp) quando o cliente dispara mensagem por esses canais; OpenStreetMap quando o mapa precisa desenhar o contorno de uma região; e um provedor de inteligência artificial (gateway de IA, modelo Gemini do Google) que recebe o texto enviado para análise — por exemplo nome, cargo e empresa do contato na pontuação de lead, e o conteúdo da conversa na análise de atendimento. A ficha de cada operador, com o dado exato que o sistema envia, está em docs/LGPD-DPA.md. Não há compartilhamento para fins de publicidade.",
>>>>>>> 347c754d4 (chore(lgpd): registro de operacoes, fichas de operador e politica publicada (E180/E181))
  },
  {
    titulo: "Transferência internacional",
    texto:
<<<<<<< HEAD
      "Supabase, Vercel, Google, Microsoft, Meta (WhatsApp Cloud API), Twilio, Cloudflare, Lusha, LeadContact, Apify, Bright Data e o provedor de inteligência artificial processam dados fora do Brasil, em regime de transferência internacional (art. 33 da LGPD). A base da transferência e as garantias contratuais são mantidas pelo controlador e podem ser solicitadas ao encarregado.",
||||||| parent of 347c754d4 (chore(lgpd): registro de operacoes, fichas de operador e politica publicada (E180/E181))
      "Supabase, Vercel, Google, Microsoft, Lusha, LeadContact, Apify, Bright Data e o provedor de inteligência artificial processam dados fora do Brasil, em regime de transferência internacional (art. 33 da LGPD). A base da transferência e as garantias contratuais são mantidas pelo controlador e podem ser solicitadas ao encarregado.",
=======
      "Supabase, Vercel, Google, Microsoft, Lusha, LeadContact, Apify, Bright Data, Twilio, Meta (WhatsApp), Salesforce, Pipedrive, OpenStreetMap e o provedor de inteligência artificial processam dados fora do Brasil, em regime de transferência internacional (art. 33 da LGPD). A base da transferência e as garantias contratuais são mantidas pelo controlador e podem ser solicitadas ao encarregado.",
>>>>>>> 347c754d4 (chore(lgpd): registro de operacoes, fichas de operador e politica publicada (E180/E181))
  },
  {
    titulo: "Por quanto tempo guardamos",
    texto:
      "Os dados de cadastro são mantidos enquanto a conta existir. Os registros de acesso ficam 90 dias, os eventos de campanha 365 dias e a trilha de auditoria 5 anos, conforme as regras de retenção legal, com expurgo automático diário. Pedidos de eliminação são atendidos por pseudonimização irreversível, preservando o histórico exigido por lei.",
  },
  {
    titulo: "Seus direitos",
    texto:
      "Você pode confirmar a existência de tratamento, acessar, corrigir, portar, eliminar ou revogar consentimento, além de se opor ao tratamento feito com base no legítimo interesse. Esses pedidos podem ser feitos pelo próprio painel da plataforma, na área de Privacidade, ou diretamente ao encarregado, pelo e-mail abaixo. Quem recebe uma campanha pode pedir a exclusão respondendo a mensagem ou escrevendo ao encarregado.",
  },
];

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-2">
          <h1 className="text-2xl font-bold text-foreground">Política de privacidade</h1>
          <p className="text-sm text-muted-foreground">
            Como a LUX IA trata dados pessoais, conforme a Lei 13.709/2018 (LGPD).
          </p>
          <p className="text-xs text-muted-foreground">Última atualização: {ATUALIZADA_EM}.</p>
        </header>

        <section className="glass rounded-2xl border border-border/50 p-6 space-y-3">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
            <ShieldCheck className="h-5 w-5 text-primary" />
            Encarregado de dados (DPO)
          </h2>
          <p className="text-sm text-muted-foreground">
            O encarregado pelo tratamento de dados pessoais é{" "}
            <strong className="text-foreground">{ENCARREGADO.nome}</strong>.
          </p>
          <p className="text-sm text-muted-foreground">
            Contato direto para assuntos de privacidade e proteção de dados:
          </p>
          <a
            href={`mailto:${ENCARREGADO.email}?subject=LGPD%20-%20solicita%C3%A7%C3%A3o%20do%20titular`}
            className="inline-flex items-center gap-2 text-sm font-medium text-primary underline underline-offset-2 hover:opacity-80"
          >
            <Mail className="h-4 w-4" />
            {ENCARREGADO.email}
          </a>
          <p className="text-xs text-muted-foreground">
            O canal de atendimento geral continua disponível em{" "}
            <a
              href={`mailto:${ENCARREGADO.canalPublico}`}
              className="underline underline-offset-2 hover:text-foreground"
            >
              {ENCARREGADO.canalPublico}
            </a>
            .
          </p>
        </section>

        {SECOES.map((secao) => (
          <section key={secao.titulo} className="space-y-2">
            <h2 className="text-lg font-semibold text-foreground">{secao.titulo}</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">{secao.texto}</p>
          </section>
        ))}

        <div className="pt-4">
          <Button variant="outline" size="sm" asChild>
            <Link to="/login">
              <ArrowLeft className="h-3.5 w-3.5 mr-2" />
              Voltar
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
