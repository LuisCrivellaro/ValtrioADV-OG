/** A matriz de papéis do banco é igual à de packages/dominio (fonte de verdade). */
import { describe, expect, it } from 'vitest';
import { MATRIZ, PAPEIS, PAPEL_INFO, PERMISSOES } from '@valtrio/dominio';
import { bancoDeTeste, linhas } from './ajuda';

const db = bancoDeTeste();

describe('contrato entre domínio e banco', () => {
  it('papéis e atributo jurídico', async () => {
    const rows = await linhas<{ papel: string; nome: string; juridico: boolean }>(db(), 'select papel::text, nome, juridico from public.papeis');
    const esperado = PAPEIS.map((p) => ({ papel: p, nome: PAPEL_INFO[p].nome, juridico: PAPEL_INFO[p].juridico }));
    expect(rows.sort((a, b) => a.papel.localeCompare(b.papel))).toEqual(esperado.sort((a, b) => a.papel.localeCompare(b.papel)));
  });

  it('lista de permissões', async () => {
    const rows = await linhas<{ permissao: string }>(db(), 'select permissao from public.permissoes');
    expect(rows.map((r) => r.permissao).sort()).toEqual([...PERMISSOES].sort());
  });

  it('matriz papel × permissão', async () => {
    const rows = await linhas<{ papel: string; permissao: string }>(db(), 'select papel::text, permissao from public.papel_permissoes');
    const banco = rows.map((r) => `${r.papel}:${r.permissao}`).sort();
    const dominio = PAPEIS.flatMap((p) => MATRIZ[p].map((perm) => `${p}:${perm}`)).sort();
    expect(banco).toEqual(dominio);
  });
});
