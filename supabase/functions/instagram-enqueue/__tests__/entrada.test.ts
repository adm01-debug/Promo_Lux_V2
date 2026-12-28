import { describe, expect, it } from 'vitest';
import {
  CUSTO_POR_ITEM,
  SLA_BASE_SEGUNDOS,
  SLA_MAXIMO_SEGUNDOS,
  SLA_MINIMO_SEGUNDOS,
  ehPedidoRepetido,
  respostaEnfileiramento,
  slaDerivado,
  slaDoPedido,
} from '../entrada.ts';
import type { InstagramTargetType } from '../../_shared/instagram-config-hash.ts';
import { CorpoEnfileirarInstagram } from '../schema.ts';

describe('instagram-enqueue: SLA derivado', () => {
  it('soma 60s de base ao custo por item de cada tipo de alvo', () => {
    expect(CUSTO_POR_ITEM.profile).toBe(2.0);
    expect(CUSTO_POR_ITEM.posts).toBe(1.5);
    expect(CUSTO_POR_ITEM.hashtag).toBe(1.2);
    expect(CUSTO_POR_ITEM.comments).toBe(0.8);
    expect(slaDerivado('profile', 100)).toBe(Math.round(60 + 2.0 * 100));
    expect(slaDerivado('posts', 100)).toBe(Math.round(60 + 1.5 * 100));
    expect(slaDerivado('hashtag', 100)).toBe(Math.round(60 + 1.2 * 100));
    expect(slaDerivado('comments', 100)).toBe(Math.round(60 + 0.8 * 100));
  });

  it('respeita o piso de 30s e o teto de 3600s', () => {
    // A base de 60s ja fica acima do piso; o piso existe como rede de
    // seguranca caso a base diminua e continua aplicado por Math.max.
    expect(slaDerivado('comments', 1)).toBe(Math.round(SLA_BASE_SEGUNDOS + 0.8));
    expect(slaDerivado('comments', 1)).toBeGreaterThanOrEqual(SLA_MINIMO_SEGUNDOS);
    // O schema limita limit a 1000, entao o maior SLA pratico e 60+2*1000.
    expect(slaDerivado('profile', 1000)).toBe(Math.round(SLA_BASE_SEGUNDOS + 2.0 * 1000));
    expect(slaDerivado('profile', 1000)).toBeLessThanOrEqual(SLA_MAXIMO_SEGUNDOS);
    // Acima do schema o teto ainda segura.
    expect(slaDerivado('profile', 5000)).toBe(SLA_MAXIMO_SEGUNDOS);
  });

  it('sla_seconds pedido vence o derivado', () => {
    expect(slaDoPedido('profile', 100, 900)).toBe(900);
    expect(slaDoPedido('profile', 100, null)).toBe(slaDerivado('profile', 100));
    expect(slaDoPedido('profile', 100, undefined)).toBe(slaDerivado('profile', 100));
  });

  it('cobre os quatro tipos aceitos pelo schema', () => {
    const tipos: InstagramTargetType[] = ['profile', 'posts', 'hashtag', 'comments'];
    for (const t of tipos) {
      const s = slaDerivado(t, 200);
      expect(s).toBeGreaterThanOrEqual(SLA_MINIMO_SEGUNDOS);
      expect(s).toBeLessThanOrEqual(SLA_MAXIMO_SEGUNDOS);
    }
  });
});

describe('instagram-enqueue: contrato do corpo', () => {
  const base = { target_type: 'profile', target_value: 'perfil' };

  it('aceita limit dentro da faixa e recusa acima de 1000', () => {
    expect(CorpoEnfileirarInstagram.safeParse({ ...base, params: { limit: 1000 } }).success).toBe(true);
    expect(CorpoEnfileirarInstagram.safeParse({ ...base, params: { limit: 1001 } }).success).toBe(false);
    expect(CorpoEnfileirarInstagram.safeParse({ ...base, params: { limit: 100000 } }).success).toBe(false);
  });

  it('aceita sla_seconds so entre 10 e 3600', () => {
    expect(CorpoEnfileirarInstagram.safeParse({ ...base, params: { sla_seconds: 10 } }).success).toBe(true);
    expect(CorpoEnfileirarInstagram.safeParse({ ...base, params: { sla_seconds: 3600 } }).success).toBe(true);
    expect(CorpoEnfileirarInstagram.safeParse({ ...base, params: { sla_seconds: 9 } }).success).toBe(false);
    expect(CorpoEnfileirarInstagram.safeParse({ ...base, params: { sla_seconds: 3601 } }).success).toBe(false);
  });

  it('preenche params com objeto vazio quando ausente', () => {
    const r = CorpoEnfileirarInstagram.safeParse(base);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.params).toEqual({});
  });

  it('descarta campo desconhecido em vez de recusar', () => {
    const r = CorpoEnfileirarInstagram.safeParse({ ...base, params: { limit: 50, extra: 1 } });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.params).toEqual({ limit: 50 });
  });

  it('recusa tipo de alvo fora dos quatro previstos', () => {
    expect(CorpoEnfileirarInstagram.safeParse({ ...base, target_type: 'stories' }).success).toBe(false);
    expect(CorpoEnfileirarInstagram.safeParse({ ...base, target_type: 'comments' }).success).toBe(true);
  });
});

describe('instagram-enqueue: pedido repetido', () => {
  it('trata 23505 e demais violacoes de unicidade como repetido', () => {
    expect(ehPedidoRepetido('23505')).toBe(true);
    expect(ehPedidoRepetido('23503')).toBe(true);
  });

  it('nao trata erro comum de banco nem ausencia de codigo como repetido', () => {
    expect(ehPedidoRepetido('42P01')).toBe(false);
    expect(ehPedidoRepetido(null)).toBe(false);
    expect(ehPedidoRepetido(undefined)).toBe(false);
    expect(ehPedidoRepetido('')).toBe(false);
  });
});

describe('instagram-enqueue: resposta', () => {
  it('devolve 200 com queue_id, trace_id e deduplicated', () => {
    const r = respostaEnfileiramento({ id: 'q1', trace_id: 't1' }, false);
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ queue_id: 'q1', trace_id: 't1', deduplicated: false });
  });

  it('marca deduplicated=true quando devolve a tarefa existente', () => {
    const r = respostaEnfileiramento({ id: 'q1', trace_id: null }, true);
    expect(r.body).toEqual({ queue_id: 'q1', trace_id: null, deduplicated: true });
  });
});