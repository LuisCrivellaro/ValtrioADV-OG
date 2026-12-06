import pg from 'pg';

/**
 * Deixa o operador de desenvolvimento (seed local) sem autenticador, para o teste
 * configurar um do zero. Só fala com o banco local.
 */
const BANCO_LOCAL = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
export const OPERADOR_ID = '0a000000-0000-4000-8000-000000000001';

export default async function preparar() {
  const cliente = new pg.Client({ connectionString: BANCO_LOCAL });
  await cliente.connect();
  try {
    await cliente.query('delete from auth.mfa_factors where user_id = $1', [OPERADOR_ID]);
    await cliente.query('delete from auth.sessions where user_id = $1', [OPERADOR_ID]);
    await cliente.query('delete from public.codigos_recuperacao where conta_id = $1', [OPERADOR_ID]);
  } finally {
    await cliente.end();
  }
}
