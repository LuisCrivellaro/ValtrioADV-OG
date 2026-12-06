-- Fundação do Valtrio ADV — contexto de acesso, RLS e privilégios
-- (docs/modulos/fundacao.md, seção 7: R-ISO-1 a R-ISO-3, R-FIL-1, R-PLAT-1 a R-PLAT-3).

-- Funções de contexto -------------------------------------------------------
-- Todas leem o JWT da requisição. São security definer para consultar vínculos sem
-- recursão de RLS, e ficam no esquema privado, que a API não expõe.

-- Segundo fator confirmado na sessão (R-ISO-3, R-CON-3).
create function privado.aal2() returns boolean
language sql stable set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
$$;

-- Escritório ativo da conta, só se o vínculo e o escritório estiverem ativos (R-ISO-1, R-ISO-2, R-PLAT-2).
create function privado.escritorio_ativo() returns uuid
language sql stable security definer set search_path = '' as $$
  select c.escritorio_ativo_id
  from public.contas c
  join public.vinculos v
    on v.conta_id = c.id and v.escritorio_id = c.escritorio_ativo_id and v.estado = 'ativo'
  join public.escritorios e
    on e.id = c.escritorio_ativo_id and e.estado = 'ativo'
  where c.id = auth.uid() and privado.aal2()
$$;

create function privado.meu_vinculo() returns uuid
language sql stable security definer set search_path = '' as $$
  select v.id from public.vinculos v
  where v.conta_id = auth.uid() and v.escritorio_id = privado.escritorio_ativo()
$$;

create function privado.meus_papeis() returns public.papel[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(vp.papel order by vp.papel), '{}')
  from public.vinculo_papeis vp
  where vp.vinculo_id = privado.meu_vinculo()
$$;

create function privado.tem_permissao(p_permissao text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.vinculo_papeis vp
    join public.papel_permissoes pp on pp.papel = vp.papel
    where vp.vinculo_id = privado.meu_vinculo() and pp.permissao = p_permissao
  )
$$;

-- Filtro por filial: só restringe, nunca amplia (R-FIL-1, R-FIL-2).
create function privado.filial_visivel(p_filial uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_filial is null or exists (
    select 1 from public.vinculos v
    where v.id = privado.meu_vinculo()
      and (
        not v.restrito_a_filiais
        or exists (select 1 from public.vinculo_filiais vf where vf.vinculo_id = v.id and vf.filial_id = p_filial)
      )
  )
$$;

create function privado.eh_operador() returns boolean
language sql stable security definer set search_path = '' as $$
  select privado.aal2() and exists (
    select 1 from public.operadores_plataforma o where o.conta_id = auth.uid() and o.ativo
  )
$$;

-- RLS -----------------------------------------------------------------------

alter table public.papeis enable row level security;
alter table public.permissoes enable row level security;
alter table public.papel_permissoes enable row level security;
alter table public.escritorios enable row level security;
alter table public.escritorio_dados enable row level security;
alter table public.escritorio_preferencias enable row level security;
alter table public.filiais enable row level security;
alter table public.feriados_nacionais enable row level security;
alter table public.feriados_locais enable row level security;
alter table public.contas enable row level security;
alter table public.inscricoes_oab enable row level security;
alter table public.vinculos enable row level security;
alter table public.vinculo_papeis enable row level security;
alter table public.vinculo_filiais enable row level security;
alter table public.convites enable row level security;
alter table public.operadores_plataforma enable row level security;
alter table public.eventos_auditoria enable row level security;
alter table public.eventos_plataforma enable row level security;

create policy "referência legível" on public.papeis for select to authenticated using (true);
create policy "referência legível" on public.permissoes for select to authenticated using (true);
create policy "referência legível" on public.papel_permissoes for select to authenticated using (true);
create policy "referência legível" on public.feriados_nacionais for select to authenticated using (true);

create policy "escritório ativo" on public.escritorios for select to authenticated
  using (id = (select privado.escritorio_ativo()));

create policy "escritório ativo" on public.escritorio_dados for select to authenticated
  using (escritorio_id = (select privado.escritorio_ativo()));

create policy "escritório ativo" on public.escritorio_preferencias for select to authenticated
  using (escritorio_id = (select privado.escritorio_ativo()));

create policy "escritório ativo" on public.filiais for select to authenticated
  using (escritorio_id = (select privado.escritorio_ativo()));

create policy "escritório ativo e filial visível" on public.feriados_locais for select to authenticated
  using (escritorio_id = (select privado.escritorio_ativo()) and privado.filial_visivel(filial_id));

create policy "própria conta ou colega do escritório ativo" on public.contas for select to authenticated
  using (
    id = (select auth.uid())
    or exists (
      select 1 from public.vinculos v
      where v.conta_id = contas.id and v.escritorio_id = (select privado.escritorio_ativo())
    )
  );

create policy "próprias inscrições" on public.inscricoes_oab for select to authenticated
  using (conta_id = (select auth.uid()));

create policy "equipe do escritório ativo" on public.vinculos for select to authenticated
  using (escritorio_id = (select privado.escritorio_ativo()) and (select privado.tem_permissao('equipe.ver')));

create policy "equipe do escritório ativo" on public.vinculo_papeis for select to authenticated
  using (escritorio_id = (select privado.escritorio_ativo()) and (select privado.tem_permissao('equipe.ver')));

create policy "equipe do escritório ativo" on public.vinculo_filiais for select to authenticated
  using (escritorio_id = (select privado.escritorio_ativo()) and (select privado.tem_permissao('equipe.ver')));

create policy "quem convida vê os convites" on public.convites for select to authenticated
  using (escritorio_id = (select privado.escritorio_ativo()) and (select privado.tem_permissao('equipe.convidar')));

create policy "quem tem auditoria.ver" on public.eventos_auditoria for select to authenticated
  using (escritorio_id = (select privado.escritorio_ativo()) and (select privado.tem_permissao('auditoria.ver')));

create policy "operadores da plataforma" on public.eventos_plataforma for select to authenticated
  using ((select privado.eh_operador()));

-- operadores_plataforma: RLS ligado e nenhuma política. Ninguém lê pela API.
