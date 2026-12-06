-- Fundação do Valtrio ADV — estrutura (docs/modulos/fundacao.md, seção 3).
--
-- Princípios:
-- * Todo dado de escritório tem escritorio_id obrigatório e política RLS (decisão 0003).
-- * O navegador só LÊ tabelas, filtradas por RLS. Toda alteração passa por funções
--   (arquivo fundacao_funcoes) que conferem permissão, aplicam as regras e gravam o log.
-- * O log de auditoria só aceita inserção.

create schema if not exists privado;
revoke all on schema privado from public;

-- Tipos ---------------------------------------------------------------------

create type public.papel as enum ('administrador', 'advogado_responsavel', 'advogado', 'atendente', 'operacoes');
create type public.estado_escritorio as enum ('ativo', 'suspenso');
create type public.estado_filial as enum ('ativa', 'arquivada');
create type public.estado_vinculo as enum ('ativo', 'desativado');
create type public.resultado_evento as enum ('concluido', 'negado', 'falhou');

-- Papéis e permissões (cópia da matriz de packages/dominio; teste de contrato garante a igualdade)

create table public.papeis (
  papel public.papel primary key,
  nome text not null,
  juridico boolean not null
);

create table public.permissoes (
  permissao text primary key
);

create table public.papel_permissoes (
  papel public.papel not null references public.papeis,
  permissao text not null references public.permissoes,
  primary key (papel, permissao)
);

insert into public.papeis (papel, nome, juridico) values
  ('administrador', 'Administrador', false),
  ('advogado_responsavel', 'Advogado responsável', true),
  ('advogado', 'Advogado', true),
  ('atendente', 'Atendente', false),
  ('operacoes', 'Operações', false);

insert into public.permissoes (permissao) values
  ('escritorio.dados.editar'),
  ('escritorio.preferencias.editar'),
  ('filiais.gerenciar'),
  ('equipe.ver'),
  ('equipe.convidar'),
  ('equipe.papeis.alterar'),
  ('equipe.filiais.alterar'),
  ('equipe.desativar'),
  ('equipe.segundo_fator.redefinir'),
  ('auditoria.ver'),
  ('aprovacao.juridica');

insert into public.papel_permissoes (papel, permissao) values
  ('administrador', 'escritorio.dados.editar'),
  ('administrador', 'escritorio.preferencias.editar'),
  ('administrador', 'filiais.gerenciar'),
  ('administrador', 'equipe.ver'),
  ('administrador', 'equipe.convidar'),
  ('administrador', 'equipe.papeis.alterar'),
  ('administrador', 'equipe.filiais.alterar'),
  ('administrador', 'equipe.desativar'),
  ('administrador', 'equipe.segundo_fator.redefinir'),
  ('administrador', 'auditoria.ver'),
  ('advogado_responsavel', 'escritorio.dados.editar'),
  ('advogado_responsavel', 'equipe.ver'),
  ('advogado_responsavel', 'auditoria.ver'),
  ('advogado_responsavel', 'aprovacao.juridica'),
  ('advogado', 'equipe.ver'),
  ('advogado', 'aprovacao.juridica'),
  ('atendente', 'equipe.ver'),
  ('operacoes', 'equipe.ver');

-- Escritórios e filiais -----------------------------------------------------

create table public.escritorios (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(btrim(nome)) between 2 and 120),
  estado public.estado_escritorio not null default 'ativo',
  criado_em timestamptz not null default now(),
  suspenso_em timestamptz,
  motivo_suspensao text,
  check ((estado = 'suspenso') = (suspenso_em is not null))
);

create table public.escritorio_dados (
  escritorio_id uuid primary key references public.escritorios on delete cascade,
  nome_exibicao text,
  razao_social text,
  cnpj text check (cnpj ~ '^[0-9]{14}$'),
  telefone text,
  email text,
  endereco text,
  site text,
  atualizado_em timestamptz not null default now()
);

create table public.escritorio_preferencias (
  escritorio_id uuid primary key references public.escritorios on delete cascade,
  fuso text not null default 'America/Sao_Paulo',
  idioma text not null default 'pt-BR' check (idioma = 'pt-BR'),
  atualizado_em timestamptz not null default now()
);

create table public.filiais (
  id uuid primary key default gen_random_uuid(),
  escritorio_id uuid not null references public.escritorios on delete cascade,
  nome text not null check (char_length(btrim(nome)) between 1 and 80),
  estado public.estado_filial not null default 'ativa',
  criado_em timestamptz not null default now(),
  unique (escritorio_id, id)
);
create unique index filiais_nome_por_escritorio on public.filiais (escritorio_id, lower(btrim(nome)));

-- Feriados nacionais: tabela da plataforma, sem escritório. Ainda sem carga (fonte a definir).
create table public.feriados_nacionais (
  data date primary key,
  nome text not null
);

create table public.feriados_locais (
  id uuid primary key default gen_random_uuid(),
  escritorio_id uuid not null references public.escritorios on delete cascade,
  filial_id uuid,
  data date not null,
  nome text not null check (char_length(btrim(nome)) between 1 and 120),
  recorrente boolean not null default false,
  foreign key (escritorio_id, filial_id) references public.filiais (escritorio_id, id)
);
create index feriados_locais_escritorio on public.feriados_locais (escritorio_id, data);

-- Contas e vínculos ---------------------------------------------------------

