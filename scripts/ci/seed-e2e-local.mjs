// Semente das suítes E2E de fila e Instagram (etapa E165) num Supabase LOCAL:
// um usuário, uma organização em que ele é administrador e o motor de scrape web
// ligado. Imprime o id da organização (SMOKE_TEST_ORG_ID) na saída padrão.
//
// Usa a chave de servidor e escreve: por isso recusa qualquer URL que não seja
// 127.0.0.1/localhost.
import { createClient } from "@supabase/supabase-js";

const { VITE_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: serviceKey } =
  process.env;
const { E2E_TEST_EMAIL: email, E2E_TEST_PASSWORD: password } = process.env;

function falhar(motivo) {
  console.error(`seed-e2e-local: ${motivo}`);
  process.exit(1);
}

if (!url || !serviceKey || !email || !password) {
  falhar(
    "defina VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, E2E_TEST_EMAIL e E2E_TEST_PASSWORD",
  );
}
if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
  falhar(`só roda contra Supabase local; recebido ${new URL(url).hostname}`);
}

const admin = createClient(url, serviceKey, {
  auth: { persistSession: false },
});

function exigir({ data, error }, passo) {
  if (error) falhar(`${passo}: ${error.message}`);
  return data;
}

const { user } = exigir(
  await admin.auth.admin.createUser({ email, password, email_confirm: true }),
  "criar usuário",
);

const org = exigir(
  await admin
    .from("organizations")
    .insert({
      name: "E2E local",
      slug: `e2e-local-${Date.now()}`,
      owner_id: user.id,
    })
    .select("id")
    .single(),
  "criar organização",
);

exigir(
  await admin
    .from("organization_members")
    .upsert(
      { organization_id: org.id, user_id: user.id, role: "admin" },
      { onConflict: "organization_id,user_id" },
    ),
  "vincular administrador",
);

// Sem a flag o web-scrape-worker responde `disabled` e nada chega à fila morta.
const flags = exigir(
  await admin
    .from("feature_flags")
    .update({ is_enabled: true })
    .eq("flag_key", "web_scrape_enabled")
    .select("id"),
  "ligar web_scrape_enabled",
);
if (!flags.length) falhar("flag web_scrape_enabled não existe no banco local");

process.stdout.write(`${org.id}\n`);
