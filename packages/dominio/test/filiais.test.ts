import { describe, expect, it } from 'vitest';
import { visivelPelaFilial } from '../src';

describe('filtro por filial (R-FIL-1)', () => {
  it('sem restrição, tudo passa', () => {
    expect(visivelPelaFilial({ restritoAFiliais: false, filiais: [] }, 'f1')).toBe(true);
  });

  it('com restrição, só as filiais do vínculo', () => {
    const escopo = { restritoAFiliais: true, filiais: ['f1'] };
    expect(visivelPelaFilial(escopo, 'f1')).toBe(true);
    expect(visivelPelaFilial(escopo, 'f2')).toBe(false);
  });

  it('dado do escritório inteiro (sem filial) continua visível', () => {
    expect(visivelPelaFilial({ restritoAFiliais: true, filiais: [] }, null)).toBe(true);
  });
});
