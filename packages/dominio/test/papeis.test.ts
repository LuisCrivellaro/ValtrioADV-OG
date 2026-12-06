import { describe, expect, it } from 'vitest';
import { MATRIZ, PAPEIS, PAPEL_INFO, PERMISSOES, ehJuridico, permissoesDe, temPermissao } from '../src';

describe('matriz de papéis (fundação, seções 4 e 5)', () => {
  it('só usa permissões da lista fechada', () => {
    for (const papel of PAPEIS) {
      for (const p of MATRIZ[papel]) expect(PERMISSOES).toContain(p);
    }
  });

  it('todos veem a equipe', () => {
    for (const papel of PAPEIS) expect(temPermissao([papel], 'equipe.ver')).toBe(true);
  });

  it('R-PAP-4: aprovação jurídica só para papéis jurídicos, e todo papel jurídico a tem', () => {
    for (const papel of PAPEIS) {
      expect(temPermissao([papel], 'aprovacao.juridica')).toBe(PAPEL_INFO[papel].juridico);
    }
    expect(ehJuridico(['administrador', 'atendente', 'operacoes'])).toBe(false);
    expect(ehJuridico(['administrador', 'advogado'])).toBe(true);
  });

  it('só o administrador gerencia a equipe e as filiais', () => {
    const gestao = ['equipe.convidar', 'equipe.papeis.alterar', 'equipe.desativar', 'filiais.gerenciar'] as const;
    for (const papel of PAPEIS) {
      for (const p of gestao) expect(temPermissao([papel], p)).toBe(papel === 'administrador');
    }
  });

  it('o advogado responsável edita os dados do escritório e lê o log', () => {
    expect(temPermissao(['advogado_responsavel'], 'escritorio.dados.editar')).toBe(true);
    expect(temPermissao(['advogado_responsavel'], 'auditoria.ver')).toBe(true);
    expect(temPermissao(['advogado_responsavel'], 'equipe.convidar')).toBe(false);
  });

  it('papéis acumulados somam permissões', () => {
    const soma = permissoesDe(['advogado_responsavel', 'administrador']);
    expect(soma.has('aprovacao.juridica')).toBe(true);
    expect(soma.has('equipe.convidar')).toBe(true);
  });
});
