import { describe, expect, it } from 'vitest';
import {
  CONSECUTIVAS_PADRAO,
  COOLDOWN_HORAS_PADRAO,
  LIMITE_CRITICO_PADRAO,
  decidirAlerta,
  type CapturaSaude,
} from '../decisao.ts';

const AGORA = Date.parse('2026-12-28T12:00:00Z');
const CONFIG = { pending_critical: 100, consecutive: 3, cooldown_hours: 6 };

function capturas(...pendentes: number[]): CapturaSaude[] {
  return pendentes.map((p, i) => ({
    pending_items: p,
    captured_at: new Date(AGORA - i * 15 * 60_000).toISOString(),
  }));
}

const HA_7H = new Date(AGORA - 7 * 3600_000).toISOString();
const HA_1H = new Date(AGORA - 1 * 3600_000).toISOString();

describe('dlq-alerts: limite critico', () => {
  it('alerta quando todas as capturas estao em ou acima do limite', () => {
    const d = decidirAlerta(CONFIG, capturas(150, 120, 100), null, AGORA);
    expect(d.alertar).toBe(true);
    expect(d.motivo).toBeUndefined();
    expect(d.pendentes_no_topo).toBe(150);
    expect(d.limite_critico).toBe(100);
  });

  it('nao alerta quando a captura mais antiga da janela esta abaixo', () => {
    const d = decidirAlerta(CONFIG, capturas(150, 120, 99), null, AGORA);
    expect(d.alertar).toBe(false);
    expect(d.motivo).toBe('abaixo_do_limite');
  });

  it('nao alerta com pico isolado na ultima captura', () => {
    const d = decidirAlerta(CONFIG, capturas(900, 10, 10), null, AGORA);
    expect(d.alertar).toBe(false);
  });

  it('trata pending_items nulo como zero', () => {
    const d = decidirAlerta(
      CONFIG,
      [{ pending_items: null, captured_at: HA_1H }, ...capturas(200, 200)],
      null,
      AGORA,
    );
    expect(d.alertar).toBe(false);
  });

  it('usa 100 de limite quando a configuracao nao define', () => {
    const d = decidirAlerta(
      { pending_critical: undefined as unknown as number, consecutive: 1, cooldown_hours: 6 },
      capturas(100),
      null,
      AGORA,
    );
    expect(d.limite_critico).toBe(LIMITE_CRITICO_PADRAO);
    expect(d.alertar).toBe(true);
  });
});

describe('dlq-alerts: historico insuficiente', () => {
  it('nao alerta com menos capturas que o numero de consecutivas', () => {
    const d = decidirAlerta(CONFIG, capturas(500, 500), null, AGORA);
    expect(d.alertar).toBe(false);
    expect(d.motivo).toBe('historico_insuficiente');
    expect(CONSECUTIVAS_PADRAO).toBe(3);
  });

  it('nao alerta com historico vazio', () => {
    const d = decidirAlerta(CONFIG, [], null, AGORA);
    expect(d.motivo).toBe('historico_insuficiente');
  });

  it('basta uma consecutiva a menos para nao alertar', () => {
    const d = decidirAlerta({ ...CONFIG, consecutive: 4 }, capturas(500, 500, 500), null, AGORA);
    expect(d.motivo).toBe('historico_insuficiente');
  });
});

describe('dlq-alerts: cooldown', () => {
  it('nao repete o alerta dentro do cooldown', () => {
    const d = decidirAlerta(CONFIG, capturas(500, 500, 500), HA_1H, AGORA);
    expect(d.alertar).toBe(false);
    expect(d.motivo).toBe('em_cooldown');
    expect(d.cooldown_ms).toBe(6 * 3600_000);
  });

  it('volta a alertar depois do cooldown', () => {
    const d = decidirAlerta(CONFIG, capturas(500, 500, 500), HA_7H, AGORA);
    expect(d.alertar).toBe(true);
  });

  it('respeita cooldown configurado pela organizacao', () => {
    const dentro = decidirAlerta({ ...CONFIG, cooldown_hours: 12 }, capturas(500, 500, 500), HA_7H, AGORA);
    const fora = decidirAlerta({ ...CONFIG, cooldown_hours: 2 }, capturas(500, 500, 500), HA_7H, AGORA);
    expect(dentro.motivo).toBe('em_cooldown');
    expect(fora.alertar).toBe(true);
  });

  it('usa 6 horas de cooldown quando a configuracao nao define', () => {
    const d = decidirAlerta(
      { ...CONFIG, cooldown_hours: undefined as unknown as number },
      capturas(500, 500, 500),
      HA_1H,
      AGORA,
    );
    expect(d.cooldown_ms).toBe(COOLDOWN_HORAS_PADRAO * 3600_000);
    expect(d.motivo).toBe('em_cooldown');
  });
});