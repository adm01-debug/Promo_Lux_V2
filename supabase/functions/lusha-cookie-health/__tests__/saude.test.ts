import { describe, it, expect } from "vitest";
import { classificarCookie, DIAS_DE_AVISO } from "../saude";

/**
 * E167 (Q04-J3) — o aviso de cookie vencido nao pode chegar como sucesso.
 *
 * Sem cookie valido a busca de decisor para de funcionar; a classificacao e o
 * que faz o painel avisar antes (expirando) e depois (vencido).
 */

const AGORA = new Date("2026-12-28T12:00:00.000Z").getTime();
const emDias = (d: number) =>
  new Date(AGORA + d * 86_400_000).toISOString();

const registro = (extra: Record<string, unknown> = {}) => ({
  health_status: "healthy" as string | null,
  health_error: null as string | null,
  atualizado_em: emDias(-1),
  expires_at: emDias(90),
  ...extra,
});

describe("classificarCookie — saúde do cookie da Lusha", () => {
  it("cookie com folga é saudável", () => {
    const s = classificarCookie(registro(), AGORA);
    expect(s.status).toBe("healthy");
    expect(s.message).toBe("Cookie Lusha saudável.");
    expect(s.expires_in_days).toBe(90);
  });

  it("faltando uma semana ou menos, avisa que está expirando", () => {
    const s = classificarCookie(registro({ expires_at: emDias(DIAS_DE_AVISO) }), AGORA);
    expect(s.status).toBe("expiring_soon");
    expect(s.message).toContain("Renove em breve");
    expect(s.expires_in_days).toBe(DIAS_DE_AVISO);
  });

  it("data de expiração no passado vence, mesmo que o serviço diga saudável", () => {
    const s = classificarCookie(registro({ expires_at: emDias(-1) }), AGORA);
    expect(s.status).toBe("expired");
    expect(s.message).toContain("Renovação necessária");
  });

  it("serviço marcando expirado vence, mesmo com data futura", () => {
    const s = classificarCookie(registro({ health_status: "expired" }), AGORA);
    expect(s.status).toBe("expired");
  });

  it("erro no serviço carrega a mensagem do erro", () => {
    const s = classificarCookie(
      registro({ health_status: "error", health_error: "vault offline" }),
      AGORA,
    );
    expect(s.status).toBe("error");
    expect(s.message).toBe("vault offline");
  });

  it("erro sem detalhe tem mensagem própria", () => {
    const s = classificarCookie(registro({ health_status: "error" }), AGORA);
    expect(s.message).toContain("Verifique o vault");
  });

  it("sem data de expiração não inventa vencimento", () => {
    const s = classificarCookie(registro({ expires_at: null }), AGORA);
    expect(s.status).toBe("healthy");
    expect(s.expires_in_days).toBeNull();
  });

  it("conta os dias desde a última atualização", () => {
    const s = classificarCookie(registro({ atualizado_em: emDias(-30) }), AGORA);
    expect(s.days_since_update).toBe(30);
  });
});
