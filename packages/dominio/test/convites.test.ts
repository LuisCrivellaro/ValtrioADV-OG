import { describe, expect, it } from 'vitest';
import { expiracaoDoConvite, podeAceitarConvite, situacaoDoConvite, type Convite } from '../src';

const criadoEm = new Date('2026-12-06T12:00:00Z');
const base: Convite = { email: 'Pessoa@Exemplo.com', expiraEm: expiracaoDoConvite(criadoEm), aceitoEm: null, revogadoEm: null };

describe('convites (R-CON-1)', () => {
  it('vale 7 dias', () => {
    expect(base.expiraEm.toISOString()).toBe('2026-12-13T12:00:00.000Z');
    expect(situacaoDoConvite(base, new Date('2026-12-13T11:59:59Z'))).toBe('pendente');
    expect(situacaoDoConvite(base, new Date('2026-12-13T12:00:00Z'))).toBe('expirado');
  });

  it('é de uso único e pode ser revogado', () => {
    const agora = new Date('2026-12-07T00:00:00Z');
    expect(podeAceitarConvite({ ...base, aceitoEm: agora }, 'pessoa@exemplo.com', agora)).toMatchObject({ motivo: 'aceito' });
    expect(podeAceitarConvite({ ...base, revogadoEm: agora }, 'pessoa@exemplo.com', agora)).toMatchObject({ motivo: 'revogado' });
  });

  it('só a conta com o mesmo e-mail aceita, sem diferenciar maiúsculas', () => {
    const agora = new Date('2026-12-07T00:00:00Z');
    expect(podeAceitarConvite(base, ' pessoa@exemplo.COM ', agora).ok).toBe(true);
    expect(podeAceitarConvite(base, 'outra@exemplo.com', agora)).toMatchObject({ motivo: 'email_diferente' });
  });
});
