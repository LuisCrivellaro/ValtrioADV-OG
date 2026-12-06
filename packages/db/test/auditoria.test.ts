/** Log de auditoria (fundação, seção 8; critério de aceite 4). */
import { describe, expect, it } from 'vitest';
import { bancoDeTeste, como, comoDono, erroDe, linhas, montarCenario, novoToken, rpc } from './ajuda';

const db = bancoDeTeste();

describe('log de auditoria', () => {
  it('só inserção: nem o dono do banco altera ou apaga eventos', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    await rpc(db(), 'criar_filial', ['Leste']);
    await comoDono(db());
    const [e] = await linhas<{ id: number }>(db(), 'select id from public.eventos_auditoria where escritorio_id = $1 limit 1', [cen.a.escritorio]);
    expect((await erroDe(db(), "update public.eventos_auditoria set acao = 'outra' where id = $1", [e!.id])).message).toMatch(/não podem ser alterados/);
    expect((await erroDe(db(), 'delete from public.eventos_auditoria where id = $1', [e!.id])).message).toMatch(/não podem ser alterados/);
    expect((await erroDe(db(), 'truncate public.eventos_auditoria')).message).toMatch(/não podem ser alterados/);
  });

  it('cada ação gera exatamente um evento', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    const acoes: [string, unknown[]][] = [
      ['criar_filial', ['Leste']],
      ['alterar_papeis', [cen.bruno.vinculo, '{advogado_responsavel}']],
      ['alterar_filiais_do_vinculo', [cen.bruno.vinculo, `{${cen.a.filialNorte}}`, false]],
      ['desativar_vinculo', [cen.bruno.vinculo]],
      ['reativar_vinculo', [cen.bruno.vinculo]],
      ['atualizar_dados_escritorio', [{ site: 'exemplo.test' }]],
      ['atualizar_preferencias', ['America/Sao_Paulo']],
      ['criar_convite', ['nova@exemplo.test', '{advogado}', '{}', false, novoToken().hash]],
    ];
    for (const [funcao, args] of acoes) {
      await comoDono(db());
      const [antes] = await linhas<{ n: number }>(db(), 'select count(*)::int as n from public.eventos_auditoria where escritorio_id = $1', [cen.a.escritorio]);
      await como(db(), cen.ana.conta);
      expect(await rpc(db(), funcao, args), funcao).toMatchObject({ ok: true });
      await comoDono(db());
      const [depois] = await linhas<{ n: number }>(db(), 'select count(*)::int as n from public.eventos_auditoria where escritorio_id = $1', [cen.a.escritorio]);
      expect(depois!.n - antes!.n, funcao).toBe(1);
    }
  });

  it('o log não guarda token nem resumo de convite', async () => {
    const cen = await montarCenario(db());
    const { token, hash } = novoToken();
    await como(db(), cen.ana.conta);
    await rpc(db(), 'criar_convite', ['nova@exemplo.test', '{advogado}', '{}', false, hash]);
    await comoDono(db());
    const rows = await linhas<{ detalhe: unknown }>(db(), 'select detalhe from public.eventos_auditoria where escritorio_id = $1', [cen.a.escritorio]);
    const texto = JSON.stringify(rows);
    expect(texto).not.toContain(token);
    expect(texto).not.toContain(hash);
  });

  it('só quem tem auditoria.ver lê o log, e a restrição por filial não esconde eventos', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    await rpc(db(), 'criar_filial', ['Leste']);
    await como(db(), cen.davi.conta);
    expect((await linhas(db(), 'select id from public.eventos_auditoria')).length).toBeGreaterThan(0);
    await como(db(), cen.bruno.conta);
    expect(await linhas(db(), 'select id from public.eventos_auditoria')).toEqual([]);
    await como(db(), cen.carla.conta);
    expect(await linhas(db(), 'select id from public.eventos_auditoria')).toEqual([]);
  });
});
