// Popup: configura a chave, pede a extracao ao content script e dispara o envio.

const $ = (id) => document.getElementById(id);

function mostrarResultado(texto, erro) {
  const caixa = $("resultado");
  caixa.hidden = false;
  caixa.textContent = texto;
  caixa.className = erro ? "erro" : "";
}

async function carregarConfig() {
  const config = await chrome.runtime.sendMessage({ tipo: "LUX_LER_CONFIG" });
  $("supabaseUrl").value = (config && config.supabaseUrl) || "";
  $("apiKey").value = (config && config.apiKey) || "";
  return config || {};
}

async function abaAtual() {
  const [aba] = await chrome.tabs.query({ active: true, currentWindow: true });
  return aba;
}

function descreverPagina(aba) {
  if (!aba || !aba.url) return "Aba sem URL";
  if (!/^https:\/\/www\.linkedin\.com\/(in|company)\//.test(aba.url)) {
    return "Abra um perfil (/in/) ou uma empresa (/company/) do LinkedIn.";
  }
  return "Pronto para enviar esta página.";
}

async function enviar() {
  const config = await carregarConfig();
  if (!config.supabaseUrl || !config.apiKey) {
    mostrarResultado(
      "Preencha a URL do projeto e a API key antes de enviar.",
      true,
    );
    return;
  }

  const aba = await abaAtual();
  if (!aba || !aba.id) {
    mostrarResultado("Não consegui identificar a aba ativa.", true);
    return;
  }

  $("enviar").disabled = true;
  mostrarResultado("Lendo a página...", false);

  let extracao;
  try {
    extracao = await chrome.tabs.sendMessage(aba.id, {
      tipo: "LUX_EXTRAIR_PERFIL",
    });
  } catch {
    mostrarResultado(
      "A página não está pronta. Recarregue o perfil do LinkedIn (F5) e tente de novo.",
      true,
    );
    $("enviar").disabled = false;
    return;
  }

  if (!extracao || !extracao.ok || !extracao.perfil) {
    mostrarResultado(
      (extracao && extracao.erro) || "Não consegui ler a página.",
      true,
    );
    $("enviar").disabled = false;
    return;
  }

  mostrarResultado("Enviando para o LUX...", false);
  const envio = await chrome.runtime.sendMessage({
    tipo: "LUX_ENVIAR_PERFIL",
    perfil: extracao.perfil,
  });
  $("enviar").disabled = false;

  if (!envio || !envio.ok) {
    mostrarResultado((envio && envio.erro) || "Falha no envio.", true);
    return;
  }

  const r = envio.resultado || {};
  const partes = [
    r.company_created ? "Empresa criada" : "Empresa já existia",
    r.stakeholder_created ? "decisor criado" : "decisor atualizado",
  ];
  mostrarResultado(`OK — ${partes.join(", ")}.`, false);
}

document.addEventListener("DOMContentLoaded", async () => {
  await carregarConfig();
  const aba = await abaAtual();
  $("contexto").textContent = descreverPagina(aba);

  $("salvar").addEventListener("click", async () => {
    await chrome.runtime.sendMessage({
      tipo: "LUX_SALVAR_CONFIG",
      supabaseUrl: $("supabaseUrl").value,
      apiKey: $("apiKey").value,
    });
    mostrarResultado("Configuração salva.", false);
  });

  $("enviar").addEventListener("click", enviar);

  $("abrirKeys").addEventListener("click", (evento) => {
    evento.preventDefault();
    const base = String($("supabaseUrl").value || "")
      .trim()
      .replace(/\/+$/, "");
    const destino = base
      ? `${base.replace(".supabase.co", ".vercel.app")}`
      : "https://promo-lux-v2.vercel.app";
    chrome.tabs.create({ url: `${destino}/integrations` });
  });
});
