/** Filiais e configurações do escritório (fundação: F6, F7, R-FIL-1, R-FIL-2). */
import { describe, expect, it } from 'vitest';
import { bancoDeTeste, como, comoDono, linhas, montarCenario, rpc } from './ajuda';

const db = bancoDeTeste();

describe('filiais', () => {
  it('administradora cria, renomeia e arquiva', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    const criada = await rpc(db(), 'criar_filial', ['  Sul  ']);
    expect(criada).toMatchObject({ ok: true });
    expect(await rpc(db(), 'renomear_filial', [criada.filial_id, 'Zona Sul'])).toMatchObject({ ok: true });
    expect(await rpc(db(), 'arquivar_filial', [criada.filial_id])).toMatchObject({ ok: true });
    const [f] = await linhas<{ nome: string; estado: string }>(db(), 'select nome, estado::text from public.filiais where id = $1', [criada.filial_id]);
    expect(f).toEqual({ nome: 'Zona Sul', estado: 'arquivada' });
  });

  it('não repete nome (sem diferenciar maiúsculas) e só o administrador gerencia', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    expect(await rpc(db(), 'criar_filial', ['centro'])).toMatchObject({ ok: false, motivo: 'nome_repetido' });
    expect(await rpc(db(), 'criar_filial', [''])).toMatchObject({ ok: false, motivo: 'nome_invalido' });
    await como(db(), cen.davi.conta);
    expect(await rpc(db(), 'criar_filial', ['Leste'])).toMatchObject({ ok: false, motivo: 'sem_permissao' });
  });

  it('F6: não arquiva a única filial de um membro restrito', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    // Carla é restrita só ao Centro.
    expect(await rpc(db(), 'arquivar_filial', [cen.a.filialCentro])).toMatchObject({ ok: false, motivo: 'membro_ficaria_sem_filial' });
    expect(await rpc(db(), 'arquivar_filial', [cen.a.filialNorte])).toMatchObject({ ok: true });
  });

  it('não mexe em filial de outro escritório', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    expect(await rpc(db(), 'renomear_filial', [cen.b.filial, 'Invasão'])).toMatchObject({ ok: false, motivo: 'nao_encontrada' });
    expect(await rpc(db(), 'arquivar_filial', [cen.b.filial])).toMatchObject({ ok: false, motivo: 'nao_encontrada' });
  });
});

describe('restrição por filial (R-FIL-1, R-FIL-2)', () => {
  async function feriadosVistos(conta: string): Promise<string[]> {
    await como(db(), conta);
    const rows = await linhas<{ nome: string }>(db(), 'select nome from public.feriados_locais order by nome');
    return rows.map((r) => r.nome);
  }

  it('membro restrito vê só dados das suas filiais e os do escritório inteiro', async () => {
    const cen = await montarCenario(db());
    expect(await feriadosVistos(cen.carla.conta)).toEqual(['Feriado da filial Centro', 'Feriado do escritório']);
  });

  it('sem restrição, vale a visão do papel (todas as filiais)', async () => {
    const cen = await montarCenario(db());
    expect(await feriadosVistos(cen.bruno.conta)).toEqual(['Feriado da filial Centro', 'Feriado da filial Norte', 'Feriado do escritório']);
  });

  it('a restrição vale também para quem tem papel amplo', async () => {
    const cen = await montarCenario(db());
    await comoDono(db());
    await db().query('update public.vinculos set restrito_a_filiais = true where id = $1', [cen.davi.vinculo]);
    await db().query('insert into public.vinculo_filiais (escritorio_id, vinculo_id, filial_id) values ($1, $2, $3)', [cen.a.escritorio, cen.davi.vinculo, cen.a.filialNorte]);
    expect(await feriadosVistos(cen.davi.conta)).toEqual(['Feriado da filial Norte', 'Feriado do escritório']);
  });
});

describe('dados do escritório e preferências (F7)', () => {
  it('advogado responsável edita os dados; campo vazio vira nulo; CNPJ só com dígitos', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.davi.conta);
    const r = await rpc(db(), 'atualizar_dados_escritorio', [{ razao_social: 'Exemplo Advogados Associados', cnpj: '00.000.000/0001-91', telefone: '  ' }]);
    expect(r).toMatchObject({ ok: true });
    const [d] = await linhas(db(), 'select razao_social, cnpj, telefone from public.escritorio_dados');
    expect(d).toEqual({ razao_social: 'Exemplo Advogados Associados', cnpj: '00000000000191', telefone: null });
  });

  it('recusa campo desconhecido, CNPJ incompleto e quem não tem permissão', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    expect(await rpc(db(), 'atualizar_dados_escritorio', [{ estado: 'suspenso' }])).toMatchObject({ ok: false, motivo: 'campo_invalido' });
    expect(await rpc(db(), 'atualizar_dados_escritorio', [{ cnpj: '123' }])).toMatchObject({ ok: false, motivo: 'cnpj_invalido' });
    await como(db(), cen.bruno.conta);
    expect(await rpc(db(), 'atualizar_dados_escritorio', [{ site: 'exemplo.test' }])).toMatchObject({ ok: false, motivo: 'sem_permissao' });
  });

  it('fuso horário válido e só para o administrador', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    expect(await rpc(db(), 'atualizar_preferencias', ['America/Manaus'])).toMatchObject({ ok: true });
    expect(await rpc(db(), 'atualizar_preferencias', ['Lua/Base'])).toMatchObject({ ok: false, motivo: 'fuso_invalido' });
    await como(db(), cen.davi.conta);
    expect(await rpc(db(), 'atualizar_preferencias', ['America/Sao_Paulo'])).toMatchObject({ ok: false, motivo: 'sem_permissao' });
  });

  it('feriado local do escritório ou de uma filial dele', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    const r = await rpc(db(), 'adicionar_feriado_local', ['2026-11-20', 'Feriado municipal fictício', true, cen.a.filialNorte]);
    expect(r).toMatchObject({ ok: true });
    expect(await rpc(db(), 'adicionar_feriado_local', ['2026-11-21', 'Outro', false, cen.b.filial])).toMatchObject({ ok: false, motivo: 'filial_invalida' });
    expect(await rpc(db(), 'remover_feriado_local', [r.feriado_id])).toMatchObject({ ok: true });
  });
});
