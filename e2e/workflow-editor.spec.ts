import { test, expect, type Page } from "../playwright-fixture";
import { loadEnv } from "vite";
import { E2E_ORG_ID, mockSessaoLogada } from "./helpers/lushaMocks";

/**
 * E393 — montar um workflow pela tela e ativar.
 *
 * Até 31/12/2026 o editor de "Editor Avançado" guardava os passos só na
 * própria lista: quem monta a criação (WorkflowsView) nunca recebia nada, o
 * botão "Criar & Ativar Workflow" ficava travado e o workflow saía sem passos.
 * Este spec segue o caminho da tela até o clique e confere o que foi enviado
 * para a edge `workflow-engine`, com a sessão e a rede de mentira — nada é
 * gravado em produção.
 */

const SUPABASE_URL = loadEnv("development", process.cwd(), "VITE_").VITE_SUPABASE_URL;

const TIPOS = [
  "Coletar",
  "Enriquecer",
  "Filtrar",
  "Enviar Email",
  "Aguardar",
  "Condição",
  "Notificar",
  "Webhook",
  "Adicionar Tag",
];

type PassoEnviado = { id: string; type: string; label: string; config: Record<string, unknown> };

/**
 * Prepara a tela de Workflows com sessão de mentira (admin da organização).
 * `travado` deixa a criação responder erro: a tela deve continuar abrindo a
 * lista de automações em vez de perder o que a pessoa clicou.
 */
async function abrirWorkflows(page: Page, opcoes: { travado?: boolean } = {}) {
  const enviados: PassoEnviado[][] = [];
  await page.addInitScript((org) => {
    localStorage.setItem("lux:active-org", org);
  }, E2E_ORG_ID);

  // A matriz de permissões vem do banco (useRolePermissions); o mock padrão
  // devolve lista vazia e o app cai no mapa estático — admin pode criar.
  // Antes da sessão de mentira: a rota registrada por último tem prioridade,
  // e a da sessão responde 404 para /functions/ — sem esta, a lista falha e o
  // cartão "Novo Workflow" (que depende da consulta) não aparece.
  await mockSessaoLogada(page, SUPABASE_URL);
  // No CI o bundle já fala com VITE_SUPABASE_URL (mock da sessão acima). Aqui o
  // bundle local aponta para o proxy CORS :54533; repassamos as chamadas reais
  // ao stack local (sem a CSP da resposta) e o mock acima cuida do resto.
  if (SUPABASE_URL && SUPABASE_URL.includes(":54521")) {
    const alvo = SUPABASE_URL.replace(":54521", ":54533");
    // O bundle local fala com :54533 (proxy) e guarda a sessão sob `sb-127-auth-token`;
    // o mock acima grava a sessão sob `sb-127-auth-token` porque o alvo é 127.0.0.1,
    // então a chave já coincide — nada a copiar.
    await page.route(`${alvo}/**`, async (route) => {
      const req = route.request();
      if (req.url().includes("error-report")) {
        return route.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' });
      }
      if (req.url().includes("/auth/v1/user")) {
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "00000000-0000-4000-8000-0000000000aa", aud: "authenticated", role: "authenticated", email: "e2e@exemplo.test", app_metadata: {}, user_metadata: {}, factors: [], created_at: new Date().toISOString() }) });
      }
      const resp = await route.fetch();
      const h = { ...resp.headers() };
      delete h["content-security-policy"];
      h["access-control-allow-origin"] = "*";
      h["access-control-allow-credentials"] = "true";
      return route.fulfill({ status: resp.status(), headers: h, body: await resp.text() });
    });
  }
  await page.route("**/functions/v1/workflow-engine*", async (route) => {
    console.log("[we]", route.request().method(), route.request().url().slice(0, 140));
    const acao = new URL(route.request().url()).searchParams.get("action");
    if (acao !== "create") {
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([]) });
    }
    if (opcoes.travado) {
      return route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ error: "motor indisponível (teste)" }),
      });
    }
    const corpo = JSON.parse(route.request().postData() ?? "{}") as { name: string; steps: PassoEnviado[] };
    enviados.push(corpo.steps ?? []);
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        id: "00000000-0000-4000-8000-0000000000e3",
        name: corpo.name,
        description: "",
        status: "active",
        steps: corpo.steps ?? [],
        config: {},
        leads_processed: 0,
        leads_qualified: 0,
        success_rate: 0,
        last_run_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }),
    });
  });

  // Tela direto pela URL: o modo demonstração mostra outra tela para
  // "Workflows" e o mock de sessão não devolve lista nenhuma.
  await page.goto("/?view=workflows");
  await expect(page.getByText("Workflows de Automação")).toBeVisible({ timeout: 15_000 });
  // "Novo Workflow" só aparece com a permissão resolvida (useCan): esperar o
  // botão evita clicar antes de o papel da organização chegar.
  await expect(page.getByRole("button", { name: /Novo Workflow/ })).toBeVisible({ timeout: 20_000 });
  return { enviados };
}

