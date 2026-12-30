#!/usr/bin/env node
/** Testes do comparador semanal produção x main. Rodar: node --test scripts/inventario/producao-x-main.unit.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compararFuncoes,
  compararMigrations,
  julgarPublicacao,
  lerAposentadas,
  situacaoDaResposta,
} from './producao-x-main.mjs';

const A = '20260101000000_a.sql';
const B = '20260102000000_b.sql';
const reg = (...l) => l.map(([version, name]) => ({ version, name }));

test('migrations iguais em número e nome -> sem problema', () => {
  assert.deepEqual(compararMigrations([A, B], reg(['20260101000000', 'a'], ['20260102000000', 'b'])), []);
});

test('acusa os dois sentidos e o nome trocado', () => {
  assert.match(compararMigrations([A, B], reg(['20260101000000', 'a'])).join(), /fora da produção: 20260102000000_b/);
  assert.match(
    compararMigrations([A], reg(['20260101000000', 'a'], ['20260103000000', 'c'])).join(),
    /sem arquivo na main: 20260103000000_c/,
  );
  assert.match(compararMigrations([A], reg(['20260101000000', 'z'])).join(), /mesmo número, outro nome: 20260101000000/);
  assert.match(compararMigrations([A], reg(['20260101000000', null])).join(), /outro nome/);
});

test('número repetido e nome fora do padrão não passam calados', () => {
  const r = compararMigrations([A, '20260101000000_outra.sql', 'solta.sql'], reg(['20260101000000', 'a']));
  assert.equal(r.length, 2);
});

test('leitura vazia nunca vira "igual"', () => {
  assert.match(compararMigrations([A], []).join(), /nada foi comparado/);
  assert.match(compararMigrations([], reg(['20260101000000', 'a'])).join(), /nada foi comparado/);
  assert.match(compararFuncoes([], [], new Map()).join(), /nada foi comparado/);
});

test('funções: ausente, aposentada no ar e não verificada', () => {
  const s = new Map([
    ['ok', 'no-ar'],
    ['sumiu', 'ausente'],
    ['muda', 'desconhecido'],
    ['velha', 'no-ar'],
    ['morta', 'ausente'],
  ]);
  assert.deepEqual(compararFuncoes(['ok', 'sumiu', 'muda'], ['velha', 'morta'], s), [
    'função na main e fora do ar: sumiu',
    'função não verificada: muda',
    'função aposentada ainda no ar: velha',
  ]);
  assert.deepEqual(compararFuncoes(['ok'], ['ok'], s), [], 'nome que voltou para a main não é aposentado');
});

test('só o 404 do gateway prova ausência', () => {
  assert.equal(situacaoDaResposta(404, '{"code":"NOT_FOUND","message":"Requested function was not found"}'), 'ausente');
  assert.equal(situacaoDaResposta(404, '{"error":"empresa não encontrada"}'), 'no-ar');
  assert.equal(situacaoDaResposta(404, 'Not Found'), 'no-ar');
  assert.equal(situacaoDaResposta(401, ''), 'no-ar');
  assert.equal(situacaoDaResposta(503, '{"code":"BOOT_ERROR"}'), 'desconhecido');
});

test('publicação: contém, atrasada, recente e inexistente', () => {
  const d = { ultimoCommit: 'a'.repeat(40), horasDoCommit: 48, publicado: 'b'.repeat(40), contem: true };
  assert.deepEqual(julgarPublicacao(d), {});
  assert.ok(julgarPublicacao({ ...d, contem: false }).problema);
  assert.ok(julgarPublicacao({ ...d, contem: false, horasDoCommit: 2 }).aviso);
  assert.ok(julgarPublicacao({ ...d, contem: false, publicado: null }).problema);
});

test('retired.txt: ignora comentário e linha vazia', () => {
  assert.deepEqual(lerAposentadas('# lista\r\n\r\nvelha\nmorta # motivo\n'), ['velha', 'morta']);
});
