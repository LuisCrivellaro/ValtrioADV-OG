/** Área da plataforma (fundação: F1, F9, R-PLAT-1 a R-PLAT-3). */
import { describe, expect, it } from 'vitest';
import { bancoDeTeste, como, comoDono, criarConta, emailDa, linhas, montarCenario, novoToken, rpc } from './ajuda';

const db = bancoDeTeste();

async function operador(): Promise<string> {
  await comoDono(db());
  const conta = await criarConta(db(), 'Operador Teste');
  await db().query('insert into public.operadores_plataforma (conta_id) values ($1)', [conta]);
  return conta;
}

describe('criar escritório (F1)', () => {
  it('operador cria o escritório, os dados padrão e o convite do primeiro administrador, com registro nos dois logs', async () => {
    const op = await operador();
    const { hash } = novoToken();
    await como(db(), op);
    const r = await rpc(db(), 'plataforma_criar_escritorio', ['Escritório Exemplo Novo', 'Primeira.Admin@Exemplo.Test', hash]);
    expect(r).toMatchObject({ ok: true });

    await comoDono(db());
    const [esc] = await linhas(db(), 'select nome, estado::text from public.escritorios where id = $1', [r.escritorio_id]);
    expect(esc).toEqual({ nome: 'Escritório Exemplo Novo', estado: 'ativo' });
    const [pref] = await linhas(db(), 'select fuso, idioma from public.escritorio_preferencias where escritorio_id = $1', [r.escritorio_id]);
    expect(pref).toEqual({ fuso: 'America/Sao_Paulo', idioma: 'pt-BR' });
    const [conv] = await linhas(db(), 'select email, papeis::text from public.convites where id = $1', [r.convite_id]);
    expect(conv).toEqual({ email: 'primeira.admin@exemplo.test', papeis: '{administrador}' });
    const [ep] = await linhas(db(), 'select acao, resultado::text from public.eventos_plataforma where escritorio_id = $1', [r.escritorio_id]);
    expect(ep).toEqual({ acao: 'escritorio.criar', resultado: 'concluido' });
    const [ea] = await linhas(db(), 'select acao, origem from public.eventos_auditoria where escritorio_id = $1', [r.escritorio_id]);
    expect(ea).toEqual({ acao: 'escritorio.criar', origem: 'plataforma' });
  });

  it('o primeiro administrador aceita o convite e passa a gerir o escritório', async () => {
    const op = await operador();
    await comoDono(db());
    const admin = await criarConta(db(), 'Primeira Admin');
    const email = await emailDa(db(), admin);
    const { token, hash } = novoToken();
    await como(db(), op);
    const r = await rpc(db(), 'plataforma_criar_escritorio', ['Escritório Exemplo Novo', email, hash]);
    await como(db(), admin);
    expect(await rpc(db(), 'aceitar_convite', [token])).toMatchObject({ ok: true, escritorio_id: r.escritorio_id });
    expect(await rpc(db(), 'criar_filial', ['Sede'])).toMatchObject({ ok: true });
  });

  it('R-PLAT-1: quem não é operador não cria, e operador sem segundo fator também não', async () => {
    const cen = await montarCenario(db());
    const { hash } = novoToken();
    await como(db(), cen.ana.conta);
    expect(await rpc(db(), 'plataforma_criar_escritorio', ['X Escritório', 'x@exemplo.test', hash])).toMatchObject({ ok: false, motivo: 'sem_permissao' });
    const op = await operador();
    await como(db(), op, 'aal1');
    expect(await rpc(db(), 'plataforma_criar_escritorio', ['X Escritório', 'x@exemplo.test', hash])).toMatchObject({ ok: false, motivo: 'sem_permissao' });
  });
});

