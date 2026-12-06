import { describe, expect, it } from 'vitest';
import { validarAlteracaoDePapeis, validarDesativacao, validarReativacao, type Vinculo } from '../src';

const admin: Vinculo = { id: 'v1', contaId: 'c1', estado: 'ativo', papeis: ['administrador'] };
const advogado: Vinculo = { id: 'v2', contaId: 'c2', estado: 'ativo', papeis: ['advogado'] };
const ator = { contaId: admin.contaId, papeis: admin.papeis };

describe('alteração de papéis', () => {
  it('administrador altera papéis de outra pessoa', () => {
    const r = validarAlteracaoDePapeis({ ator, alvo: advogado, novosPapeis: ['advogado_responsavel'], vinculosDoEscritorio: [admin, advogado] });
    expect(r.ok).toBe(true);
  });

  it('R-PAP-1: ninguém altera os próprios papéis', () => {
    const r = validarAlteracaoDePapeis({ ator, alvo: admin, novosPapeis: ['administrador', 'advogado'], vinculosDoEscritorio: [admin] });
    expect(r).toMatchObject({ ok: false, motivo: 'proprio_vinculo' });
  });

  it('quem não é administrador não altera papéis', () => {
    const r = validarAlteracaoDePapeis({
      ator: { contaId: advogado.contaId, papeis: advogado.papeis },
      alvo: admin,
      novosPapeis: ['advogado'],
      vinculosDoEscritorio: [admin, advogado],
    });
    expect(r).toMatchObject({ ok: false, motivo: 'sem_permissao' });
  });

  it('R-PAP-3: vínculo ativo precisa de pelo menos um papel', () => {
    const r = validarAlteracaoDePapeis({ ator, alvo: advogado, novosPapeis: [], vinculosDoEscritorio: [admin, advogado] });
    expect(r).toMatchObject({ ok: false, motivo: 'sem_papel' });
  });

  it('recusa papel desconhecido', () => {
    const r = validarAlteracaoDePapeis({ ator, alvo: advogado, novosPapeis: ['socio'], vinculosDoEscritorio: [admin, advogado] });
    expect(r).toMatchObject({ ok: false, motivo: 'papel_invalido' });
  });

  it('R-PAP-2: não tira o papel do último administrador ativo', () => {
    const outroAdmin: Vinculo = { id: 'v3', contaId: 'c3', estado: 'ativo', papeis: ['administrador'] };
    const desativado: Vinculo = { id: 'v4', contaId: 'c4', estado: 'desativado', papeis: ['administrador'] };
    // c3 tenta tirar o admin de c1, mas c3 também é admin: sobram dois → permitido.
    const ok = validarAlteracaoDePapeis({
      ator: { contaId: 'c3', papeis: ['administrador'] },
      alvo: admin,
      novosPapeis: ['advogado'],
      vinculosDoEscritorio: [admin, outroAdmin, desativado],
    });
    expect(ok.ok).toBe(true);
    // Só c1 é admin ativo (o de c4 está desativado).
    const recusado = validarAlteracaoDePapeis({
      ator: { contaId: 'c3', papeis: ['administrador'] },
      alvo: admin,
      novosPapeis: ['advogado'],
      vinculosDoEscritorio: [admin, { ...outroAdmin, papeis: ['advogado'] }, desativado],
    });
    expect(recusado).toMatchObject({ ok: false, motivo: 'ultimo_administrador' });
  });
});

describe('desativação e reativação', () => {
  it('administrador desativa outra pessoa', () => {
    expect(validarDesativacao({ ator, alvo: advogado, vinculosDoEscritorio: [admin, advogado] }).ok).toBe(true);
  });

  it('ninguém desativa o próprio vínculo', () => {
    expect(validarDesativacao({ ator, alvo: admin, vinculosDoEscritorio: [admin] })).toMatchObject({ motivo: 'proprio_vinculo' });
  });

  it('não desativa o último administrador', () => {
    const r = validarDesativacao({
      ator: { contaId: 'c9', papeis: ['administrador'] },
      alvo: admin,
      vinculosDoEscritorio: [admin, advogado],
    });
    expect(r).toMatchObject({ ok: false, motivo: 'ultimo_administrador' });
  });

  it('reativa só vínculo desativado', () => {
    expect(validarReativacao({ ator, alvo: { ...advogado, estado: 'desativado' } }).ok).toBe(true);
    expect(validarReativacao({ ator, alvo: advogado })).toMatchObject({ motivo: 'ja_ativo' });
  });
});
