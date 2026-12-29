import type { CompanyWithCoords } from "./MapMarkerIcons";
import { isQualifiedScore, formatScore } from "@/components/lux/company-filters-utils";
import { escapeHtml, sanitizeUrl } from "@/lib/sanitize";

/**
 * O popup do Leaflet e montado como string HTML (innerHTML), portanto todo campo
 * vindo do banco entra escapado. Sem isso, um `name`/`website` com `<script>` ou
 * `javascript:` executa no navegador de quem abre o mapa.
 */
export interface OpcoesPopup {
  /** Rótulo do botão que leva esta empresa para o centro do raio; omitido quando não dá para escolher. */
  rotuloUsarComoCentro?: string;
}

export function popupDaEmpresa(
  company: CompanyWithCoords,
  opcoes: OpcoesPopup = {},
): string {
  const nome = escapeHtml(company.name ?? "");
  const setor = company.sector ? `<p style="color:#888;margin:2px 0">${escapeHtml(company.sector)}</p>` : "";
  const local = company.location ? `<p style="margin:2px 0">📍 ${escapeHtml(company.location)}</p>` : "";
  const email = company.email ? `<p style="margin:2px 0">✉️ ${escapeHtml(company.email)}</p>` : "";
  const telefone = company.phone ? `<p style="margin:2px 0">📞 ${escapeHtml(company.phone)}</p>` : "";

  const siteSeguro = company.website ? sanitizeUrl(company.website) : "";
  // sanitizeUrl ja garante protocolo seguro (http/https/mailto); no href so
  // falta neutralizar aspas, para nao quebrar o atributo.
  const hrefSeguro = siteSeguro.replace(/"/g, "%22");
  const site = siteSeguro
    ? `<p style="margin:2px 0">🌐 <a href="${hrefSeguro}" target="_blank" rel="noopener noreferrer">${escapeHtml(siteSeguro.replace(/https?:\/\//, "").slice(0, 30))}</a></p>`
    : "";

  return `
        <div style="min-width:200px;font-size:12px;font-family:system-ui;">
          <p style="font-weight:700;font-size:14px;margin:0 0 4px">${nome}</p>
          ${setor}
          ${local}
          ${email}
          ${telefone}
          ${site}
          <div style="border-top:1px solid #333;margin-top:6px;padding-top:4px;display:flex;justify-content:space-between">
            <span style="font-weight:600">IPC Score</span>
            <span style="font-family:monospace;font-weight:700;color:${isQualifiedScore(company.ipc_score) ? "#22c55e" : "#d4a520"}">${formatScore(company.ipc_score)}</span>
          </div>
<<<<<<< HEAD
          ${opcoes.rotuloUsarComoCentro
            ? `<button type="button" data-acao="usar-como-centro"
                 style="margin-top:6px;width:100%;cursor:pointer;border:1px solid #555;border-radius:4px;
                        background:transparent;color:inherit;font-size:11px;padding:3px 6px">
                 ${escapeHtml(opcoes.rotuloUsarComoCentro)}
               </button>`
            : ""}
=======
          <button type="button" data-usar-como-centro style="width:100%;margin-top:6px;padding:4px;border-radius:6px;border:1px solid #555;background:transparent;color:inherit;font-size:11px;cursor:pointer">Usar como centro do raio</button>
>>>>>>> refs/tmp/pr818
        </div>
      `;
}
