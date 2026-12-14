// Service worker: monta a chamada a edge `extension-ingest` do projeto LUX.
//
// A API key fica em chrome.storage.local (nunca em chrome.storage.sync: sync
// replica a chave entre dispositivos do operador sem consentimento dele).

const CHAVE_CONFIG = "lux_config";

async function lerConfig() {
  const bruto = await chrome.storage.local.get(CHAVE_CONFIG);
  return bruto[CHAVE_CONFIG] || { supabaseUrl: "", apiKey: "" };
}

function normalizarUrl(valor) {
  return String(valor || "")
    .trim()
    .replace(/\/+$/, "");
}

async function enviarPerfil(perfil) {
  const config = await lerConfig();
  const base = normalizarUrl(config.supabaseUrl);
  const apiKey = String(config.apiKey || "").trim();
  if (!base || !apiKey) {
    return {
      ok: false,
      erro: "Configure a URL do projeto e a API key no popup.",
    };
  }
  const endpoint = `${base}/functions/v1/extension-ingest`;

  let resposta;
  try {
    resposta = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": apiKey,
      },
      body: JSON.stringify(perfil),
    });
  } catch (e) {
    return {
      ok: false,
      erro: `Falha de rede: ${e instanceof Error ? e.message : String(e)}`,
    };
  }

  let corpo = null;
  try {
    corpo = await resposta.json();
  } catch {
    corpo = null;
  }

  if (!resposta.ok) {
    const motivo =
      corpo && corpo.error ? corpo.error : `HTTP ${resposta.status}`;
    let dica = "";
    if (resposta.status === 401) dica = " API key invalida ou expirada.";
    if (resposta.status === 403)
      dica = " A chave precisa do scope 'extension'.";
    if (resposta.status === 429)
      dica = " Quota da chave estourou, tente mais tarde.";
    return { ok: false, erro: `${motivo}.${dica}` };
  }
  return { ok: true, resultado: corpo };
}

chrome.runtime.onMessage.addListener((mensagem, _remetente, responder) => {
  if (!mensagem) return false;
  if (mensagem.tipo === "LUX_ENVIAR_PERFIL") {
    enviarPerfil(mensagem.perfil).then(responder);
    return true;
  }
  if (mensagem.tipo === "LUX_LER_CONFIG") {
    lerConfig().then(responder);
    return true;
  }
  if (mensagem.tipo === "LUX_SALVAR_CONFIG") {
    chrome.storage.local
      .set({
        [CHAVE_CONFIG]: {
          supabaseUrl: normalizarUrl(mensagem.supabaseUrl),
          apiKey: String(mensagem.apiKey || "").trim(),
        },
      })
      .then(() => responder({ ok: true }));
    return true;
  }
  return false;
});
