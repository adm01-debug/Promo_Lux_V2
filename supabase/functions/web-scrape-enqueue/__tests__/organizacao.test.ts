import { describe, expect, it } from 'vitest';
import { resolverOrganizacaoDoPedido, type ClienteDeMembros } from '../../_shared/organizacao-do-pedido.ts';

const ATIVA = '00000000-0000-0000-0000-0000000000aa';
const DE_FORA = '00000000-0000-0000-0000-0000000000bb';
const PADRAO = '00000000-0000-0000-0000-0000000000cc';

/** Cliente de mentira: o usuario so e membro da organizacao ATIVA. */
function cliente(opts: {
  padrao?: string | null;
  erroMem?: { message: string } | null;
  erroPadrao?: { message: string } | null;
} = {}): ClienteDeMembros & { chamadas: string[] } {
  const chamadas: string[] = [];
  return {
    chamadas,
    async buscarMembro(_uid, orgId) {
      chamadas.push(`membro:${orgId}`);
      if (opts.erroMem) return { organization_id: null, error: opts.erroMem };
      return { organization_id: orgId === ATIVA ? ATIVA : null, error: null };
    },
    async buscarPadrao(_uid) {
      chamadas.push('padrao');
      if (opts.erroPadrao) return { organization_id: null, error: opts.erroPadrao };
      const p = opts.padrao === undefined ? PADRAO : opts.padrao;
      return { organization_id: p, error: null };
    },
  };
}

describe('organizacao do pedido: organizacao ativa valida', () => {
  it('aceita a organizacao em que o usuario e membro', async () => {
    const r = await resolverOrganizacaoDoPedido(cliente(), 'u1', ATIVA);
    expect(r).toEqual({ ok: true, organization_id: ATIVA });
  });

  it('nao consulta o padrao quando a organizacao veio no pedido', async () => {
    const c = cliente();
    await resolverOrganizacaoDoPedido(c, 'u1', ATIVA);
    expect(c.chamadas).toEqual([`membro:${ATIVA}`]);
  });
});

describe('organizacao do pedido: organizacao de fora', () => {
  it('recusa com 403 not_a_member', async () => {
    const r = await resolverOrganizacaoDoPedido(cliente(), 'u1', DE_FORA);
    expect(r).toMatchObject({ ok: false, status: 403, error: 'not_a_member' });
  });

  it('nunca devolve a organizacao alheia, nem no fallback', async () => {
    const r = await resolverOrganizacaoDoPedido(cliente(), 'u1', DE_FORA);
    expect(r.ok).toBe(false);
    expect(JSON.stringify(r)).not.toContain(DE_FORA);
  });

  it('propaga falha da checagem como 500 membership_check_failed', async () => {
    const r = await resolverOrganizacaoDoPedido(
      cliente({ erroMem: { message: 'boom' } }),
      'u1',
      ATIVA,
    );
    expect(r).toMatchObject({ ok: false, status: 500, error: 'membership_check_failed', details: 'boom' });
  });
});

describe('organizacao do pedido: sem organizacao no pedido', () => {
  it('cai na organizacao padrao do usuario', async () => {
    const r = await resolverOrganizacaoDoPedido(cliente(), 'u1');
    expect(r).toEqual({ ok: true, organization_id: PADRAO });
  });

  it('trata string vazia como ausencia de organizacao', async () => {
    const r = await resolverOrganizacaoDoPedido(cliente(), 'u1', '   ');
    expect(r).toEqual({ ok: true, organization_id: PADRAO });
  });

  it('recusa com 403 no_organization quando o usuario nao tem nenhuma', async () => {
    const r = await resolverOrganizacaoDoPedido(cliente({ padrao: null }), 'u1');
    expect(r).toMatchObject({ ok: false, status: 403, error: 'no_organization' });
  });

  it('recusa com 403 no_organization quando a busca falhou', async () => {
    const r = await resolverOrganizacaoDoPedido(
      cliente({ erroPadrao: { message: 'rpc_off' } }),
      'u1',
    );
    expect(r).toMatchObject({ ok: false, status: 403, error: 'no_organization' });
  });
});