/**
 * A-007 — a edge recusa destino que cai na rede interna (no endereço cadastrado
 * ou depois de um redirecionamento) e grava o motivo técnico em
 * `webhook_deliveries.error_message`. O dono do negócio não lê código: aqui o
 * código vira frase, sem perder a mensagem original.
 */
const MOTIVO_EM_PORTUGUES: Record<string, string> = {
  protocolo_deve_ser_https: "o endereço precisa começar com https://",
  url_invalida: "o endereço cadastrado não é uma URL válida",
  host_nao_permitido: "o endereço aponta para a própria máquina (localhost)",
  ip_privado_ou_reservado: "o endereço é um IP de rede interna, não um site público",
  resolve_para_ip_privado: "o domínio aponta para um IP de rede interna, não para um site público",
  dns_nao_resolveu: "o domínio não existe mais (DNS não respondeu)",
  falha_ao_resolver_dns: "não foi possível resolver o domínio agora",
  destino_bloqueado: "o destino foi recusado pela proteção de rede",
  redirecionamentos_demais: "o destino redirecionou vezes demais",
  redirecionamento_invalido: "o destino redirecionou para um endereço inválido",
};

/** Devolve a mensagem com uma explicação em português quando o motivo é conhecido. */
export function explicarMotivoDaEntrega(mensagem: string | null | undefined): string {
  const texto = (mensagem ?? "").trim();
  if (!texto) return "";
  const codigo = texto.match(/\(([a-z_]+)\)/)?.[1];
  const frase = codigo ? MOTIVO_EM_PORTUGUES[codigo] : undefined;
  return frase ? `${texto} — ${frase}` : texto;
}
