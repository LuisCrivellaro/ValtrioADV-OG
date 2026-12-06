-- Fundação do Valtrio ADV — conta da pessoa (docs/modulos/fundacao.md, F2, F4 e F8).

-- Códigos de recuperação -----------------------------------------------------
-- O Supabase não tem códigos de recuperação. Aqui, um código válido (mais a senha, já
-- conferida no login) apaga o autenticador atual; a pessoa configura um novo em seguida.
-- O banco guarda só o resumo SHA-256 do código normalizado (letras maiúsculas e dígitos).

create table public.codigos_recuperacao (
  id uuid primary key default gen_random_uuid(),
  conta_id uuid not null references public.contas on delete cascade,
  hash text not null check (hash ~ '^[0-9a-f]{64}$'),
  criado_em timestamptz not null default now(),
  usado_em timestamptz,
  unique (conta_id, hash)
);
alter table public.codigos_recuperacao enable row level security;
-- Sem políticas e sem privilégios: só as funções abaixo mexem nesta tabela.

create function public.gerar_codigos_recuperacao(p_hashes text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not privado.aal2() then
    return privado.recusa('segundo_fator', 'Confirme o segundo fator para gerar códigos de recuperação.');
  end if;
  if cardinality(p_hashes) is distinct from 10
     or exists (select 1 from unnest(p_hashes) h where not privado.hash_valido(h))
     or (select count(distinct h) from unnest(p_hashes) h) <> 10 then
    raise exception 'São esperados 10 resumos distintos.' using errcode = '22023';
  end if;
  delete from public.codigos_recuperacao where conta_id = auth.uid();
  insert into public.codigos_recuperacao (conta_id, hash) select auth.uid(), unnest(p_hashes);
  return jsonb_build_object('ok', true);
end;
$$;

create function public.codigos_recuperacao_restantes() returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::integer from public.codigos_recuperacao
  where conta_id = auth.uid() and usado_em is null
$$;

-- Vale com a sessão só de senha (aal1): é justamente para quem perdeu o autenticador.
create function public.usar_codigo_recuperacao(p_codigo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_hash text := encode(sha256(convert_to(upper(regexp_replace(coalesce(p_codigo, ''), '[^0-9A-Za-z]', '', 'g')), 'UTF8')), 'hex');
begin
  if auth.uid() is null then
    return privado.recusa('sem_sessao', 'Entre com e-mail e senha antes de usar um código.');
  end if;
  update public.codigos_recuperacao set usado_em = now()
  where conta_id = auth.uid() and hash = v_hash and usado_em is null;
  if not found then
    return privado.recusa('codigo_invalido', 'Código inválido ou já usado.');
  end if;

  delete from auth.mfa_factors where user_id = auth.uid();

  -- Fica no log de cada escritório em que a pessoa tem vínculo ativo.
  insert into public.eventos_auditoria (escritorio_id, conta_id, papeis, acao, alvo_tipo, alvo_id, resultado)
  select v.escritorio_id, auth.uid(),
         coalesce(array(select vp.papel from public.vinculo_papeis vp where vp.vinculo_id = v.id order by 1), '{}'),
         'conta.codigo_recuperacao.usar', 'conta', auth.uid(), 'concluido'
  from public.vinculos v
  where v.conta_id = auth.uid() and v.estado = 'ativo';

  return jsonb_build_object('ok', true, 'restantes', public.codigos_recuperacao_restantes());
end;
$$;

-- Convite visto pelo link -----------------------------------------------------
-- Quem tem o link vê o necessário para decidir: escritório, e-mail convidado, papéis e situação.

create function public.ver_convite(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select jsonb_build_object(
      'ok', true,
      'escritorio', e.nome,
      'email', c.email,
      'papeis', to_jsonb(c.papeis),
      'situacao', case
        when c.revogado_em is not null then 'revogado'
        when c.aceito_em is not null then 'aceito'
        when now() >= c.expira_em then 'expirado'
        when e.estado <> 'ativo' then 'escritorio_suspenso'
        else 'pendente'
      end,
      'expira_em', c.expira_em,
      'conta_existe', exists (select 1 from public.contas ct where lower(ct.email) = c.email)
    )
    from public.convites c
    join public.escritorios e on e.id = c.escritorio_id
    where c.token_hash = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex')
  ), jsonb_build_object('ok', false, 'motivo', 'invalido'))
$$;

-- Minha conta (F8) -------------------------------------------------------------

create function public.atualizar_meu_nome(p_nome text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_nome text := btrim(coalesce(p_nome, ''));
begin
  if auth.uid() is null or not privado.aal2() then
    return privado.recusa('segundo_fator', 'Confirme o segundo fator para alterar a conta.');
  end if;
  if char_length(v_nome) not between 2 and 120 then
    return privado.recusa('nome_invalido', 'O nome precisa ter de 2 a 120 caracteres.');
  end if;
  update public.contas set nome = v_nome where id = auth.uid();
  return jsonb_build_object('ok', true);
end;
$$;

create function public.adicionar_inscricao_oab(p_uf text, p_numero text, p_tipo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uf text := upper(btrim(coalesce(p_uf, '')));
  v_numero text := btrim(coalesce(p_numero, ''));
  v_tipo text := coalesce(nullif(btrim(p_tipo), ''), 'principal');
  v_id uuid;
begin
  if auth.uid() is null or not privado.aal2() then
    return privado.recusa('segundo_fator', 'Confirme o segundo fator para alterar a conta.');
  end if;
  if v_uf not in ('AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO') then
    return privado.recusa('uf_invalida', 'Escolha uma UF válida.');
  end if;
  if v_numero !~ '^[0-9A-Za-z.\-]{1,12}$' then
    return privado.recusa('numero_invalido', 'Número de inscrição inválido.');
  end if;
  if v_tipo not in ('principal', 'suplementar') then
    return privado.recusa('tipo_invalido', 'Tipo de inscrição inválido.');
  end if;
  insert into public.inscricoes_oab (conta_id, uf, numero, tipo)
  values (auth.uid(), v_uf, v_numero, v_tipo)
  on conflict (conta_id, uf, numero) do nothing
  returning id into v_id;
  if v_id is null then
    return privado.recusa('repetida', 'Esta inscrição já está cadastrada.');
  end if;
  return jsonb_build_object('ok', true, 'inscricao_id', v_id);
end;
$$;

create function public.remover_inscricao_oab(p_inscricao uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not privado.aal2() then
    return privado.recusa('segundo_fator', 'Confirme o segundo fator para alterar a conta.');
  end if;
  delete from public.inscricoes_oab where id = p_inscricao and conta_id = auth.uid();
  if not found then
    return privado.recusa('nao_encontrada', 'Inscrição não encontrada.');
  end if;
  return jsonb_build_object('ok', true);
end;
$$;

-- Privilégios --------------------------------------------------------------------

revoke all on public.codigos_recuperacao from anon, authenticated;
revoke execute on function
  public.gerar_codigos_recuperacao(text[]),
  public.codigos_recuperacao_restantes(),
  public.usar_codigo_recuperacao(text),
  public.ver_convite(text),
  public.atualizar_meu_nome(text),
  public.adicionar_inscricao_oab(text, text, text),
  public.remover_inscricao_oab(uuid)
from public, anon, authenticated;

grant execute on function
  public.gerar_codigos_recuperacao(text[]),
  public.codigos_recuperacao_restantes(),
  public.usar_codigo_recuperacao(text),
  public.atualizar_meu_nome(text),
  public.adicionar_inscricao_oab(text, text, text),
  public.remover_inscricao_oab(uuid)
to authenticated;

-- O link do convite é aberto antes do login.
grant execute on function public.ver_convite(text) to anon, authenticated;
