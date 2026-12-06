/** Equipe e papéis no banco (fundação: R-PAP-1 a R-PAP-5, F4, F5). */
import { describe, expect, it } from 'vitest';
import { bancoDeTeste, como, comoDono, criarConta, linhas, montarCenario, rpc, vincular } from './ajuda';

const db = bancoDeTeste();

async function papeisDe(vinculo: string): Promise<string[]> {
  await comoDono(db());
  const rows = await linhas<{ papel: string }>(db(), 'select papel::text from public.vinculo_papeis where vinculo_id = $1 order by 1', [vinculo]);
  return rows.map((r) => r.papel);
}

async function estadoDe(vinculo: string): Promise<string> {
  await comoDono(db());
  const [v] = await linhas<{ estado: string }>(db(), 'select estado::text from public.vinculos where id = $1', [vinculo]);
  return v!.estado;
}

async function ultimoEvento(escritorio: string): Promise<Record<string, unknown>> {
  await comoDono(db());
  const [e] = await linhas(db(), 'select * from public.eventos_auditoria where escritorio_id = $1 order by id desc limit 1', [escritorio]);
  return e!;
}

describe('alterar papéis', () => {
  it('administradora altera os papéis de outra pessoa e o log registra antes e depois', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    const r = await rpc(db(), 'alterar_papeis', [cen.bruno.vinculo, '{advogado_responsavel,administrador,administrador}']);
    expect(r).toMatchObject({ ok: true });
    expect(await papeisDe(cen.bruno.vinculo)).toEqual(['administrador', 'advogado_responsavel']);
    expect(await ultimoEvento(cen.a.escritorio)).toMatchObject({
      conta_id: cen.ana.conta,
      papeis: '{administrador}',
      acao: 'equipe.papeis.alterar',
      alvo_id: cen.bruno.vinculo,
      resultado: 'concluido',
      detalhe: { antes: ['advogado'], depois: ['administrador', 'advogado_responsavel'] },
    });
  });

  it('R-PAP-1: ninguém altera os próprios papéis, e a tentativa fica no log como negada', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    expect(await rpc(db(), 'alterar_papeis', [cen.ana.vinculo, '{administrador,advogado}'])).toMatchObject({ ok: false, motivo: 'proprio_vinculo' });
    expect(await papeisDe(cen.ana.vinculo)).toEqual(['administrador']);
    expect(await ultimoEvento(cen.a.escritorio)).toMatchObject({ resultado: 'negado', detalhe: { motivo: 'proprio_vinculo' } });
  });

  it('quem não é administrador não altera papéis, nem o advogado responsável', async () => {
    const cen = await montarCenario(db());
    for (const membro of [cen.davi, cen.bruno, cen.carla]) {
      await como(db(), membro.conta);
      expect(await rpc(db(), 'alterar_papeis', [cen.ana.vinculo, '{advogado}'])).toMatchObject({ ok: false, motivo: 'sem_permissao' });
    }
    expect(await papeisDe(cen.ana.vinculo)).toEqual(['administrador']);
  });

  it('R-PAP-3: vínculo ativo precisa de pelo menos um papel', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    expect(await rpc(db(), 'alterar_papeis', [cen.bruno.vinculo, '{}'])).toMatchObject({ ok: false, motivo: 'sem_papel' });
    expect(await papeisDe(cen.bruno.vinculo)).toEqual(['advogado']);
  });

  it('não altera papéis de vínculo desativado', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    await rpc(db(), 'desativar_vinculo', [cen.bruno.vinculo]);
    expect(await rpc(db(), 'alterar_papeis', [cen.bruno.vinculo, '{advogado_responsavel}'])).toMatchObject({ ok: false, motivo: 'vinculo_desativado' });
  });

  it('com dois administradores, um pode rebaixar o outro', async () => {
    const cen = await montarCenario(db());
    await comoDono(db());
    const conta = await criarConta(db(), 'Fabio Teste');
    await vincular(db(), cen.a.escritorio, conta, ['administrador']);
    await como(db(), conta);
    expect(await rpc(db(), 'alterar_papeis', [cen.ana.vinculo, '{advogado}'])).toMatchObject({ ok: true });
  });
});

