// Liga ou desliga a exigência do autenticador SÓ no ambiente local de desenvolvimento.
//
//   npm run local:sem-autenticador   → entra só com e-mail e senha
//   npm run local:com-autenticador   → volta ao normal (obrigatório antes de `npm test` e `npm run e2e`)
//
// Não é migração: muda a função privado.aal2() apenas no banco local (127.0.0.1:54322) e a
// variável VALTRIO_LOCAL_SEM_AUTENTICADOR em apps/web/.env.local. Homologação e produção
// continuam exigindo o segundo fator (CLAUDE.md, seção 11). `npm run db:reset` também desfaz.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const BANCO_LOCAL = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
const ENV_LOCAL = fileURLToPath(new URL('../../../apps/web/.env.local', import.meta.url));
const VARIAVEL = 'VALTRIO_LOCAL_SEM_AUTENTICADOR';

// Igual à migração 20261206120100_fundacao_acesso.sql.
const ORIGINAL = `create or replace function privado.aal2() returns boolean
language sql stable set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
$$;`;

// Qualquer sessão com login conta como segundo fator confirmado.
const DESLIGADO = `create or replace function privado.aal2() returns boolean
language sql stable set search_path = '' as $$
  select auth.uid() is not null -- autenticador desligado no ambiente local
$$;`;

const modo = process.argv[2];
if (!['desligar', 'ligar'].includes(modo)) {
  console.error('Use: autenticador-local.mjs desligar | ligar');
  process.exit(1);
}

const cliente = new pg.Client({ connectionString: BANCO_LOCAL });
try {
  await cliente.connect();
} catch {
  console.error('O Supabase local não está no ar. Rode `npm run db:start` (com o Docker aberto).');
  process.exit(1);
}
try {
  await cliente.query(modo === 'desligar' ? DESLIGADO : ORIGINAL);
} finally {
  await cliente.end();
}

if (!existsSync(ENV_LOCAL)) {
  console.error('apps/web/.env.local não existe. Copie de apps/web/.env.example.');
  process.exit(1);
}
const linhas = readFileSync(ENV_LOCAL, 'utf8')
  .split('\n')
  .filter((l) => !l.startsWith(`${VARIAVEL}=`) && l !== '# Só no ambiente local: entra sem o autenticador (npm run local:com-autenticador desfaz).');
while (linhas.length && linhas.at(-1) === '') linhas.pop();
if (modo === 'desligar') {
  linhas.push('', '# Só no ambiente local: entra sem o autenticador (npm run local:com-autenticador desfaz).', `${VARIAVEL}=1`);
}
writeFileSync(ENV_LOCAL, `${linhas.join('\n')}\n`);

console.log(
  modo === 'desligar'
    ? 'Autenticador DESLIGADO no ambiente local. Entre só com e-mail e senha em http://localhost:3000.\n' +
        'Antes de `npm test` ou `npm run e2e`, rode `npm run local:com-autenticador`.'
    : 'Autenticador LIGADO de novo no ambiente local.',
);
