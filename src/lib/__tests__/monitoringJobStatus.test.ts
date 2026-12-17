import { describe, it, expect } from "vitest";
import {
  rotuloDoStatus,
  podeCancelar,
  ROTULO_DO_STATUS,
} from "@/lib/monitoringJobStatus";

/** Valores reais do enum `scrape_job_status` em produção. */
const ENUM_DO_BANCO = [
  "pending",
  "running",
  "working",
  "completed",
  "failed",
  "cancelled",
];

describe("vocabulário de status da execução (A-087/A-109)", () => {
  it("tem rótulo PT-BR para todo valor do enum do banco", () => {
    ENUM_DO_BANCO.forEach((valor) => {
      expect(ROTULO_DO_STATUS[valor], valor).toBeTruthy();
      expect(rotuloDoStatus(valor)).not.toBe(valor);
    });
  });

  it("não inventa rótulo para valor desconhecido", () => {
    expect(rotuloDoStatus("queued")).toBe("queued");
    expect(rotuloDoStatus(null)).toBe("—");
  });

  it("só deixa cancelar execução que ainda não terminou", () => {
    expect(podeCancelar("pending")).toBe(true);
    expect(podeCancelar("running")).toBe(true);
    expect(podeCancelar("working")).toBe(true);
    expect(podeCancelar("completed")).toBe(false);
    expect(podeCancelar("failed")).toBe(false);
    expect(podeCancelar("cancelled")).toBe(false);
    expect(podeCancelar(null)).toBe(false);
  });
});
