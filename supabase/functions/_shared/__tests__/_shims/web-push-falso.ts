// Shim do `npm:web-push@3.6.7` para o vitest: em produção o pacote real assina
// e envia push (VAPID). Nos testes de contrato a função é chamada apenas no
// caminho de sucesso; o envio é capturado (sem rede).
export const enviados: Array<{ endpoint: string; payload: string }> = [];
export default {
  setVapidDetails(_assunto: string, _publica: string, _privada: string) {},
  async sendNotification(assinatura: { endpoint: string }, payload: string) {
    enviados.push({ endpoint: assinatura.endpoint, payload });
    return { statusCode: 201 };
  },
};
