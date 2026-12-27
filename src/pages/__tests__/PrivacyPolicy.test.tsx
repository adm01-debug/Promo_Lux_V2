import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import PrivacyPolicy from "../PrivacyPolicy";
import { ENCARREGADO } from "@/lib/encarregado-dados";

/**
 * A-153: a página pública dizia que só Supabase e Vercel recebiam dados — a
 * ficha interna (`docs/LGPD-DPA.md`) lista onze destinos —, não citava o
 * provedor de IA, omitia os dados pessoais de terceiros (contato profissional
 * prospectado) e não falava de transferência internacional.
 *
 * Estes testes travam o que o art. 9º da LGPD exige que esteja na página e
 * amarram a lista de operadores à ficha: acrescentar um destino no DPA sem
 * avisar o titular passa a reprovar aqui.
 */
const OPERADORES = [
  "Supabase",
  "Vercel",
  "Lusha",
  "LeadContact",
  "HikerAPI",
  "Bright Data",
  "Apify",
  "CNPJá",
  "Google Places",
  "Gmail API",
  "Graph",
  "HubSpot",
  "Twilio",
  "WhatsApp",
  "Salesforce",
  "Pipedrive",
  "OpenStreetMap",
];

const renderizar = () =>
  render(
    <MemoryRouter>
      <PrivacyPolicy />
    </MemoryRouter>,
  );

describe("página pública de privacidade", () => {
  it("publica nome e contato do encarregado (art. 41, §1)", () => {
    renderizar();
    expect(screen.getByText(ENCARREGADO.nome)).toBeInTheDocument();
    expect(screen.getAllByText(ENCARREGADO.email).length).toBeGreaterThan(0);
  });

  it("tem todas as seções que o titular precisa ler", () => {
    renderizar();
    for (const titulo of [
      "Quem somos",
      "Quais dados coletamos",
      "Para que usamos",
      "Com quem compartilhamos",
      "Transferência internacional",
      "Por quanto tempo guardamos",
      "Seus direitos",
    ]) {
      expect(screen.getByRole("heading", { name: titulo })).toBeInTheDocument();
    }
  });

  it("nomeia todos os operadores que recebem dado, não só a infraestrutura", () => {
    const { container } = renderizar();
    const texto = container.textContent ?? "";
    for (const operador of OPERADORES) {
      expect(texto, `operador ausente na página: ${operador}`).toContain(operador);
    }
    // O provedor de IA recebe texto do cliente (pontuação de lead, análise de
    // conversa) e era o destino que a página silenciava por completo.
    expect(texto).toMatch(/intelig[êe]ncia artificial/i);
  });

  it("avisa que há transferência internacional (art. 33)", () => {
    const { container } = renderizar();
    expect(container.textContent).toMatch(/fora do Brasil/i);
    expect(container.textContent).toMatch(/art\. 33/);
  });

  it("declara os dados pessoais de terceiros que a prospecção trata", () => {
    const { container } = renderizar();
    const texto = container.textContent ?? "";
    // Dizer só "dados públicos de empresas" escondia nome, telefone e LinkedIn
    // de pessoas físicas que o sistema guarda em `stakeholders`/`lusha_contacts`.
    expect(texto).toMatch(/contato de empresas prospectadas/i);
    expect(texto).toContain("LinkedIn");
    expect(texto).toContain("telefone");
  });

  it("informa os prazos de retenção que o expurgo automático aplica", () => {
    const { container } = renderizar();
    const texto = container.textContent ?? "";
    expect(texto).toContain("90 dias");
    expect(texto).toContain("365 dias");
    expect(texto).toContain("5 anos");
  });

  it("cada operador da página consta da ficha interna de operadores", () => {
    const dpa = readFileSync(
      join(__dirname, "..", "..", "..", "docs", "LGPD-DPA.md"),
      "utf8",
    );
    for (const operador of OPERADORES) {
      expect(dpa, `operador fora do DPA: ${operador}`).toContain(operador);
    }
  });
});