create table public.contas (
  id uuid primary key references auth.users on delete restrict,
  nome text not null default '',
  email text not null,
  escritorio_ativo_id uuid references public.escritorios,
  criada_em timestamptz not null default now()
);
create unique index contas_email on public.contas (lower(email));

-- Toda conta do Auth ganha uma linha em contas.
create function privado.criar_conta_do_auth() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.contas (id, email, nome)
  values (new.id, lower(new.email), coalesce(new.raw_user_meta_data ->> 'nome', ''));
  return new;
end;
$$;

create trigger contas_ao_criar_usuario
  after insert on auth.users
  for each row execute function privado.criar_conta_do_auth();

create function privado.sincronizar_email_da_conta() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.contas set email = lower(new.email) where id = new.id;
  return new;
end;
$$;

create trigger contas_ao_mudar_email
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function privado.sincronizar_email_da_conta();

create table public.inscricoes_oab (
  id uuid primary key default gen_random_uuid(),
  conta_id uuid not null references public.contas on delete cascade,
  uf char(2) not null check (uf in ('AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO')),
  numero text not null check (numero ~ '^[0-9A-Za-z.\-]{1,12}$'),
  tipo text not null default 'principal' check (tipo in ('principal', 'suplementar')),
  unique (conta_id, uf, numero)
);

create table public.vinculos (
  id uuid primary key default gen_random_uuid(),
  escritorio_id uuid not null references public.escritorios on delete cascade,
  conta_id uuid not null references public.contas on delete restrict,
  estado public.estado_vinculo not null default 'ativo',
  restrito_a_filiais boolean not null default false,
  criado_em timestamptz not null default now(),
  desativado_em timestamptz,
  unique (escritorio_id, conta_id),
  unique (escritorio_id, id),
  check ((estado = 'desativado') = (desativado_em is not null))
);
create index vinculos_conta on public.vinculos (conta_id);

create table public.vinculo_papeis (
  escritorio_id uuid not null,
  vinculo_id uuid not null,
  papel public.papel not null references public.papeis,
  primary key (vinculo_id, papel),
  foreign key (escritorio_id, vinculo_id) references public.vinculos (escritorio_id, id) on delete cascade
);

create table public.vinculo_filiais (
  escritorio_id uuid not null,
  vinculo_id uuid not null,
  filial_id uuid not null,
  primary key (vinculo_id, filial_id),
  foreign key (escritorio_id, vinculo_id) references public.vinculos (escritorio_id, id) on delete cascade,
  foreign key (escritorio_id, filial_id) references public.filiais (escritorio_id, id)
);

-- Convites: guarda só o resumo SHA-256 do token (R-CON-2).
create table public.convites (
  id uuid primary key default gen_random_uuid(),
  escritorio_id uuid not null references public.escritorios on delete cascade,
  email text not null check (email = lower(btrim(email)) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  papeis public.papel[] not null check (cardinality(papeis) >= 1),
  filiais uuid[] not null default '{}',
  restrito_a_filiais boolean not null default false,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  criado_por uuid not null references public.contas,
  criado_em timestamptz not null default now(),
  expira_em timestamptz not null,
  aceito_em timestamptz,
  aceito_por uuid references public.contas,
  revogado_em timestamptz
);
create unique index convites_um_pendente_por_email
  on public.convites (escritorio_id, email)
  where aceito_em is null and revogado_em is null;

-- Plataforma ----------------------------------------------------------------

-- Lista fechada; alterada só por migração ou acesso administrativo ao banco (R-PLAT-1).
create table public.operadores_plataforma (
  conta_id uuid primary key references public.contas,
  ativo boolean not null default true
);

-- Logs de auditoria ---------------------------------------------------------

create table public.eventos_auditoria (
  id bigint generated always as identity primary key,
  escritorio_id uuid not null references public.escritorios on delete restrict,
  momento timestamptz not null default now(),
  conta_id uuid references public.contas,
  papeis public.papel[] not null default '{}',
  origem text not null default 'escritorio' check (origem in ('escritorio', 'plataforma', 'sistema')),
  acao text not null,
  alvo_tipo text,
  alvo_id uuid,
  resultado public.resultado_evento not null,
  detalhe jsonb not null default '{}'
);
create index eventos_auditoria_escritorio on public.eventos_auditoria (escritorio_id, momento desc);

create table public.eventos_plataforma (
  id bigint generated always as identity primary key,
  momento timestamptz not null default now(),
  conta_id uuid references public.contas,
  escritorio_id uuid references public.escritorios on delete restrict,
  acao text not null,
  alvo_tipo text,
  alvo_id uuid,
  resultado public.resultado_evento not null,
  detalhe jsonb not null default '{}'
);
create index eventos_plataforma_momento on public.eventos_plataforma (momento desc);

create function privado.impedir_alteracao_de_evento() returns trigger
language plpgsql as $$
begin
  raise exception 'Eventos de auditoria não podem ser alterados nem apagados.'
    using errcode = '42501';
end;
$$;

create trigger eventos_auditoria_somente_insercao
  before update or delete on public.eventos_auditoria
  for each row execute function privado.impedir_alteracao_de_evento();
create trigger eventos_auditoria_sem_truncate
  before truncate on public.eventos_auditoria
  for each statement execute function privado.impedir_alteracao_de_evento();
create trigger eventos_plataforma_somente_insercao
  before update or delete on public.eventos_plataforma
  for each row execute function privado.impedir_alteracao_de_evento();
create trigger eventos_plataforma_sem_truncate
  before truncate on public.eventos_plataforma
  for each statement execute function privado.impedir_alteracao_de_evento();
