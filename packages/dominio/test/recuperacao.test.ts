import { describe, expect, it } from 'vitest';
import { formatarCodigoRecuperacao, normalizarCodigoRecuperacao } from '../src';

describe('códigos de recuperação', () => {
  it('normaliza maiúsculas, espaços e hífens', () => {
    expect(normalizarCodigoRecuperacao(' abcde-fghjk ')).toBe('ABCDEFGHJK');
  });
  it('formata em dois blocos', () => {
    expect(formatarCodigoRecuperacao('abcdefghjk')).toBe('ABCDE-FGHJK');
  });
});
