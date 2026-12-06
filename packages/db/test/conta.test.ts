/** Conta da pessoa: códigos de recuperação, convite pelo link e Minha conta (fundação: F2, F4, F8). */
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { normalizarCodigoRecuperacao } from '@valtrio/dominio';
import { bancoDeTeste, como, comoAnonimo, comoDono, emailDa, erroDe, linhas, montarCenario, novoToken, rpc } from './ajuda';

const db = bancoDeTeste();

const resumo = (codigo: string) => createHash('sha256').update(normalizarCodigoRecuperacao(codigo), 'utf8').digest('hex');
const codigos = Array.from({ length: 10 }, (_, i) => `CODG${i}-TESTE`);

describe('códigos de recuperação', () => {
  it('gera 10 códigos com segundo fator; um código válido apaga o autenticador e fica no log', async () => {
    const cen = await montarCenario(db());
    await comoDono(db());
    await db().query(
      `insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at, secret)
       values (gen_random_uuid(), $1, 'Autenticador', 'totp', 'verified', now(), now(), 'segredo-ficticio')`,
      [cen.bruno.conta],
    );
    await como(db(), cen.bruno.conta);
    expect(await rpc(db(), 'gerar_codigos_recuperacao', [codigos.map(resumo)])).toMatchObject({ ok: true });

    // Perdeu o autenticador: entra só com a senha (aal1) e usa um código, digitado de outro jeito.
    await como(db(), cen.bruno.conta, 'aal1');
    expect(await rpc(db(), 'usar_codigo_recuperacao', ['codg3 teste'])).toMatchObject({ ok: true, restantes: 9 });
    expect(await rpc(db(), 'usar_codigo_recuperacao', ['CODG3-TESTE'])).toMatchObject({ ok: false, motivo: 'codigo_invalido' });

    await comoDono(db());
    const [f] = await linhas<{ n: number }>(db(), 'select count(*)::int as n from auth.mfa_factors where user_id = $1', [cen.bruno.conta]);
    expect(f!.n).toBe(0);
    const [e] = await linhas(db(), 'select acao, conta_id from public.eventos_auditoria where escritorio_id = $1 order by id desc limit 1', [cen.a.escritorio]);
    expect(e).toEqual({ acao: 'conta.codigo_recuperacao.usar', conta_id: cen.bruno.conta });
  });

  it('sem segundo fator não gera códigos; a tabela não é legível', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.bruno.conta, 'aal1');
    expect(await rpc(db(), 'gerar_codigos_recuperacao', [codigos.map(resumo)])).toMatchObject({ ok: false, motivo: 'segundo_fator' });
    await como(db(), cen.bruno.conta);
    expect((await erroDe(db(), 'select * from public.codigos_recuperacao')).code).toBe('42501');
  });

  it('código de outra pessoa não serve', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.bruno.conta);
    await rpc(db(), 'gerar_codigos_recuperacao', [codigos.map(resumo)]);
    await como(db(), cen.ana.conta, 'aal1');
    expect(await rpc(db(), 'usar_codigo_recuperacao', [codigos[0]])).toMatchObject({ ok: false, motivo: 'codigo_invalido' });
  });
});

describe('convite visto pelo link', () => {
  it('anônimo vê escritório, e-mail, papéis e situação; token errado não revela nada', async () => {
    const cen = await montarCenario(db());
    const { token, hash } = novoToken();
    await como(db(), cen.ana.conta);
    await rpc(db(), 'criar_convite', ['nova@exemplo.test', '{advogado}', '{}', false, hash]);
    await comoAnonimo(db());
    expect(await rpc(db(), 'ver_convite', [token])).toMatchObject({
      ok: true,
      escritorio: 'Escritório Exemplo A',
      email: 'nova@exemplo.test',
      papeis: ['advogado'],
      situacao: 'pendente',
      conta_existe: false,
    });
    expect(await rpc(db(), 'ver_convite', ['outro'])).toEqual({ ok: false, motivo: 'invalido' });
  });

  it('indica quando a conta já existe', async () => {
    const cen = await montarCenario(db());
    await comoDono(db());
    const email = await emailDa(db(), cen.elisa.conta);
    const { token, hash } = novoToken();
    await como(db(), cen.ana.conta);
    await rpc(db(), 'criar_convite', [email, '{advogado}', '{}', false, hash]);
    await comoAnonimo(db());
    expect(await rpc(db(), 'ver_convite', [token])).toMatchObject({ conta_existe: true });
  });
});

describe('minha conta (F8)', () => {
  it('altera o próprio nome e as inscrições na OAB, só com segundo fator', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.bruno.conta);
    expect(await rpc(db(), 'atualizar_meu_nome', ['Bruno Exemplo'])).toMatchObject({ ok: true });
    const add = await rpc(db(), 'adicionar_inscricao_oab', ['sp', '123456', 'principal']);
    expect(add).toMatchObject({ ok: true });
    expect(await rpc(db(), 'adicionar_inscricao_oab', ['SP', '123456', 'principal'])).toMatchObject({ ok: false, motivo: 'repetida' });
    expect(await rpc(db(), 'adicionar_inscricao_oab', ['XX', '1', 'principal'])).toMatchObject({ ok: false, motivo: 'uf_invalida' });
    expect(await linhas(db(), 'select uf, numero from public.inscricoes_oab')).toEqual([{ uf: 'SP', numero: '123456' }]);
    expect(await rpc(db(), 'remover_inscricao_oab', [add.inscricao_id])).toMatchObject({ ok: true });

    await como(db(), cen.bruno.conta, 'aal1');
    expect(await rpc(db(), 'atualizar_meu_nome', ['Outro'])).toMatchObject({ ok: false, motivo: 'segundo_fator' });
  });

  it('ninguém remove a inscrição de outra pessoa', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.bruno.conta);
    const add = await rpc(db(), 'adicionar_inscricao_oab', ['RJ', '999', 'principal']);
    await como(db(), cen.ana.conta);
    expect(await rpc(db(), 'remover_inscricao_oab', [add.inscricao_id])).toMatchObject({ ok: false, motivo: 'nao_encontrada' });
  });
});