describe('R-PAP-2: sempre há um administrador ativo', () => {
  // No uso normal, quem altera a equipe é administrador e não age sobre si, então sempre
  // sobra ao menos ele. A trava do banco é defesa extra: aqui outro papel recebe a
  // permissão, só dentro da transação do teste, para exercitá-la.
  it('a trava recusa rebaixar ou desativar o último administrador', async () => {
    const cen = await montarCenario(db());
    await comoDono(db());
    await db().query(
      `insert into public.papel_permissoes (papel, permissao) values
         ('advogado_responsavel', 'equipe.papeis.alterar'), ('advogado_responsavel', 'equipe.desativar')`,
    );
    await como(db(), cen.davi.conta);
    expect(await rpc(db(), 'alterar_papeis', [cen.ana.vinculo, '{advogado}'])).toMatchObject({ ok: false, motivo: 'ultimo_administrador' });
    expect(await rpc(db(), 'desativar_vinculo', [cen.ana.vinculo])).toMatchObject({ ok: false, motivo: 'ultimo_administrador' });
    expect(await papeisDe(cen.ana.vinculo)).toEqual(['administrador']);
    expect(await estadoDe(cen.ana.vinculo)).toBe('ativo');
  });

  it('administrador desativado não conta como administrador ativo', async () => {
    const cen = await montarCenario(db());
    await comoDono(db());
    const conta = await criarConta(db(), 'Gabi Teste');
    const vinculoGabi = await vincular(db(), cen.a.escritorio, conta, ['administrador']);
    await db().query("update public.vinculos set estado = 'desativado', desativado_em = now() where id = $1", [vinculoGabi]);
    await db().query("insert into public.papel_permissoes (papel, permissao) values ('advogado_responsavel', 'equipe.papeis.alterar')");
    await como(db(), cen.davi.conta);
    expect(await rpc(db(), 'alterar_papeis', [cen.ana.vinculo, '{advogado}'])).toMatchObject({ ok: false, motivo: 'ultimo_administrador' });
  });
});

describe('desativar e reativar', () => {
  it('administradora desativa e reativa outra pessoa, com registro no log', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    expect(await rpc(db(), 'desativar_vinculo', [cen.bruno.vinculo])).toMatchObject({ ok: true });
    expect(await estadoDe(cen.bruno.vinculo)).toBe('desativado');
    expect(await ultimoEvento(cen.a.escritorio)).toMatchObject({ acao: 'equipe.desativar', resultado: 'concluido' });

    await como(db(), cen.ana.conta);
    expect(await rpc(db(), 'desativar_vinculo', [cen.bruno.vinculo])).toMatchObject({ ok: false, motivo: 'ja_desativado' });
    expect(await rpc(db(), 'reativar_vinculo', [cen.bruno.vinculo])).toMatchObject({ ok: true });
    expect(await rpc(db(), 'reativar_vinculo', [cen.bruno.vinculo])).toMatchObject({ ok: false, motivo: 'ja_ativo' });
    expect(await estadoDe(cen.bruno.vinculo)).toBe('ativo');
  });

  it('ninguém desativa o próprio vínculo', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    expect(await rpc(db(), 'desativar_vinculo', [cen.ana.vinculo])).toMatchObject({ ok: false, motivo: 'proprio_vinculo' });
  });

  it('quem não é administrador não desativa ninguém', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.davi.conta);
    expect(await rpc(db(), 'desativar_vinculo', [cen.bruno.vinculo])).toMatchObject({ ok: false, motivo: 'sem_permissao' });
  });
});

