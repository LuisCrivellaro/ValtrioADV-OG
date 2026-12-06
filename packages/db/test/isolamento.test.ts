/**
 * Isolamento entre escritórios e exigência de segundo fator
 * (fundação: R-ISO-1, R-ISO-2, R-ISO-3, R-CON-3, R-CON-4, R-PLAT-2; critérios de aceite 1 e 2).
 */
import { describe, expect, it } from 'vitest';
import { bancoDeTeste, como, comoAnonimo, comoDono, erroDe, linhas, montarCenario, rpc, vincular } from './ajuda';

const db = bancoDeTeste();

/** Tabelas com escritorio_id. Toda tabela nova de escritório deve entrar aqui. */
const TABELAS_DE_ESCRITORIO = [
  'escritorio_dados',
  'escritorio_preferencias',
  'filiais',
  'feriados_locais',
  'vinculos',
  'vinculo_papeis',
  'vinculo_filiais',
  'convites',
  'eventos_auditoria',
] as const;

async function contarDoEscritorio(tabela: string, escritorio: string): Promise<number> {
  // convites e contas têm colunas fechadas; contamos só pela coluna liberada.
  const [linha] = await linhas<{ n: number }>(db(), `select count(*)::int as n from public.${tabela} where escritorio_id = $1`, [escritorio]);
  return linha!.n;
}

describe('isolamento entre escritórios', () => {
  it('a lista de tabelas do teste cobre todas as tabelas com escritorio_id', async () => {
    const cols = await linhas<{ tabela: string }>(
      db(),
      `select table_name as tabela from information_schema.columns
       where table_schema = 'public' and column_name = 'escritorio_id'
         and table_name not in ('contas', 'eventos_plataforma')
       order by 1`,
    );
    expect(cols.map((c) => c.tabela).sort()).toEqual([...TABELAS_DE_ESCRITORIO].sort());
  });

  it('administradora de A não lê nenhuma linha de B, em nenhuma tabela', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    expect(await linhas(db(), 'select id from public.escritorios where id = $1', [cen.b.escritorio])).toEqual([]);
    for (const tabela of TABELAS_DE_ESCRITORIO) {
      expect(await contarDoEscritorio(tabela, cen.b.escritorio), tabela).toBe(0);
    }
    // E enxerga o próprio escritório.
    expect(await contarDoEscritorio('vinculos', cen.a.escritorio)).toBe(4);
  });

  it('as contas de B não aparecem para A', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    expect(await linhas(db(), 'select id from public.contas where id = $1', [cen.elisa.conta])).toEqual([]);
  });

  it('funções de alteração não alcançam vínculos de outro escritório', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    const r = await rpc(db(), 'desativar_vinculo', [cen.elisa.vinculo]);
    expect(r).toMatchObject({ ok: false, motivo: 'nao_encontrado' });
    await comoDono(db());
    const [v] = await linhas<{ estado: string }>(db(), 'select estado from public.vinculos where id = $1', [cen.elisa.vinculo]);
    expect(v!.estado).toBe('ativo');
  });
});

describe('segundo fator (R-ISO-3, R-CON-3)', () => {
  it('sem segundo fator confirmado, nem o próprio escritório é visível', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta, 'aal1');
    expect(await linhas(db(), 'select id from public.escritorios')).toEqual([]);
    for (const tabela of TABELAS_DE_ESCRITORIO) {
      expect(await contarDoEscritorio(tabela, cen.a.escritorio), tabela).toBe(0);
    }
    expect(await linhas(db(), 'select * from public.meus_escritorios()')).toEqual([]);
  });

  it('sem segundo fator, as funções de alteração recusam', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta, 'aal1');
    const erro = await erroDe(db(), 'select public.criar_filial($1)', ['Sul']);
    expect(erro.code).toBe('42501');
    expect(await rpc(db(), 'escolher_escritorio', [cen.a.escritorio])).toMatchObject({ ok: false, motivo: 'segundo_fator' });
  });

  it('anônimo não lê tabelas nem chama funções', async () => {
    await montarCenario(db());
    await comoAnonimo(db());
    expect((await erroDe(db(), 'select * from public.escritorios')).code).toBe('42501');
    expect((await erroDe(db(), 'select * from public.papeis')).code).toBe('42501');
    expect((await erroDe(db(), 'select public.meu_contexto()')).code).toBe('42501');
  });
});

