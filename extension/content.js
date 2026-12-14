// Extrai o perfil/empresa da pagina do LinkedIn sob demanda (o popup pede).
//
// Os seletores do LinkedIn mudam sem aviso, por isso cada campo tem um fallback
// e a extracao nunca lanca: campo que nao existir vira null e o payload segue.

const SELETORES = {
  nome: ["h1.text-heading-xlarge", "h1.top-card-layout__title", "h1"],
  cargo: [
    ".text-body-medium.break-words",
    ".top-card-layout__headline",
    "[data-generated-suggestion-target]",
  ],
  localizacao: [
    ".text-body-small.inline.t-black--light.break-words",
    ".top-card-layout__first-subline .text-body-small",
  ],
  sobre: [
    "#about ~ .display-flex .full-width",
    "section#about .display-flex .full-width",
  ],
  avatar: [
    "img.pv-top-card-profile-picture__image--show",
    "img.pv-top-card-profile-picture__image",
    "img.profile-photo-edit__preview",
    ".top-card-layout__entity-image",
  ],
  empresaAtual: [
    "#experience ~ .pvs-list__outer-container .pvs-entity:first-child .t-bold span[aria-hidden='true']",
    "#experience + div .pvs-entity:first-child .t-bold span[aria-hidden='true']",
    "section#experience .pvs-list__item--line-separated:first-child .t-bold span[aria-hidden='true']",
  ],
  empresaLink: [
    "#experience ~ .pvs-list__outer-container .pvs-entity:first-child a[href*='/company/']",
    "#experience + div .pvs-entity:first-child a[href*='/company/']",
  ],
};

function primeiroTexto(seletores, raiz) {
  for (const sel of seletores) {
    const el = raiz.querySelector(sel);
    const texto =
      el && el.textContent ? el.textContent.replace(/\s+/g, " ").trim() : "";
    if (texto) return texto;
  }
  return null;
}

function primeiroAtributo(seletores, raiz, atributo) {
  for (const sel of seletores) {
    const el = raiz.querySelector(sel);
    const valor = el && el.getAttribute(atributo);
    if (valor) return valor;
  }
  return null;
}

/** Nome da empresa costuma vir como "Cargo · Empresa"; isola o segundo pedaco. */
function empresaDoCargo(cargo) {
  if (!cargo) return null;
  const partes = cargo.split(/\s+[·@]\s+/);
  return partes.length > 1 ? partes[partes.length - 1].trim() : null;
}

function montarPerfil() {
  const ehEmpresa = location.pathname.startsWith("/company/");
  const url = location.href.split("?")[0].split("#")[0];

  if (ehEmpresa) {
    const nome = primeiroTexto(
      ["h1.org-top-card-summary__title", "h1.top-card-layout__title", "h1"],
      document,
    );
    return {
      linkedin_url: url,
      full_name:
        nome || document.title.replace(/\s*\|\s*LinkedIn.*$/i, "").trim(),
      company_name: nome,
      company_linkedin_url: url,
      company_industry: primeiroTexto(
        [".org-top-card-summary-info-list__info-item"],
        document,
      ),
      company_size: primeiroTexto(
        [".org-top-card-summary-info-list__info-item:nth-child(2)"],
        document,
      ),
      location: primeiroTexto(
        [".org-top-card-summary-info-list__info-item:nth-child(3)"],
        document,
      ),
      about: primeiroTexto(
        [
          "#about ~ .display-flex .full-width",
          "section#about .display-flex .full-width",
        ],
        document,
      ),
      avatar_url: primeiroAtributo(
        ["img.org-top-card-primary-content__logo"],
        document,
        "src",
      ),
      captured_at: new Date().toISOString(),
      tipo: "empresa",
    };
  }

  const cargo = primeiroTexto(SELETORES.cargo, document);
  const empresaLink = primeiroAtributo(SELETORES.empresaLink, document, "href");
  const empresaNomeBruto = primeiroTexto(SELETORES.empresaAtual, document);
  return {
    linkedin_url: url,
    full_name:
      primeiroTexto(SELETORES.nome, document) ||
      document.title.replace(/\s*\|\s*LinkedIn.*$/i, "").trim(),
    headline: cargo,
    location: primeiroTexto(SELETORES.localizacao, document),
    about: primeiroTexto(SELETORES.sobre, document),
    avatar_url: primeiroAtributo(SELETORES.avatar, document, "src"),
    company_name: empresaNomeBruto || empresaDoCargo(cargo),
    company_linkedin_url: empresaLink
      ? new URL(empresaLink, location.origin).href.split("?")[0]
      : null,
    captured_at: new Date().toISOString(),
    tipo: "perfil",
  };
}

chrome.runtime.onMessage.addListener((mensagem, _remetente, responder) => {
  if (mensagem && mensagem.tipo === "LUX_EXTRAIR_PERFIL") {
    try {
      responder({ ok: true, perfil: montarPerfil() });
    } catch (e) {
      responder({
        ok: false,
        erro: e instanceof Error ? e.message : String(e),
      });
    }
    return true;
  }
  return false;
});
