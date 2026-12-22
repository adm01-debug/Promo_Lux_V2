// _shared/pagina-de-link-invalido.ts
//
// Resposta de erro do contador de cliques (`track-click`).
//
// A-079: esta funcao fica fora do formato `{ "error": ... }` de
// `_shared/erro-resposta.ts` de proposito — quem a chama e o navegador de quem
// recebeu o e-mail, e o corpo da resposta e lido por uma pessoa. O que estava
// errado nao era o formato, era o conteudo: "Invalid URL" em ingles, texto
// cru, sem dizer o que fazer. Aqui a pessoa recebe uma pagina simples em
// portugues.

export type MotivoDoLinkInvalido =
  | "url_invalida"
  | "destinatario_invalido"
  | "assinatura_invalida"
  | "sem_configuracao";

interface Explicacao {
  status: number;
  titulo: string;
  texto: string;
}

const EXPLICACAO: Record<MotivoDoLinkInvalido, Explicacao> = {
  url_invalida: {
    status: 400,
    titulo: "Link incompleto",
    texto:
      "O endereço deste link chegou incompleto. Isso costuma acontecer quando o e-mail é encaminhado ou quebrado em duas linhas. Abra o e-mail original e clique de novo.",
  },
  destinatario_invalido: {
    status: 400,
    titulo: "Link incompleto",
    texto:
      "Falta uma parte deste link. Abra o e-mail original e clique no botão de novo, em vez de copiar o endereço.",
  },
  assinatura_invalida: {
    status: 403,
    titulo: "Link expirado ou alterado",
    texto:
      "Este link não confere mais: ou já passou do prazo, ou o endereço foi alterado depois do envio. Peça um e-mail novo a quem entrou em contato com você.",
  },
  sem_configuracao: {
    status: 500,
    titulo: "Indisponível no momento",
    texto:
      "Não foi possível conferir este link agora. Tente de novo em alguns minutos; se continuar, avise quem lhe enviou o e-mail.",
  },
};

/** Pagina minima, sem script e sem recurso externo — a CSP do site nao vale aqui. */
export function paginaDeLinkInvalido(motivo: MotivoDoLinkInvalido): {
  status: number;
  html: string;
} {
  const { status, titulo, texto } = EXPLICACAO[motivo];
  const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titulo}</title>
<style>
  body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center;
         background:#0A0D14; color:#E6E8EC;
         font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif; }
  main { max-width:30rem; padding:2rem; text-align:center; }
  h1 { font-size:1.25rem; margin:0 0 .75rem; }
  p { font-size:.95rem; line-height:1.6; margin:0; color:#A8AEBA; }
</style>
</head>
<body>
<main>
  <h1>${titulo}</h1>
  <p>${texto}</p>
</main>
</body>
</html>`;
  return { status, html };
}

/** Resposta pronta, com o tipo de conteudo certo e sem cache. */
export function respostaDeLinkInvalido(
  motivo: MotivoDoLinkInvalido,
  headers: Record<string, string>,
): Response {
  const { status, html } = paginaDeLinkInvalido(motivo);
  return new Response(html, {
    status,
    headers: { ...headers, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}
