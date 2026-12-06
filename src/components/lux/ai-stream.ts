// Separado do componente: exportar funcao em arquivo .tsx quebra o fast refresh.
/**
 * Le o SSE do `ai-agent`. O evento `done` traz o texto completo (e o evento que
 * deve ser persistido); se o servidor ainda responder JSON puro, cai no
 * formato antigo. Devolve o texto acumulado.
 */
export async function lerRespostaEmStream(res: Response): Promise<string> {
  const tipo = res.headers.get("content-type") ?? "";
  if (!tipo.includes("text/event-stream") || !res.body) {
    const { reply } = await res.json();
    return typeof reply === "string" ? reply : "";
  }

  const leitor = res.body.getReader();
  const dec = new TextDecoder();
  let buffer = "";
  let texto = "";
  let completo = "";

  while (true) {
    const { done, value } = await leitor.read();
    if (done) break;
    buffer += dec.decode(value, { stream: true });
    const blocos = buffer.split("\n\n");
    buffer = blocos.pop() ?? "";
    for (const bloco of blocos) {
      const evento = /^event:\s*(.+)$/m.exec(bloco)?.[1]?.trim();
      const dados = bloco
        .split("\n")
        .filter((l) => l.startsWith("data:"))
        .map((l) => l.slice(5).trim())
        .join("\n");
      if (!dados || dados === "[DONE]") continue;
      if (evento === "done") {
        try {
          completo = JSON.parse(dados)?.reply ?? "";
        } catch {
          completo = texto;
        }
        continue;
      }
      try {
        const delta = JSON.parse(dados)?.choices?.[0]?.delta?.content;
        if (typeof delta === "string") texto += delta;
      } catch {
        // evento sem JSON utilizável: ignora
      }
    }
  }

  return completo || texto;
}

