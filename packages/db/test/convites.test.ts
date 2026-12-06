/** Convites (fundação: F2, F5, R-CON-1, R-CON-2, R-CON-3). */
import { describe, expect, it } from 'vitest';
import { bancoDeTeste, como, comoDono, criarConta, emailDa, erroDe, linhas, montarCenario, novoToken, rpc } from './ajuda';

const db = bancoDeTeste();

async function convidar(admin: string, email: string, papeis = '{advogado}', filiais = '{}', restrito = false) {
  const { token, hash } = novoToken();
  await como(db(), admin);
  const r = await rpc(db(), 'criar_convite', [email, papeis, filiais, restrito, hash]);
  return { r, token, hash };
}

describe('criar convite', () => {
  it('administradora convida; o banco guarda só o resumo do token e o prazo de 7 dias', async () => {
    const cen = await montarCenario(db());
    const { r, token, hash } = await convidar(cen.ana.conta, ' Nova.Pessoa@Exemplo.Test ', '{atendente}', `{${cen.a.filialCentro}}`, true);
    expect(r).toMatchObject({ ok: true });
    await comoDono(db());
    const [c] = await linhas<{ email: string; token_hash: string; dias: number }>(
      db(),
      "select email, token_hash, round(extract(epoch from expira_em - criado_em) / 86400)::int as dias from public.convites where id = $1",
      [r.convite_id],
    );
    expect(c).toMatchObject({ email: 'nova.pessoa@exemplo.test', token_hash: hash, dias: 7 });
    const [vazou] = await linhas<{ n: number }>(db(), 'select count(*)::int as n from public.convites where token_hash = $1', [token]);
    expect(vazou!.n).toBe(0);
  });

  it('só quem tem equipe.convidar convida', async () => {
    const cen = await montarCenario(db());
    const { r } = await convidar(cen.davi.conta, 'x@exemplo.test');
    expect(r).toMatchObject({ ok: false, motivo: 'sem_permissao' });
  });

  it('recusa e-mail inválido, papel vazio, filial de outro escritório e membro já existente', async () => {
    const cen = await montarCenario(db());
    expect((await convidar(cen.ana.conta, 'sem-arroba')).r).toMatchObject({ motivo: 'email_invalido' });
    expect((await convidar(cen.ana.conta, 'a@exemplo.test', '{}')).r).toMatchObject({ motivo: 'sem_papel' });
    expect((await convidar(cen.ana.conta, 'a@exemplo.test', '{advogado}', `{${cen.b.filial}}`)).r).toMatchObject({ motivo: 'filial_invalida' });
    expect((await convidar(cen.ana.conta, 'a@exemplo.test', '{advogado}', '{}', true)).r).toMatchObject({ motivo: 'sem_filial' });
    await comoDono(db());
    const emailBruno = await emailDa(db(), cen.bruno.conta);
    expect((await convidar(cen.ana.conta, emailBruno)).r).toMatchObject({ motivo: 'ja_membro' });
  });

  it('resumo de token mal formado é erro', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    const erro = await erroDe(db(), 'select public.criar_convite($1, $2, $3, $4, $5)', ['a@exemplo.test', '{advogado}', '{}', false, 'texto-puro']);
    expect(erro.code).toBe('22023');
  });

  it('novo convite para o mesmo e-mail cancela o anterior', async () => {
    const cen = await montarCenario(db());
    const primeiro = await convidar(cen.ana.conta, 'repete@exemplo.test');
    const segundo = await convidar(cen.ana.conta, 'repete@exemplo.test');
    expect(segundo.r).toMatchObject({ ok: true });
    await comoDono(db());
    const [c] = await linhas<{ revogado: boolean }>(db(), 'select revogado_em is not null as revogado from public.convites where id = $1', [primeiro.r.convite_id]);
    expect(c!.revogado).toBe(true);
  });
});

