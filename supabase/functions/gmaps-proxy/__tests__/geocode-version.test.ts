// Teste estrutural do A-119 no gmaps-proxy.
//
// A geocodificacao passou do navegador para o servidor (action=geocode). A
// gravacao de lat/lng precisa continuar levando `version`: se outra pessoa
// editou a empresa durante a fila, o update casa zero linhas e a empresa entra
// em `conflitos` em vez de ser sobrescrita em silencio.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const fonte = readFileSync(new URL("../index.ts", import.meta.url), "utf8");

function blocoDoGeocode(): string {
  const inicio = fonte.indexOf('if (action === "geocode" && req.method === "POST")');
  const marcador = "return new Response(JSON.stringify({ resultados, gravadas, conflitos })";
  const fim = fonte.indexOf(marcador, inicio);
  expect(inicio, "o handler do geocode mudou de lugar").toBeGreaterThan(0);
  expect(fim, "o retorno do geocode mudou de lugar").toBeGreaterThan(inicio);
  return fonte.slice(inicio, fim);
}

describe("gmaps-proxy: geocode nao sobrescreve empresa alterada (A-119)", () => {
  it("le a version da empresa na consulta", () => {
    const bloco = blocoDoGeocode();
    expect(bloco).toContain('.select("id, location, version")');
    expect(bloco).toContain("version:");
  });

  it("filtra o update pela version lida", () => {
    const bloco = blocoDoGeocode();
    expect(bloco).toContain('.eq("version", alvo.version)');
    const filtro = bloco.indexOf('.eq("version", alvo.version)');
    const retorno = bloco.indexOf('.select("id")', filtro);
    expect(filtro).toBeGreaterThan(-1);
    expect(retorno).toBeGreaterThan(filtro);
  });

  it("conta conflito quando o update casa zero linhas", () => {
    const bloco = blocoDoGeocode();
    expect(bloco).toContain("gravado && gravado.length === 0");
    expect(bloco).toContain("conflitos++");
    expect(fonte).toContain("JSON.stringify({ resultados, gravadas, conflitos })");
  });
});