/**
 * Apoio aos testes do banco. Cada teste roda numa transação desfeita no fim (rollback),
 * então nada fica gravado no Supabase local. Só dados fictícios.
 *
 * Para agir como um usuário, o teste troca o papel do Postgres para `authenticated` e
 * preenche as claims do JWT, como o PostgREST faz numa requisição real.
 */
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest';
import type { Papel } from '@valtrio/dominio';

export const DB_URL = process.env.VALTRIO_TEST_DB_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';

export type Resposta = { ok: boolean; motivo?: string; mensagem?: string; [k: string]: unknown };

export function bancoDeTeste(): () => pg.Client {
  let cliente: pg.Client | undefined;
  beforeAll(async () => {
    cliente = new pg.Client({ connectionString: DB_URL });
    await cliente.connect();
  });
  beforeEach(async () => {
    await cliente!.query('begin');
  });
  afterEach(async () => {
    await cliente!.query('rollback');
  });
  afterAll(async () => {
    await cliente?.end();
  });
  return () => {
    if (!cliente) throw new Error('Banco de teste não conectado.');
    return cliente;
  };
}

/** Volta a agir como o dono do banco (ignora RLS), para montar o cenário. */
export async function comoDono(c: pg.Client): Promise<void> {
  await c.query('reset role');
  await c.query("select set_config('request.jwt.claims', '', true)");
}

/** Age como a conta, com ou sem segundo fator confirmado na sessão. */
export async function como(c: pg.Client, contaId: string, aal: 'aal1' | 'aal2' = 'aal2'): Promise<void> {
  await comoDono(c);
  const claims = JSON.stringify({ sub: contaId, role: 'authenticated', aal });
  await c.query("select set_config('request.jwt.claims', $1, true)", [claims]);
  await c.query('set local role authenticated');
}

export async function comoAnonimo(c: pg.Client): Promise<void> {
  await comoDono(c);
  await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ role: 'anon' })]);
  await c.query('set local role anon');
}

/** Executa e devolve o erro do Postgres, sem abortar a transação do teste. */
export async function erroDe(c: pg.Client, sql: string, params: unknown[] = []): Promise<Error & { code?: string }> {
  await c.query('savepoint tentativa');
  try {
    await c.query(sql, params);
  } catch (e) {
    await c.query('rollback to savepoint tentativa');
    return e as Error & { code?: string };
  }
  await c.query('release savepoint tentativa');
  throw new Error(`Era esperado um erro em: ${sql}`);
}

export async function rpc(c: pg.Client, funcao: string, args: unknown[] = []): Promise<Resposta> {
  const marcadores = args.map((_, i) => `$${i + 1}`).join(', ');
  const { rows } = await c.query(`select public.${funcao}(${marcadores}) as r`, args);
  return rows[0].r as Resposta;
}

export async function linhas<T = Record<string, unknown>>(c: pg.Client, sql: string, params: unknown[] = []): Promise<T[]> {
  const { rows } = await c.query(sql, params);
  return rows as T[];
}

export function novoToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString('base64url');
  return { token, hash: createHash('sha256').update(token, 'utf8').digest('hex') };
}

// Montagem do cenário (sempre como dono do banco) ----------------------------

export async function criarConta(c: pg.Client, nome: string): Promise<string> {
  const id = randomUUID();
  const email = `${nome.toLowerCase().replace(/[^a-z]/g, '')}.${id.slice(0, 8)}@exemplo.test`;
  await c.query(
    `insert into auth.users (id, email, aud, role, raw_user_meta_data)
     values ($1, $2, 'authenticated', 'authenticated', jsonb_build_object('nome', $3::text))`,
    [id, email, nome],
  );
  return id;
}

export async function emailDa(c: pg.Client, conta: string): Promise<string> {
  const { rows } = await c.query('select email from public.contas where id = $1', [conta]);
  return rows[0].email as string;
}

