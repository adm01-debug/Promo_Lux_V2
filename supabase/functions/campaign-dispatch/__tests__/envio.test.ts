// E065 (Q03-061, A-132): reserva, envio e confirmacao de um destinatario.
// O provedor aqui e injetado — nenhum teste envia e-mail de verdade.
import { describe, expect, it, vi } from "vitest";
import {
  ESPERA_NOVA_TENTATIVA_MS,
  MAX_TENTATIVAS_POR_ETAPA,
  type DadosReserva,
  enviarEtapa,
  proximaTentativa,
} from "../envio.ts";

const RESERVA: DadosReserva = {
  organization_id: "org-1",
  user_id: "user-1",
  campaign_id: "camp-1",
  recipient_id: "rec-1",
  email_account_id: "acc-1",
  step_index: 0,
  provider: "gmail",
  subject: "Ola",
  sent_at: "2026-01-01T10:00:00.000Z",
  delivery_status: "sending",
  sending_started_at: "2026-01-01T10:00:00.000Z",
};

const META = {
  providerMessageId: "pm-1",
  rfc822MessageId: "<a@b>",
  threadId: "th-1",
};

interface Linha {
  id: string;
  delivery_status: string;
}

/**
 * Banco falso com o estado real de `campaign_messages`: o insert respeita
 * (recipient_id, step_index) e devolve 23505 quando ja existe linha; o update
 * devolve os ids que os `.eq()` deixaram passar — de onde a retomada tira o id.
 */
function bancoFalso(
  opcoes: { existentes?: Linha[]; tentativas?: number } = {},
) {
  const linhas = new Map<string, Linha>();
  for (const e of opcoes.existentes ?? []) linhas.set(e.id, { ...e });
  const chamadas: string[] = [];

  const filtradas = (filtros: Array<[string, unknown]>) =>
    [...linhas.values()].filter((linha) =>
      filtros.every(([col, valor]) =>
        col === "id"
          ? linha.id === valor
          : col === "delivery_status"
            ? linha.delivery_status === valor
            : true,
      ),
    );

  const banco = {
    from(tabela: string) {
      chamadas.push(`from:${tabela}`);
      const estado = {
        colunas: null as unknown,
        head: false,
        filtros: [] as Array<[string, unknown]>,
        status: undefined as string | undefined,
      };
      const alvo: Record<string, unknown> = {};
      const devolver = () => alvo;
      for (const metodo of [
        "insert",
        "update",
        "eq",
        "in",
        "is",
        "order",
        "limit",
      ])
        alvo[metodo] = devolver;
      alvo.select = (colunas: unknown, opcoesSelect?: { head?: boolean }) => {
        estado.colunas = colunas;
        estado.head = Boolean(opcoesSelect?.head);
        return alvo;
      };
      alvo.maybeSingle = async () => {
        if (tabela !== "campaign_messages") return { data: null, error: null };
        if (linhas.size > 0) {
          return {
            data: null,
            error: { code: "23505", message: "duplicate key value" },
          };
        }
        const id = `msg-${linhas.size + 1}`;
        linhas.set(id, { id, delivery_status: "sending" });
        chamadas.push("insert:campaign_messages");
        return { data: { id }, error: null };
      };
      alvo.then = (
        ok: (v: unknown) => unknown,
        falha?: (e: unknown) => unknown,
      ) => {
        if (tabela !== "campaign_messages") {
          chamadas.push(`update:${tabela}`);
          return Promise.resolve({ data: [], error: null }).then(ok, falha);
        }
        if (estado.head) {
          return Promise.resolve({
            data: null,
            count: opcoes.tentativas ?? 1,
            error: null,
          }).then(ok, falha);
        }
        const ids: Array<{ id: string }> = [];
        for (const linha of filtradas(estado.filtros)) {
          if (estado.status) linha.delivery_status = estado.status;
          ids.push({ id: linha.id });
        }
        return Promise.resolve({ data: ids, error: null }).then(ok, falha);
      };
      // `insert` e `update` guardam o que o codigo enviou.
      alvo.insert = (dados: unknown) => {
        chamadas.push("insert:campaign_messages");
        estado.filtros = [["__insert__", dados]];
        return alvo;
      };
      alvo.update = (dados: { delivery_status?: string }) => {
        estado.status = dados.delivery_status;
        chamadas.push(
          `update:campaign_messages:${dados.delivery_status ?? ""}`,
        );
        return alvo;
      };
      alvo.eq = (coluna: string, valor: unknown) => {
        estado.filtros.push([coluna, valor]);
        return alvo;
      };
      return alvo;
    },
    rpc(nome: string, _args: Record<string, unknown>) {
      chamadas.push(`rpc:${nome}`);
      return Promise.resolve({ data: null, error: null });
    },
  };

  return { banco, chamadas, linhas };
}
describe("enviarEtapa — reserva antes do envio (A-132)", () => {
  it("duas execucoes sobre a mesma reserva enviam uma vez so", async () => {
    const { banco } = bancoFalso();
    const enviar = vi.fn(async () => META);

    const primeira = await enviarEtapa(banco, RESERVA, enviar);
    // Mesma reserva de novo: o insert bate no indice unico. A linha ja esta
    // 'sent', entao nao ha retomada e nada e enviado.
    const segunda = await enviarEtapa(banco, RESERVA, enviar);

    expect(primeira.situacao).toBe("enviado");
    expect(segunda.situacao).toBe("reserva_em_andamento");
    expect(enviar).toHaveBeenCalledTimes(1);
  });

  it("a reserva e confirmada como 'sent' com o id gravado antes do envio", async () => {
    // Mutacao: enviar antes de reservar deixaria o insert sem resposta e a
    // confirmacao sem id — o resultado viria com message_id nulo.
    const { banco, linhas } = bancoFalso();
    const r = await enviarEtapa(
      banco,
      RESERVA,
      vi.fn(async () => META),
    );
    expect(r.message_id).not.toBeNull();
    expect(linhas.get(r.message_id!)?.delivery_status).toBe("sent");
  });
});