async function abrirEditorAvancado(page: Page, nome: string) {
  await page.getByRole("button", { name: /Novo Workflow/ }).click();
  const dialogo = page.getByRole("dialog");
  await expect(dialogo).toBeVisible();
  await dialogo.locator("input").first().fill(nome);
  await dialogo.getByRole("button", { name: /Editor Avançado/ }).click();
  return dialogo;
}

const botaoCriar = (dialogo: ReturnType<Page["getByRole"]>) =>
  dialogo.getByRole("button", { name: /Criar & Ativar Workflow/ });

test.describe("E393 — editor de passos do Workflow", () => {
  test("sem passos, não deixa criar", async ({ page }) => {
    await abrirWorkflows(page);
    const dialogo = await abrirEditorAvancado(page, "E393 sem passos");
    await expect(botaoCriar(dialogo)).toBeDisabled();
    await expect(dialogo.getByText("Nenhum passo configurado. Adicione etapas abaixo.")).toBeVisible();
  });

  test("os nove tipos de passo entram na ordem escolhida e liberam a criação", async ({ page }) => {
    await abrirWorkflows(page);
    const dialogo = await abrirEditorAvancado(page, "E393 pela tela");

    for (const tipo of TIPOS) {
      await dialogo.getByRole("button", { name: tipo, exact: true }).click();
    }

    const linhas = dialogo.locator("[data-passo-id]");
    await expect(linhas).toHaveCount(TIPOS.length);
    for (let i = 0; i < TIPOS.length; i++) {
      await expect(linhas.nth(i).locator("input").first()).toHaveValue(TIPOS[i]);
    }
    await expect(botaoCriar(dialogo)).toBeEnabled();
  });

  test("o que a tela monta chega inteiro na criação", async ({ page }) => {
    const { enviados } = await abrirWorkflows(page);
    const dialogo = await abrirEditorAvancado(page, "E393 enviado");

    for (const tipo of TIPOS) {
      await dialogo.getByRole("button", { name: tipo, exact: true }).click();
    }
    // Ajustes de dois passos, como a pessoa faria: a espera de 2 horas e a
    // notificação que avisa o resultado.
    await dialogo.getByLabel("Abrir ajustes do passo 5").click();
    const espera = dialogo.locator("[data-passo-id]").nth(4);
    await espera.getByRole("spinbutton").fill("2");
    await dialogo.getByLabel("Fechar ajustes do passo 5").click();

    await dialogo.getByLabel("Abrir ajustes do passo 7").click();
    const notificar = dialogo.locator("[data-passo-id]").nth(6);
    await notificar.getByPlaceholder("Mensagem da notificação").fill("Fluxo E393 concluído");
    await dialogo.getByLabel("Fechar ajustes do passo 7").click();

    await botaoCriar(dialogo).click();
    await expect(page.getByText("Workflow criado!")).toBeVisible({ timeout: 10_000 });

    expect(enviados).toHaveLength(1);
    const passos = enviados[0];
    expect(passos.map((p) => p.type)).toEqual([
      "scrape",
      "enrich",
      "filter",
      "email",
      "wait",
      "condition",
      "notify",
      "webhook",
      "tag",
    ]);
    expect(passos.map((p) => p.label)).toEqual(TIPOS);
    expect(passos[4].config).toMatchObject({ amount: 2 });
    expect(passos[6].config).toMatchObject({ message: "Fluxo E393 concluído" });
    // Fase do motor nos três passos que a têm (E041): sem ela o motor não sabe
    // o que rodar no scrape/enrich/ipc_score.
    expect(passos.filter((p) => "phase" in p && p.phase).map((p) => p.type)).toEqual([
      "scrape",
      "enrich",
      "filter",
    ]);
  });

  test("mover e remover passos pela tela vai para a criação", async ({ page }) => {
    const { enviados } = await abrirWorkflows(page);
    const dialogo = await abrirEditorAvancado(page, "E393 ordem");

    await dialogo.getByRole("button", { name: "Coletar", exact: true }).click();
    await dialogo.getByRole("button", { name: "Notificar", exact: true }).click();
    await dialogo.getByRole("button", { name: "Aguardar", exact: true }).click();
    await dialogo.getByLabel("Mover o passo 3 para cima").click();
    await dialogo.getByLabel("Remover o passo 1").click();
    await expect(dialogo.locator("[data-passo-id]")).toHaveCount(2);

    await botaoCriar(dialogo).click();
    await expect(page.getByText("Workflow criado!")).toBeVisible({ timeout: 10_000 });
    expect(enviados[0].map((p) => p.type)).toEqual(["wait", "notify"]);
  });

  test("com o motor fora, a tela continua de pé e avisa o motivo", async ({ page }) => {
    await abrirWorkflows(page, { travado: true });
    const dialogo = await abrirEditorAvancado(page, "E393 motor fora");
    await dialogo.getByRole("button", { name: "Notificar", exact: true }).click();
    await botaoCriar(dialogo).click();

    await expect(page.getByText("Workflows de Automação")).toBeVisible();
    await expect(page.getByText(/Erro/i).first()).toBeVisible({ timeout: 10_000 });
  });
});