describe('aceitar convite', () => {
  async function pessoaConvidada(papeis = '{advogado}', filiais = '{}', restrito = false) {
    const cen = await montarCenario(db());
    await comoDono(db());
    const conta = await criarConta(db(), 'Nina Teste');
    const email = await emailDa(db(), conta);
    const convite = await convidar(cen.ana.conta, email, papeis, filiais, restrito);
    return { cen, conta, ...convite };
  }

  it('com o token certo e segundo fator, cria o vínculo, marca o convite como usado e registra no log', async () => {
    const base = await montarCenario(db());
    await comoDono(db());
    const conta = await criarConta(db(), 'Nina Teste');
    const email = await emailDa(db(), conta);
    const { token, r: criado } = await convidar(base.ana.conta, email, '{atendente,operacoes}', `{${base.a.filialNorte}}`, true);

    await como(db(), conta);
    const r = await rpc(db(), 'aceitar_convite', [token]);
    expect(r).toMatchObject({ ok: true, escritorio_id: base.a.escritorio });

    // Já enxerga o escritório (escritório ativo definido na aceitação).
    expect(await linhas(db(), 'select id from public.escritorios')).toEqual([{ id: base.a.escritorio }]);

    await comoDono(db());
    const [v] = await linhas<{ restrito_a_filiais: boolean; papeis: string; filiais: string }>(
      db(),
      `select v.restrito_a_filiais,
              array(select vp.papel::text from public.vinculo_papeis vp where vp.vinculo_id = v.id order by 1)::text as papeis,
              array(select vf.filial_id from public.vinculo_filiais vf where vf.vinculo_id = v.id)::text as filiais
       from public.vinculos v where v.id = $1`,
      [r.vinculo_id],
    );
    expect(v).toEqual({ restrito_a_filiais: true, papeis: '{atendente,operacoes}', filiais: `{${base.a.filialNorte}}` });
    const [c] = await linhas<{ aceito_por: string }>(db(), 'select aceito_por from public.convites where id = $1', [criado.convite_id]);
    expect(c!.aceito_por).toBe(conta);
    const [e] = await linhas(db(), 'select acao, resultado, conta_id from public.eventos_auditoria where escritorio_id = $1 order by id desc limit 1', [base.a.escritorio]);
    expect(e).toEqual({ acao: 'convite.aceitar', resultado: 'concluido', conta_id: conta });
  });

  it('R-CON-1: uso único', async () => {
    const { conta, token } = await pessoaConvidada();
    await como(db(), conta);
    expect(await rpc(db(), 'aceitar_convite', [token])).toMatchObject({ ok: true });
    expect(await rpc(db(), 'aceitar_convite', [token])).toMatchObject({ ok: false, motivo: 'aceito' });
  });

  it('R-CON-1: só a conta com o mesmo e-mail aceita', async () => {
    const { cen, token } = await pessoaConvidada();
    await como(db(), cen.elisa.conta);
    expect(await rpc(db(), 'aceitar_convite', [token])).toMatchObject({ ok: false, motivo: 'email_diferente' });
  });

  it('R-CON-1: convite expirado ou revogado não vale', async () => {
    const { conta, token, r, cen } = await pessoaConvidada();
    await comoDono(db());
    await db().query("update public.convites set expira_em = now() - interval '1 second' where id = $1", [r.convite_id]);
    await como(db(), conta);
    expect(await rpc(db(), 'aceitar_convite', [token])).toMatchObject({ ok: false, motivo: 'expirado' });

    await comoDono(db());
    await db().query("update public.convites set expira_em = now() + interval '1 day' where id = $1", [r.convite_id]);
    await como(db(), cen.ana.conta);
    expect(await rpc(db(), 'revogar_convite', [r.convite_id])).toMatchObject({ ok: true });
    await como(db(), conta);
    expect(await rpc(db(), 'aceitar_convite', [token])).toMatchObject({ ok: false, motivo: 'revogado' });
  });

  it('R-CON-3: sem segundo fator, não aceita', async () => {
    const { conta, token } = await pessoaConvidada();
    await como(db(), conta, 'aal1');
    expect(await rpc(db(), 'aceitar_convite', [token])).toMatchObject({ ok: false, motivo: 'segundo_fator' });
  });

  it('token desconhecido não revela nada', async () => {
    const { conta } = await pessoaConvidada();
    await como(db(), conta);
    expect(await rpc(db(), 'aceitar_convite', ['token-que-nao-existe'])).toMatchObject({ ok: false, motivo: 'invalido' });
  });

  it('reenviar gera um novo link e invalida o anterior', async () => {
    const { cen, conta, token, r } = await pessoaConvidada();
    const novo = novoToken();
    await como(db(), cen.ana.conta);
    expect(await rpc(db(), 'reenviar_convite', [r.convite_id, novo.hash])).toMatchObject({ ok: true });
    await como(db(), conta);
    expect(await rpc(db(), 'aceitar_convite', [token])).toMatchObject({ ok: false, motivo: 'revogado' });
    expect(await rpc(db(), 'aceitar_convite', [novo.token])).toMatchObject({ ok: true });
  });

  it('a lista de convites só aparece para quem convida', async () => {
    const { cen } = await pessoaConvidada();
    await como(db(), cen.ana.conta);
    expect(await linhas(db(), 'select id from public.convites')).toHaveLength(1);
    await como(db(), cen.bruno.conta);
    expect(await linhas(db(), 'select id from public.convites')).toHaveLength(0);
  });
});