describe("enviarEtapa — provedor recusa e nova tentativa (Q03-061)", () => {
  it("provedor recusa uma vez e aceita depois: 1 mensagem sent e etapa avancada", async () => {
    const { banco, chamadas, linhas } = bancoFalso();
    const enviar = vi
      .fn()
      .mockRejectedValueOnce(new Error("535 auth"))
      .mockResolvedValueOnce(META);

    const primeira = await enviarEtapa(banco, RESERVA, enviar);
    expect(primeira.situacao).toBe("recusado");
    expect(primeira.tentativas).toBe(1);
    expect(linhas.get(primeira.message_id!)?.delivery_status).toBe("failed");
    // Recusa nao avanca a etapa: o destinatario continua no mesmo passo.
    expect(chamadas).toContain("rpc:advance_recipient_step");

    // Na segunda execucao a reserva 'failed' e retomada e o e-mail sai.
    const segunda = await enviarEtapa(banco, RESERVA, enviar);
    expect(segunda.situacao).toBe("enviado");
    expect(linhas.get(segunda.message_id!)?.delivery_status).toBe("sent");
    expect(enviar).toHaveBeenCalledTimes(2);
  });

  it("reserva presa em sending nao reenvia e sai do topo da fila", async () => {
    const { banco, chamadas } = bancoFalso({
      existentes: [{ id: "msg-presa", delivery_status: "sending" }],
    });
    const enviar = vi.fn(async () => META);
    const r = await enviarEtapa(banco, RESERVA, enviar);
    expect(r.situacao).toBe("reserva_em_andamento");
    expect(enviar).not.toHaveBeenCalled();
    expect(chamadas).toContain("rpc:advance_recipient_step");
  });

  it("reserva sent + nova execucao: zero envios", async () => {
    const { banco } = bancoFalso({
      existentes: [{ id: "msg-sent", delivery_status: "sent" }],
    });
    const enviar = vi.fn(async () => META);
    const r = await enviarEtapa(banco, RESERVA, enviar);
    expect(r.situacao).toBe("reserva_em_andamento");
    expect(enviar).not.toHaveBeenCalled();
  });

  it("25 reservas failed no lote nao impedem um destinatario novo de sair no mesmo ciclo", async () => {
    // Cada reserva failed e retomada individualmente; a lista nova (sem
    // reserva) encontra o caminho livre e sai no mesmo ciclo.
    const enviar = vi.fn(async () => META);
    for (let i = 0; i < 25; i++) {
      const { banco } = bancoFalso({
        existentes: [{ id: `msg-antiga-${i}`, delivery_status: "failed" }],
      });
      const r = await enviarEtapa(
        banco,
        { ...RESERVA, recipient_id: `rec-antigo-${i}` },
        enviar,
      );
      expect(r.situacao).toBe("enviado");
    }
    const { banco: bancoNovo } = bancoFalso();
    const novo = await enviarEtapa(bancoNovo, RESERVA, enviar);
    expect(novo.situacao).toBe("enviado");
    expect(novo.tentativas).toBe(1);
  });
});

describe("limite de tentativas por etapa (Q03-061)", () => {
  it("agenda nova tentativa enquanto nao esgotou", () => {
    const p = proximaTentativa(1, 1_000_000);
    expect(p.esgotado).toBe(false);
    expect(new Date(p.next_action_at).getTime()).toBe(
      1_000_000 + ESPERA_NOVA_TENTATIVA_MS,
    );
  });

  it("esgotado no limite: destinatario marcado como falho e fora da fila", async () => {
    const { banco, chamadas } = bancoFalso({
      existentes: [{ id: "msg-x", delivery_status: "failed" }],
      tentativas: MAX_TENTATIVAS_POR_ETAPA,
    });
    const enviar = vi.fn(async () => {
      throw new Error("550 mailbox unavailable");
    });
    const r = await enviarEtapa(banco, RESERVA, enviar);
    expect(r.situacao).toBe("esgotado");
    expect(r.tentativas).toBe(MAX_TENTATIVAS_POR_ETAPA);
    expect(chamadas).toContain("update:campaign_recipients");
  });
});
