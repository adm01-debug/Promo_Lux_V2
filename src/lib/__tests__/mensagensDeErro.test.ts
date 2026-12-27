import { describe, expect, it } from "vitest";
import {
  mensagemDeErro,
  textoDoErro,
  traduzirErroTecnico,
} from "@/lib/mensagensDeErro";
import { AVISO_MFA_ADMIN } from "@/lib/mfa-policy";

// A-109: erro técnico em inglês não pode chegar ao usuário.
describe("tradução de erro técnico", () => {
  it("traduz as recusas mais comuns do banco", () => {
    expect(
      traduzirErroTecnico(
        'duplicate key value violates unique constraint "companies_cnpj_uk"',
      ),
    ).toBe("Já existe um registro com esses dados.");
    expect(
      traduzirErroTecnico(
        'insert or update on table "deals" violates foreign key constraint "deals_stage_id_fkey"',
      ),
    ).toBe(
      "Este registro está ligado a outros e não pode ser alterado ou removido assim.",
    );
    expect(
      traduzirErroTecnico(
        'null value in column "title" of relation "deal_activities" violates not-null constraint',
      ),
    ).toBe("Faltou preencher um campo obrigatório.");
    expect(
      traduzirErroTecnico(
        'new row for relation "deals" violates check constraint "deals_status_check"',
      ),
    ).toBe("Algum valor informado não é aceito pelo sistema.");
  });

  it("recusa de segundo fator usa o mesmo aviso do portão de cadastro", () => {
    expect(
      traduzirErroTecnico("segundo fator obrigatorio para administradores"),
    ).toBe(AVISO_MFA_ADMIN);
  });

  it("traduz falta de permissão sem citar tabela nem política", () => {
    const rls = traduzirErroTecnico(
      'new row violates row-level security policy for table "companies"',
    );
    expect(rls).toBe(
      "Você não tem permissão para gravar este registro nesta organização.",
    );
    expect(rls).not.toMatch(/row-level|policy|table/i);
    expect(traduzirErroTecnico("permission denied for table audit_logs")).toBe(
      "Seu perfil não tem permissão para esta ação.",
    );
  });

  it("traduz sessão expirada e credencial errada", () => {
    expect(traduzirErroTecnico("JWT expired")).toBe(
      "Sua sessão expirou. Entre de novo.",
    );
    expect(traduzirErroTecnico("Invalid login credentials")).toBe(
      "E-mail ou senha incorretos.",
    );
  });

  it("traduz falha de rede e serviço fora do ar", () => {
    expect(traduzirErroTecnico("Failed to fetch")).toBe(
      "Sem conexão com o servidor. Verifique a internet e tente de novo.",
    );
    expect(
      traduzirErroTecnico("Edge Function returned a non-2xx status code"),
    ).toBe(
      "A função do servidor não respondeu. Tente de novo em alguns minutos.",
    );
    expect(traduzirErroTecnico("503 Service Unavailable")).toBe(
      "O serviço está indisponível no momento. Tente de novo em alguns minutos.",
    );
  });

  it("deixa passar o que não reconhece, sem inventar explicação", () => {
    expect(
      traduzirErroTecnico(
        "Escolha o motivo da perda antes de mover para Perdido",
      ),
    ).toBe("Escolha o motivo da perda antes de mover para Perdido");
    expect(traduzirErroTecnico("mensagem bem específica do domínio")).toBe(
      "mensagem bem específica do domínio",
    );
  });

  it("lê o texto de erro do PostgREST, que não é instância de Error", () => {
    const erroDoPostgrest = {
      message: "JWT expired",
      code: "PGRST301",
      details: null,
      hint: null,
    };
    expect(erroDoPostgrest instanceof Error).toBe(false);
    expect(traduzirErroTecnico(erroDoPostgrest)).toBe(
      "Sua sessão expirou. Entre de novo.",
    );
    expect(
      textoDoErro({ error_description: "Invalid login credentials" }),
    ).toBe("Invalid login credentials");
  });

  it("nunca devolve undefined nem [object Object]", () => {
    expect(traduzirErroTecnico(undefined)).toBe("");
    expect(traduzirErroTecnico({})).toBe("");
    expect(mensagemDeErro(undefined)).toBe(
      "Não foi possível concluir. Tente de novo.",
    );
    expect(mensagemDeErro({}, "Erro desconhecido.")).toBe("Erro desconhecido.");
    expect(mensagemDeErro(new Error("Failed to fetch"))).toBe(
      "Sem conexão com o servidor. Verifique a internet e tente de novo.",
    );
  });
});

// A porta única: qualquer aviso que passe por `toast()` já sai traduzido, sem
// precisar mudar os ~85 pontos de chamada.
describe("porta única dos avisos (use-toast)", () => {
  it("traduz a descrição e o título vindos crus do banco", async () => {
    const { renderHook, act } = await import("@testing-library/react");
    const { useToast, toast } = await import("@/hooks/use-toast");
    const { result } = renderHook(() => useToast());

    act(() => {
      toast({ title: "Falha ao salvar", description: "JWT expired" });
    });
    expect(result.current.toasts[0].description).toBe(
      "Sua sessão expirou. Entre de novo.",
    );
    expect(result.current.toasts[0].title).toBe("Falha ao salvar");
  });

  it("não mexe em aviso que já está em PT-BR", async () => {
    const { renderHook, act } = await import("@testing-library/react");
    const { useToast, toast } = await import("@/hooks/use-toast");
    const { result } = renderHook(() => useToast());

    act(() => {
      toast({ title: "Tudo certo", description: "Negócio criado" });
    });
    expect(result.current.toasts[0].description).toBe("Negócio criado");
  });
});
