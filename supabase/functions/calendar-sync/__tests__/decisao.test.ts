import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  decidir,
  eventoDaTarefa,
  eventoDoProvedor,
  tarefaDoEvento,
  versaoDoConteudo,
  type Evento,
  type Tarefa,
  type Vinculo,
} from "../calendario.ts";

const TAREFA: Tarefa = {
  id: "t1",
  title: "Ligar para o cliente",
  description: "confirmar arte",
  due_at: "2026-12-24T13:00:00.000Z",
  completed: false,
  updated_at: "2026-12-23T10:00:00.000Z",
  organization_id: "org-1",
};

async function vinculoSincronizado(t: Tarefa): Promise<Vinculo> {
  const e = eventoDaTarefa(t, "ev-1");
  return {
    evento_id: "ev-1",
    versao_enviada: await versaoDoConteudo(e),
    versao_recebida: await versaoDoConteudo(e),
    last_synced_at: "2026-12-23T10:00:00.000Z",
  };
}

Deno.test("sem mudanca dos dois lados nao empurra nem aceita", async () => {
  const v = await vinculoSincronizado(TAREFA);
  const d = await decidir(TAREFA, eventoDaTarefa(TAREFA, "ev-1"), v);
  assertEquals(d, { empurrar: false, aceitar: false, motivo: "sem_mudanca" });
});

Deno.test("tarefa alterada vai para o provedor", async () => {
  const v = await vinculoSincronizado(TAREFA);
  const nova = {
    ...TAREFA,
    title: "Ligar de novo",
    updated_at: "2026-12-23T11:00:00.000Z",
  };
  const d = await decidir(nova, eventoDaTarefa(TAREFA, "ev-1"), v);
  assertEquals(d.empurrar, true);
  assertEquals(d.aceitar, false);
});

Deno.test("evento alterado volta para a tarefa", async () => {
  const v = await vinculoSincronizado(TAREFA);
  const noProvedor: Evento = {
    ...eventoDaTarefa(TAREFA, "ev-1"),
    inicio: "2026-12-24T15:00:00.000Z",
  };
  const d = await decidir(TAREFA, noProvedor, v);
  assertEquals(d.empurrar, false);
  assertEquals(d.aceitar, true);
  assertEquals(d.motivo, "evento_mudou");
});

Deno.test("os dois mudaram: vence o lado alterado por ultimo", async () => {
  const v = await vinculoSincronizado(TAREFA);

  const tarefaRecente = {
    ...TAREFA,
    title: "Lux mudou depois",
    updated_at: "2026-12-23T12:00:00.000Z",
  };
  const eventoAntigo: Evento = {
    ...eventoDaTarefa(TAREFA, "ev-1"),
    titulo: "Agenda mudou antes",
    atualizadoEm: "2026-12-23T11:00:00.000Z",
  };
  assertEquals((await decidir(tarefaRecente, eventoAntigo, v)).empurrar, true);

  const tarefaAntiga = {
    ...TAREFA,
    title: "Lux mudou antes",
    updated_at: "2026-12-23T10:30:00.000Z",
  };
  const eventoRecente: Evento = {
    ...eventoAntigo,
    atualizadoEm: "2026-12-23T12:00:00.000Z",
  };
  assertEquals((await decidir(tarefaAntiga, eventoRecente, v)).aceitar, true);
});

Deno.test("evento apagado na agenda nao e recriado", async () => {
  const v = await vinculoSincronizado(TAREFA);
  const apagado: Evento = {
    ...eventoDaTarefa(TAREFA, "ev-1"),
    cancelado: true,
  };
  const d = await decidir({ ...TAREFA, title: "mudou" }, apagado, v);
  assertEquals(d, {
    empurrar: false,
    aceitar: false,
    motivo: "evento_apagado_no_provedor",
  });
});

Deno.test("le o evento do Google, inclusive concluido e cancelado", () => {
  const e = eventoDoProvedor(
    {
      id: "g1",
      summary: "Reuniao",
      description: "pauta",
      start: { dateTime: "2026-12-24T13:00:00Z" },
      end: { dateTime: "2026-12-24T13:30:00Z" },
      status: "cancelled",
      updated: "2026-12-23T09:00:00.000Z",
      extendedProperties: { private: { lux_concluido: "1" } },
    },
    "gmail",
  );
  assertEquals(e?.titulo, "Reuniao");
  assertEquals(e?.concluido, true);
  assertEquals(e?.cancelado, true);
  assertEquals(e?.inicio, "2026-12-24T13:00:00.000Z");
});

Deno.test("le o evento do Outlook tratando horario sem fuso como UTC", () => {
  const e = eventoDoProvedor(
    {
      id: "m1",
      subject: "Ligacao",
      body: { content: "texto" },
      start: { dateTime: "2026-12-24T13:00:00.0000000" },
      end: { dateTime: "2026-12-24T13:30:00.0000000" },
      isCompleted: true,
      lastModifiedDateTime: "2026-12-23T09:00:00Z",
    },
    "outlook",
  );
  assertEquals(e?.inicio, "2026-12-24T13:00:00.000Z");
  assertEquals(e?.concluido, true);
  assertEquals(e?.cancelado, false);
});

Deno.test("evento sem data de inicio e descartado em vez de virar 1970", () => {
  assertEquals(eventoDoProvedor({ id: "x", summary: "s" }, "gmail"), null);
  assertEquals(eventoDoProvedor({ id: "x", subject: "s" }, "outlook"), null);
});

Deno.test("o que vem do provedor vira alteracao da tarefa", () => {
  const noProvedor: Evento = {
    id: "ev-1",
    titulo: "Novo titulo",
    descricao: "nova descricao",
    inicio: "2026-12-25T09:00:00.000Z",
    fim: null,
    concluido: true,
    atualizadoEm: null,
    cancelado: false,
  };
  assertEquals(tarefaDoEvento(noProvedor, TAREFA), {
    title: "Novo titulo",
    description: "nova descricao",
    due_at: "2026-12-25T09:00:00.000Z",
    completed: true,
  });
});