describe('lista da equipe', () => {
  it('todos veem a equipe; o e-mail aparece só para quem convida', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    const paraAna = await linhas<{ email: string | null; papeis: string }>(db(), 'select * from public.listar_equipe()');
    expect(paraAna).toHaveLength(4);
    expect(paraAna.every((m) => typeof m.email === 'string' && m.email.endsWith('@exemplo.test'))).toBe(true);

    await como(db(), cen.bruno.conta);
    const paraBruno = await linhas<{ email: string | null }>(db(), 'select * from public.listar_equipe()');
    expect(paraBruno).toHaveLength(4);
    expect(paraBruno.every((m) => m.email === null)).toBe(true);
  });
});

describe('filiais do vínculo', () => {
  it('administradora define filiais e restrição', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    const r = await rpc(db(), 'alterar_filiais_do_vinculo', [cen.bruno.vinculo, `{${cen.a.filialNorte}}`, true]);
    expect(r).toMatchObject({ ok: true });
    await comoDono(db());
    const [v] = await linhas<{ restrito_a_filiais: boolean }>(db(), 'select restrito_a_filiais from public.vinculos where id = $1', [cen.bruno.vinculo]);
    expect(v!.restrito_a_filiais).toBe(true);
  });

  it('recusa filial de outro escritório e restrição sem filial', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    expect(await rpc(db(), 'alterar_filiais_do_vinculo', [cen.bruno.vinculo, `{${cen.b.filial}}`, false])).toMatchObject({ ok: false, motivo: 'filial_invalida' });
    expect(await rpc(db(), 'alterar_filiais_do_vinculo', [cen.bruno.vinculo, '{}', true])).toMatchObject({ ok: false, motivo: 'sem_filial' });
  });

  it('ninguém altera as próprias filiais', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    expect(await rpc(db(), 'alterar_filiais_do_vinculo', [cen.ana.vinculo, `{${cen.a.filialCentro}}`, true])).toMatchObject({ ok: false, motivo: 'proprio_vinculo' });
  });
});

describe('redefinir segundo fator (F4)', () => {
  it('administradora apaga o autenticador de outra pessoa e encerra as sessões dela', async () => {
    const cen = await montarCenario(db());
    await comoDono(db());
    await db().query(
      `insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at, secret)
       values (gen_random_uuid(), $1, 'Autenticador de teste', 'totp', 'verified', now(), now(), 'segredo-ficticio')`,
      [cen.bruno.conta],
    );
    await db().query('insert into auth.sessions (id, user_id, created_at, updated_at) values (gen_random_uuid(), $1, now(), now())', [cen.bruno.conta]);

    await como(db(), cen.ana.conta);
    expect(await rpc(db(), 'redefinir_segundo_fator', [cen.bruno.vinculo])).toMatchObject({ ok: true });

    await comoDono(db());
    const [f] = await linhas<{ n: number }>(db(), 'select count(*)::int as n from auth.mfa_factors where user_id = $1', [cen.bruno.conta]);
    const [s] = await linhas<{ n: number }>(db(), 'select count(*)::int as n from auth.sessions where user_id = $1', [cen.bruno.conta]);
    expect(f!.n).toBe(0);
    expect(s!.n).toBe(0);
    expect(await ultimoEvento(cen.a.escritorio)).toMatchObject({ acao: 'equipe.segundo_fator.redefinir', resultado: 'concluido' });
  });

  it('ninguém redefine o próprio, e só o administrador redefine', async () => {
    const cen = await montarCenario(db());
    await como(db(), cen.ana.conta);
    expect(await rpc(db(), 'redefinir_segundo_fator', [cen.ana.vinculo])).toMatchObject({ ok: false, motivo: 'proprio_vinculo' });
    await como(db(), cen.davi.conta);
    expect(await rpc(db(), 'redefinir_segundo_fator', [cen.bruno.vinculo])).toMatchObject({ ok: false, motivo: 'sem_permissao' });
  });
});