describe('gestão dos escritórios (F9)', () => {
  it('lista escritórios com número de membros ativos, só para operadores', async () => {
    const cen = await montarCenario(db());
    const op = await operador();
    await como(db(), op);
    const lista = await linhas<{ escritorio_id: string; membros_ativos: number }>(db(), 'select * from public.plataforma_listar_escritorios()');
    expect(lista.find((e) => e.escritorio_id === cen.a.escritorio)?.membros_ativos).toBe(4);
    await como(db(), cen.ana.conta);
    expect(await linhas(db(), 'select * from public.plataforma_listar_escritorios()')).toEqual([]);
  });

  it('suspende com motivo e reativa; o escritório suspenso fecha para a equipe', async () => {
    const cen = await montarCenario(db());
    const op = await operador();
    await como(db(), op);
    expect(await rpc(db(), 'plataforma_suspender_escritorio', [cen.a.escritorio, ''])).toMatchObject({ ok: false, motivo: 'sem_motivo' });
    expect(await rpc(db(), 'plataforma_suspender_escritorio', [cen.a.escritorio, 'Pedido do escritório'])).toMatchObject({ ok: true });
    await como(db(), cen.ana.conta);
    expect(await linhas(db(), 'select id from public.escritorios')).toEqual([]);
    await como(db(), op);
    expect(await rpc(db(), 'plataforma_reativar_escritorio', [cen.a.escritorio])).toMatchObject({ ok: true });
    await como(db(), cen.ana.conta);
    expect(await linhas(db(), 'select id from public.escritorios')).toEqual([{ id: cen.a.escritorio }]);
  });

  it('reenvia o convite do primeiro administrador e invalida o anterior', async () => {
    const op = await operador();
    await comoDono(db());
    const admin = await criarConta(db(), 'Primeira Admin');
    const email = await emailDa(db(), admin);
    const primeiro = novoToken();
    const segundo = novoToken();
    await como(db(), op);
    const r = await rpc(db(), 'plataforma_criar_escritorio', ['Escritório Exemplo Novo', email, primeiro.hash]);
    // Devolve o e-mail: o operador não lê convites, e o app precisa dele para mandar o link.
    expect(await rpc(db(), 'plataforma_reenviar_convite_admin', [r.escritorio_id, segundo.hash])).toMatchObject({ ok: true, email });
    await como(db(), admin);
    expect(await rpc(db(), 'aceitar_convite', [primeiro.token])).toMatchObject({ ok: false, motivo: 'revogado' });
    expect(await rpc(db(), 'aceitar_convite', [segundo.token])).toMatchObject({ ok: true });
  });
});

describe('R-PLAT-3: operadores não leem dados de negócio', () => {
  it('operador não vê escritórios, equipe, dados nem log de escritório pelas tabelas', async () => {
    const cen = await montarCenario(db());
    const op = await operador();
    await como(db(), op);
    expect(await linhas(db(), 'select id from public.escritorios')).toEqual([]);
    expect(await linhas(db(), 'select escritorio_id from public.escritorio_dados')).toEqual([]);
    expect(await linhas(db(), 'select id from public.vinculos')).toEqual([]);
    expect(await linhas(db(), 'select id from public.eventos_auditoria')).toEqual([]);
    expect(await linhas(db(), 'select id from public.contas where id = $1', [cen.ana.conta])).toEqual([]);
  });

  it('o log da plataforma é só dos operadores', async () => {
    const cen = await montarCenario(db());
    const op = await operador();
    await como(db(), op);
    await rpc(db(), 'plataforma_suspender_escritorio', [cen.b.escritorio, 'Teste']);
    // Conta só o evento deste teste: o banco local pode ter eventos de outras execuções (e2e).
    const doTeste = `select id from public.eventos_plataforma where escritorio_id = '${cen.b.escritorio}' and acao = 'escritorio.suspender'`;
    expect(await linhas(db(), doTeste)).toHaveLength(1);
    await como(db(), cen.ana.conta);
    expect(await linhas(db(), 'select id from public.eventos_plataforma')).toEqual([]);
  });
});
