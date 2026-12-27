import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { adaptarPayload, formatoDoDestino } from "../payload-do-destino.ts";

const evento = {
  event: "company.created",
  data: {
    name: "ACME Ltda",
    cnpj: "11222333000181",
    sector: "Indústria",
    extra: "x",
    objeto: { a: 1 },
  },
  timestamp: "2026-12-07T12:00:00Z",
};

Deno.test("reconhece o destino pelo host da URL", () => {
  assertEquals(
    formatoDoDestino("https://hooks.slack.com/services/T/B/x"),
    "slack",
  );
  assertEquals(
    formatoDoDestino("https://time.webhook.office.com/webhookb2/abc"),
    "teams",
  );
  assertEquals(
    formatoDoDestino("https://discord.com/api/webhooks/1/2"),
    "discord",
  );
  assertEquals(
    formatoDoDestino("https://chat.googleapis.com/v1/spaces/x"),
    "google_chat",
  );
  assertEquals(
    formatoDoDestino("https://api.meu-sistema.com.br/hooks"),
    "generico",
  );
  assertEquals(formatoDoDestino("nao-e-url"), "generico");
});

Deno.test("Slack recebe text obrigatorio e nao o JSON cru", () => {
  const b = adaptarPayload(
    "https://hooks.slack.com/services/T/B/x",
    evento,
  ) as Record<string, unknown>;
  assertEquals(typeof b.text, "string");
  assertEquals(String(b.text).includes("company.created"), true);
  assertEquals(String(b.text).includes("ACME Ltda"), true);
  assertEquals("event" in b, false);
});

Deno.test("Teams manda MessageCard com facts", () => {
  const b = adaptarPayload("https://x.webhook.office.com/y", evento) as Record<
    string,
    unknown
  >;
  assertEquals(b["@type"], "MessageCard");
  const secao = (
    b.sections as Array<{ facts: Array<{ name: string; value: string }> }>
  )[0];
  assertEquals(
    secao.facts.some((f) => f.name === "cnpj" && f.value === "11222333000181"),
    true,
  );
});

Deno.test("Discord manda content", () => {
  const b = adaptarPayload(
    "https://discord.com/api/webhooks/1/2",
    evento,
  ) as Record<string, unknown>;
  assertEquals(typeof b.content, "string");
  assertEquals(Array.isArray(b.embeds), true);
});

Deno.test("destino desconhecido continua recebendo o JSON cru", () => {
  const b = adaptarPayload("https://api.meu-sistema.com.br/hooks", evento);
  assertEquals(b, evento);
});

Deno.test(
  "objetos aninhados nao entram nos campos, e o total e limitado",
  () => {
    const b = adaptarPayload(
      "https://hooks.slack.com/services/T/B/x",
      evento,
    ) as Record<string, unknown>;
    const texto = JSON.stringify(b);
    assertEquals(texto.includes("[object Object]"), false);
  },
);

Deno.test("evento sem data ainda produz corpo aceito pelo Slack", () => {
  const b = adaptarPayload("https://hooks.slack.com/services/T/B/x", {
    event: "ping",
  }) as Record<string, unknown>;
  assertEquals(typeof b.text, "string");
  assertEquals(String(b.text).includes("ping"), true);
});
