import type { CompanyWithCoords } from "./MapMarkerIcons";
import { isQualifiedScore, formatScore } from "@/components/lux/company-filters-utils";
import { escapeHtml, sanitizeUrl } from "@/lib/sanitize";

/**
 * O popup do Leaflet e montado como string HTML (innerHTML), portanto todo campo
 * vindo do banco entra escapado. Sem isso, um `name`/`website` com `<script>` ou
 * `javascript:` executa no navegador de quem abre o mapa.
 */
export function popupDaEmpresa(
  company: CompanyWithCoords,
  aoUsarComoCentro?: () => void,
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
          <button type="button" data-acao="usar-como-centro" style="margin-top:6px;width:100%;padding:4px 6px;border-radius:4px;border:1px solid #d4a520;background:transparent;color:#d4a520;font-size:11px;cursor:pointer">Usar como centro do raio</button>
        </div>
      `;
}
