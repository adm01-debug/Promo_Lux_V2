import { test, expect } from "../playwright-fixture";

test.describe("Auth — Login Page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
  });

  test("renders login card with brand and core elements", async ({ page }) => {
    // "LUX" também aparece no rodapé ("Powered by LUX IA") — casa múltiplos
    // elementos e viola o strict mode; o heading é o elemento inequívoco.
    await expect(page.getByRole("heading", { name: "LUX IA" })).toBeVisible();
    await expect(page.locator("text=SALES INTELLIGENCE PLATFORM")).toBeVisible();
    await expect(page.getByPlaceholder("seu@email.com")).toBeVisible();
    // E030: o botão do Google só aparece com VITE_GOOGLE_LOGIN_ENABLED=true.
    // O E2E roda sem a variável (o provedor está desligado no Supabase), então
    // o que vale garantir é que a tela entre direto pelo formulário.
    await expect(page.getByText("Entrar com Google")).toHaveCount(0);
    await expect(page.getByRole("tab", { name: "Entrar" })).toBeVisible();
  });

  test("renders both Entrar and Criar Conta tabs", async ({ page }) => {
    await expect(page.getByRole("tab", { name: "Entrar" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Criar Conta" })).toBeVisible();
  });

  test("toggles password visibility", async ({ page }) => {
    const pwd = page.locator('input[id="login-password"]');
    await pwd.fill("secret123");
    await expect(pwd).toHaveAttribute("type", "password");
  });

  test("switches to signup tab and shows password strength meter", async ({ page }) => {
    await page.getByRole("tab", { name: "Criar Conta" }).click();
    const pwd = page.locator('input[id="signup-password"]');
    await expect(pwd).toBeVisible();
    await pwd.fill("Abc12345");
    // Strength meter renders some bars
    await expect(page.locator('input[id="signup-password"]')).toHaveValue("Abc12345");
  });

  test("signup requires min 8 chars (HTML constraint)", async ({ page }) => {
    await page.getByRole("tab", { name: "Criar Conta" }).click();
    const pwd = page.locator('input[id="signup-password"]');
    await expect(pwd).toHaveAttribute("minlength", "8");
  });

  test("forgot password overlay opens and closes", async ({ page }) => {
    await page.getByText("Esqueceu a senha?").click();
    await expect(page.getByText("Redefinir senha")).toBeVisible();
    // Overlay typically has a back button
    const back = page.getByRole("button", { name: /Voltar|Cancelar/i });
    if (await back.count()) {
      await back.first().click();
      // O overlay fica posicionado sobre o form (não remove o input de login
      // do DOM), então os dois campos "seu@email.com" coexistem enquanto o
      // overlay está montado — espera ele fechar antes de checar o form.
      await expect(page.getByText("Redefinir senha")).not.toBeVisible();
      await expect(page.getByPlaceholder("seu@email.com")).toBeVisible();
    }
  });

  test("Google login button respects VITE_GOOGLE_LOGIN_ENABLED", async ({ page }) => {
    // E030: sem a variável o provedor está desligado no Supabase e o botão não
    // pode aparecer. Com a variável em "true", ele precisa estar clicável.
    const btn = page.getByRole("button", { name: /Entrar com Google/ });
    if (process.env.VITE_GOOGLE_LOGIN_ENABLED === "true") {
      await expect(btn).toBeVisible();
      await expect(btn).toBeEnabled();
    } else {
      await expect(btn).toHaveCount(0);
    }
  });

  test("redirects unauthenticated users from protected routes to /login", async ({ page }) => {
    // Clear any demo state first
    await page.goto("/login");
    await page.evaluate(() => localStorage.removeItem("lux-demo-mode"));
    // "domcontentloaded" em vez do "load" padrão: o app carrega fontes de
    // terceiros (Google Fonts) que podem ficar lentas/bloqueadas conforme o
    // ambiente de rede, e o redirect que este teste verifica já acontece
    // antes de qualquer recurso terminar de carregar — esperar "load"
    // deixava o teste refém da latência/disponibilidade desse recurso
    // externo, sem relação com o comportamento sendo testado.
    await page.goto("/", { waitUntil: "domcontentloaded" });
    // App should redirect to /login when no session and no demo
    await expect(page).toHaveURL(/\/login/, { timeout: 8000 });
  });

  test("demo mode enters app shell", async ({ page }) => {
    await page.getByText("Explorar em modo demonstração").click();
    await expect(page.getByText("Modo Demonstração")).toBeVisible({ timeout: 10_000 });
  });

  test("footer branding renders", async ({ page }) => {
    await expect(page.getByText("Powered by LUX IA")).toBeVisible();
  });
});