describe('escritório ativo (R-ISO-1, R-ISO-2)', () => {
  it('quem tem dois vínculos vê só o escritório ativo e troca pela função', async () => {
    const cen = await montarCenario(db());
    await vincular(db(), cen.b.escritorio, cen.bruno.conta, ['advogado']);
    await como(db(), cen.bruno.conta);

    const lista = await linhas<{ escritorio_id: string; atual: boolean }>(db(), 'select * from public.meus_escritorios()');
    expect(lista).toHaveLength(2);
    expect(await linhas(db(), 'select id from public.escritorios')).toEqual([{ id: cen.a.escritorio }]);

    expect(await rpc(db(), 'escolher_escritorio', [cen.b.escritorio])).toMatchObject({ ok: true });
    expect(await linhas(db(), 'select id from public.escritorios')).toEqual([{ id: cen.b.escritorio }]);
    expect(await contarDoEscritorio('vinculos', cen.a.escritorio)).toBe(0);
  });

  it('não escolhe escritório sem vínculo', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    expect(await rpc(db(), 'escolher_escritorio', [cen.b.escritorio])).toMatchObject({ ok: false, motivo: 'sem_acesso' });
  });

  it('a conta não grava o escritório ativo direto na tabela', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    const erro = await erroDe(db(), 'update public.contas set escritorio_ativo_id = $1 where id = $2', [cen.b.escritorio, cen.ana.conta]);
    expect(erro.code).toBe('42501');
  });
});

describe('desativação e suspensão', () => {
  it('R-CON-4: vínculo desativado perde o acesso na hora', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    expect(await rpc(db(), 'desativar_vinculo', [cen.bruno.vinculo])).toMatchObject({ ok: true });
    await como(db(), cen.bruno.conta);
    expect(await linhas(db(), 'select id from public.escritorios')).toEqual([]);
    expect(await rpc(db(), 'escolher_escritorio', [cen.a.escritorio])).toMatchObject({ ok: false, motivo: 'sem_acesso' });
  });

  it('R-PLAT-2: escritório suspenso não abre para ninguém e não perde dados', async () => {
    const cen = await montarCenario(db());
    await db().query("update public.escritorios set estado = 'suspenso', suspenso_em = now() where id = $1", [cen.a.escritorio]);
    await como(db(), cen.ana.conta);
    expect(await linhas(db(), 'select id from public.escritorios')).toEqual([]);
    expect(await contarDoEscritorio('vinculos', cen.a.escritorio)).toBe(0);
    await comoDono(db());
    const [n] = await linhas<{ n: number }>(db(), 'select count(*)::int as n from public.vinculos where escritorio_id = $1', [cen.a.escritorio]);
    expect(n!.n).toBe(4);
  });
});

describe('escrita direta bloqueada (R-PAP-5)', () => {
  it('nenhuma tabela aceita insert, update ou delete do usuário', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    const tentativas: [string, unknown[]][] = [
      ['insert into public.filiais (escritorio_id, nome) values ($1, $2)', [cen.a.escritorio, 'Sul']],
      ["update public.vinculo_papeis set papel = 'administrador' where vinculo_id = $1", [cen.bruno.vinculo]],
      ['delete from public.vinculos where id = $1', [cen.bruno.vinculo]],
      ['update public.escritorio_dados set nome_exibicao = $2 where escritorio_id = $1', [cen.a.escritorio, 'X']],
      ['insert into public.eventos_auditoria (escritorio_id, acao, resultado) values ($1, $2, $3)', [cen.a.escritorio, 'falso', 'concluido']],
      ['insert into public.operadores_plataforma (conta_id) values ($1)', [cen.ana.conta]],
    ];
    for (const [sql, params] of tentativas) {
      expect((await erroDe(db(), sql, params)).code, sql).toBe('42501');
    }
  });

  it('colunas sensíveis não são legíveis: e-mail das contas e resumo do token dos convites', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    expect((await erroDe(db(), 'select email from public.contas')).code).toBe('42501');
    expect((await erroDe(db(), 'select token_hash from public.convites')).code).toBe('42501');
    expect((await erroDe(db(), 'select * from public.operadores_plataforma')).code).toBe('42501');
  });
});
