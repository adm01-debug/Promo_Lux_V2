import { describe, it, expect, vi, afterEach } from "vitest";
import {
  contaDeEnvioDaOrganizacao,
  enviarEmail,
  montarMime,
  codificarAssuntoMime,
  codificarBase64Url,
  type ClienteDeEmail,
  type ContaDeEmail,
} from "../email-da-organizacao.ts";

const CONTA: ContaDeEmail = {
  id: "conta-1",
  user_id: "user-1",
  provider: "gmail",
  email: "vendas@empresa.com.br",
  display_name: "Vendas LUX",
  access_token: "token-valido",
  refresh_token: "refresh",
  expires_at: new Date(Date.now() + 3_600_000).toISOString(),
  organization_id: "org-1",
  reconnect_required: false,
};

function clienteFalso(linhas: unknown[]) {
  const chamada: Record<string, unknown> = {};
  const cliente = {
    from(tabela: string) {
      chamada.tabela = tabela;
      return {
        select(cols: string) {
          chamada.cols = cols;
          return {
            eq(c1: string, v1: unknown) {
              chamada[c1] = v1;
              return {
                eq(c2: string, v2: unknown) {
                  chamada[c2] = v2;
                  return {
                    order(coluna: string, opcoes: { ascending: boolean }) {
                      chamada.order = `${coluna}:${opcoes.ascending}`;
                      return {
                        limit: async (n: number) => {
                          chamada.limit = n;
                          return { data: linhas, error: null };
                        },
                      };
                    },
                  };
                },
              };
            },
          };
        },
        update: () => ({ eq: async () => ({ error: null }) }),
      };
    },
  } as unknown as ClienteDeEmail;
  return { cliente, chamada };
}

afterEach(() => vi.unstubAllGlobals());

describe("contaDeEnvioDaOrganizacao (A-078)", () => {
  it("busca a conta ativa da organizacao, nunca a do usuario", async () => {
    const { cliente, chamada } = clienteFalso([CONTA]);
    const conta = await contaDeEnvioDaOrganizacao(cliente, "org-1");
    expect(conta?.id).toBe("conta-1");
    expect(chamada.tabela).toBe("email_accounts");
    expect(chamada.reconnect_required).toBe(false);
    expect(chamada.organization_id).toBe("org-1");
    expect(chamada.user_id).toBeUndefined();
    expect(chamada.limit).toBe(1);
  });

  it("devolve null quando a organizacao nao conectou conta", async () => {
    const { cliente } = clienteFalso([]);
    expect(await contaDeEnvioDaOrganizacao(cliente, "org-1")).toBeNull();
  });
});

describe("montagem do MIME", () => {
  it("usa o nome de exibicao e codifica o assunto com acento", () => {
    const mime = montarMime(CONTA, "dono@cliente.com", "Automação concluída", "texto", "<p>html</p>");
    expect(mime).toContain("From: Vendas LUX <vendas@empresa.com.br>");
    expect(mime).toContain("To: dono@cliente.com");
    expect(mime).toContain(`Subject: ${codificarAssuntoMime("Automação concluída")}`);
    expect(mime).toContain("multipart/alternative");
    expect(mime).toContain("texto");
    expect(mime).toContain("<p>html</p>");
    // O assunto nunca viaja cru: acento quebraria em cliente antigo.
    expect(mime).not.toContain("Subject: Automação");
  });

  it("base64url nao deixa + / nem =", () => {
    expect(codificarBase64Url("???~~~\u00ff\u00fe")).not.toMatch(/[+/=]/);
  });
});

describe("enviarEmail (A-078)", () => {
  it("posta no Gmail com o token da conta", async () => {
    const fetchFalso = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchFalso);
    await enviarEmail(CONTA, "dono@cliente.com", "Assunto", "texto", "<p>html</p>");
    expect(fetchFalso).toHaveBeenCalledTimes(1);
    const [url, init] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("gmail.googleapis.com");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer token-valido");
    expect(String(init.body)).toContain('"raw"');
  });

  it("posta no Microsoft Graph quando a conta e outlook", async () => {
    const fetchFalso = vi.fn(async () => new Response("", { status: 202 }));
    vi.stubGlobal("fetch", fetchFalso);
    await enviarEmail({ ...CONTA, provider: "outlook" }, "dono@cliente.com", "Assunto", "t", "<p>h</p>");
    const [url, init] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("graph.microsoft.com");
    expect(String(init.body)).toContain("MIME-Version: 1.0");
  });

  it("lanca com status e motivo quando o provedor recusa", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("quota exceeded", { status: 429 })));
    await expect(
      enviarEmail(CONTA, "dono@cliente.com", "Assunto", "t", "<p>h</p>"),
    ).rejects.toThrow(/Gmail send \[429\]: quota exceeded/);
  });
});
