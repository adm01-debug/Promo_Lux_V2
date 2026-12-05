import { describe, it, expect } from "vitest";
import { lerRespostaEmStream } from "../AIAgentView";

const sse = (corpo: string, tipo = "text/event-stream") =>
  new Response(corpo, { headers: { "content-type": tipo } });

describe("lerRespostaEmStream", () => {
  it("usa o evento done como texto final", async () => {
    const corpo =
      'data: {"choices":[{"delta":{"content":"Ol"}}]}\n\n' +
      'data: {"choices":[{"delta":{"content":"a"}}]}\n\n' +
      'event: done\ndata: {"reply":"Ola"}\n\n';
    await expect(lerRespostaEmStream(sse(corpo))).resolves.toBe("Ola");
  });

  it("monta o texto pelos deltas quando nao ha done", async () => {
    const corpo = 'data: {"choices":[{"delta":{"content":"par"}}]}\n\ndata: [DONE]\n\n';
    await expect(lerRespostaEmStream(sse(corpo))).resolves.toBe("par");
  });

  it("aceita resposta JSON do formato antigo", async () => {
    await expect(lerRespostaEmStream(sse('{"reply":"antigo"}', "application/json"))).resolves.toBe("antigo");
  });

  it("ignora evento malformado sem quebrar", async () => {
    const corpo = 'data: nao-e-json\n\nevent: done\ndata: {"reply":"ok"}\n\n';
    await expect(lerRespostaEmStream(sse(corpo))).resolves.toBe("ok");
  });
});
