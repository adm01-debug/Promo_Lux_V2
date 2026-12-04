import { Link } from "react-router-dom";
import { ArrowLeft, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ENCARREGADO } from "@/lib/encarregado-dados";

/**
 * Página pública de privacidade exigida pelo art. 41, §1 da LGPD: a identidade e
 * o contato do encarregado (DPO) precisam estar divulgados de forma pública e
 * acessível. Espelha `docs/LGPD.md` §1 — mudar um lado exige mudar o outro.
 */
const SECOES: { titulo: string; texto: string }[] = [
  {
    titulo: "Quem somos",
    texto:
      "A LUX IA é a controladora dos dados pessoais tratados na plataforma de inteligência comercial. Nos contratos multi-tenant, a organização contratante é a controladora dos dados que insere e a LUX IA atua como operadora.",
  },
  {
    titulo: "Quais dados coletamos",
    texto:
      "Dados de cadastro (nome, e-mail e senha, esta armazenada e verificada apenas pelo provedor de autenticação), registros de acesso (endereço IP e trilha de auditoria), metadados de uso e dados públicos de empresas usados na prospecção B2B. Dados sensíveis não são coletados.",
  },
  {
    titulo: "Para que usamos",
    texto:
      "Executar a plataforma contratada, autenticar o acesso, registrar a trilha de auditoria exigida por lei, prevenir fraude e abuso e atender solicitações do titular. Não vendemos dados pessoais.",
  },
  {
    titulo: "Com quem compartilhamos",
    texto:
      "Operadores que sustentam o serviço: Supabase (banco de dados e autenticação, servidores da AWS) e Vercel (hospedagem da interface). Não há transferência para fins de publicidade.",
  },
  {
    titulo: "Por quanto tempo guardamos",
    texto:
      "Os dados de cadastro são mantidos enquanto a conta existir. A trilha de auditoria é mantida por 5 anos, conforme as regras de retenção legal. Pedidos de eliminação são atendidos por pseudonimização, preservando o histórico exigido por lei.",
  },
  {
    titulo: "Seus direitos",
    texto:
      "Você pode confirmar a existência de tratamento, acessar, corrigir, portar, eliminar ou revogar consentimento. Esses pedidos podem ser feitos pelo próprio painel da plataforma, na área de Privacidade, ou diretamente ao encarregado.",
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