export async function criarEscritorio(c: pg.Client, nome: string): Promise<string> {
  const { rows } = await c.query('insert into public.escritorios (nome) values ($1) returning id', [nome]);
  const id = rows[0].id as string;
  await c.query('insert into public.escritorio_dados (escritorio_id, nome_exibicao) values ($1, $2)', [id, nome]);
  await c.query('insert into public.escritorio_preferencias (escritorio_id) values ($1)', [id]);
  return id;
}

export async function criarFilial(c: pg.Client, escritorio: string, nome: string): Promise<string> {
  const { rows } = await c.query('insert into public.filiais (escritorio_id, nome) values ($1, $2) returning id', [escritorio, nome]);
  return rows[0].id as string;
}

export async function vincular(
  c: pg.Client,
  escritorio: string,
  conta: string,
  papeis: Papel[],
  opcoes: { restrito?: boolean; filiais?: string[] } = {},
): Promise<string> {
  const { rows } = await c.query(
    'insert into public.vinculos (escritorio_id, conta_id, restrito_a_filiais) values ($1, $2, $3) returning id',
    [escritorio, conta, opcoes.restrito ?? false],
  );
  const vinculo = rows[0].id as string;
  for (const papel of papeis) {
    await c.query('insert into public.vinculo_papeis (escritorio_id, vinculo_id, papel) values ($1, $2, $3)', [escritorio, vinculo, papel]);
  }
  for (const filial of opcoes.filiais ?? []) {
    await c.query('insert into public.vinculo_filiais (escritorio_id, vinculo_id, filial_id) values ($1, $2, $3)', [escritorio, vinculo, filial]);
  }
  await c.query('update public.contas set escritorio_ativo_id = coalesce(escritorio_ativo_id, $1) where id = $2', [escritorio, conta]);
  return vinculo;
}

export interface Membro {
  conta: string;
  vinculo: string;
}

export interface Cenario {
  a: { escritorio: string; filialCentro: string; filialNorte: string };
  b: { escritorio: string; filial: string };
  /** Administradora de A. */
  ana: Membro;
  /** Advogado de A. */
  bruno: Membro;
  /** Atendente de A, restrita à filial Centro. */
  carla: Membro;
  /** Advogado responsável de A. */
  davi: Membro;
  /** Administradora de B. */
  elisa: Membro;
}

/** Dois escritórios fictícios com equipes, filiais e feriados locais. */
export async function montarCenario(c: pg.Client): Promise<Cenario> {
  await comoDono(c);
  const escA = await criarEscritorio(c, 'Escritório Exemplo A');
  const escB = await criarEscritorio(c, 'Escritório Exemplo B');
  const centro = await criarFilial(c, escA, 'Centro');
  const norte = await criarFilial(c, escA, 'Norte');
  const filialB = await criarFilial(c, escB, 'Sede');

  const ana = await criarConta(c, 'Ana Teste');
  const bruno = await criarConta(c, 'Bruno Teste');
  const carla = await criarConta(c, 'Carla Teste');
  const davi = await criarConta(c, 'Davi Teste');
  const elisa = await criarConta(c, 'Elisa Teste');

  const cenario: Cenario = {
    a: { escritorio: escA, filialCentro: centro, filialNorte: norte },
    b: { escritorio: escB, filial: filialB },
    ana: { conta: ana, vinculo: await vincular(c, escA, ana, ['administrador']) },
    bruno: { conta: bruno, vinculo: await vincular(c, escA, bruno, ['advogado']) },
    carla: { conta: carla, vinculo: await vincular(c, escA, carla, ['atendente'], { restrito: true, filiais: [centro] }) },
    davi: { conta: davi, vinculo: await vincular(c, escA, davi, ['advogado_responsavel']) },
    elisa: { conta: elisa, vinculo: await vincular(c, escB, elisa, ['administrador']) },
  };

  await c.query(
    `insert into public.feriados_locais (escritorio_id, filial_id, data, nome) values
       ($1, null, '2026-01-25', 'Feriado do escritório'),
       ($1, $2, '2026-03-19', 'Feriado da filial Centro'),
       ($1, $3, '2026-05-10', 'Feriado da filial Norte'),
       ($4, $5, '2026-07-09', 'Feriado do escritório B')`,
    [escA, centro, norte, escB, filialB],
  );
  return cenario;
}
