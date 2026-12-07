import pg from 'pg';

/** Recusa rodar os testes do banco com o autenticador desligado no ambiente local. */
export default async function preparar() {
  const cliente = new pg.Client({ connectionString: process.env.VALTRIO_TEST_DB_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres' });
  await cliente.connect();
  try {
    const { rows } = await cliente.query<{ prosrc: string }>("select prosrc from pg_proc where proname = 'aal2'");
    if (rows.some((r) => r.prosrc.includes('desligado no ambiente local'))) {
      throw new Error('O autenticador está desligado no ambiente local. Rode `npm run local:com-autenticador` antes dos testes.');
    }
  } finally {
    await cliente.end();
  }
}
