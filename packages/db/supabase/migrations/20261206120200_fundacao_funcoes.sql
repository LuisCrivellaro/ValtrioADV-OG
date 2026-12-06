-- Fundação do Valtrio ADV — funções de alteração (docs/modulos/fundacao.md, seções 6 e 7).
--
-- Cada função confere a permissão no banco (R-PAP-5), aplica as regras e grava o evento
-- de auditoria na mesma transação. Recusas de negócio não lançam erro: devolvem
-- {ok: false, motivo, mensagem} e ficam registradas como "negado". Os motivos são os
-- mesmos de packages/dominio.

-- Utilitários ---------------------------------------------------------------

create function privado.recusa(p_motivo text, p_mensagem text) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object('ok', false, 'motivo', p_motivo, 'mensagem', p_mensagem)
$$;

create function privado.registrar(
  p_escritorio uuid,
  p_acao text,
  p_alvo_tipo text,
  p_alvo_id uuid,
  p_resultado public.resultado_evento,
  p_detalhe jsonb default '{}',
  p_origem text default 'escritorio'
) returns void
language sql security definer set search_path = '' as $$
  insert into public.eventos_auditoria (escritorio_id, conta_id, papeis, origem, acao, alvo_tipo, alvo_id, resultado, detalhe)
  values (
    p_escritorio,
    auth.uid(),
    coalesce((
      select array_agg(vp.papel order by vp.papel)
      from public.vinculo_papeis vp
      join public.vinculos v on v.id = vp.vinculo_id
      where v.escritorio_id = p_escritorio and v.conta_id = auth.uid()
    ), '{}'),
    p_origem, p_acao, p_alvo_tipo, p_alvo_id, p_resultado, coalesce(p_detalhe, '{}')
  )
$$;

create function privado.registrar_plataforma(
  p_acao text,
  p_escritorio uuid,
  p_resultado public.resultado_evento,
  p_detalhe jsonb default '{}'
) returns void
language sql security definer set search_path = '' as $$
  insert into public.eventos_plataforma (conta_id, escritorio_id, acao, alvo_tipo, alvo_id, resultado, detalhe)
  values (auth.uid(), p_escritorio, p_acao, 'escritorio', p_escritorio, p_resultado, coalesce(p_detalhe, '{}'))
$$;

-- Registra a recusa e devolve o resultado para a interface.
create function privado.negar(
  p_escritorio uuid, p_acao text, p_alvo_tipo text, p_alvo_id uuid, p_motivo text, p_mensagem text
) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.registrar(p_escritorio, p_acao, p_alvo_tipo, p_alvo_id, 'negado', jsonb_build_object('motivo', p_motivo));
  return privado.recusa(p_motivo, p_mensagem);
end;
$$;

create function privado.exigir_escritorio() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare
  v_escritorio uuid := privado.escritorio_ativo();
begin
  if v_escritorio is null then
    raise exception 'Sem escritório ativo. Entre com o segundo fator e escolha um escritório.'
      using errcode = '42501';
  end if;
  return v_escritorio;
end;
$$;

create function privado.administradores_ativos(p_escritorio uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::integer
  from public.vinculos v
  join public.vinculo_papeis vp on vp.vinculo_id = v.id and vp.papel = 'administrador'
  where v.escritorio_id = p_escritorio and v.estado = 'ativo'
$$;

create function privado.hash_valido(p_hash text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(p_hash ~ '^[0-9a-f]{64}$', false)
$$;

create function privado.email_valido(p_email text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(p_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$', false)
$$;

-- Confere se todas as filiais são ativas e do escritório.
create function privado.filiais_validas(p_escritorio uuid, p_filiais uuid[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select (
    select count(distinct f.id) from public.filiais f
    where f.escritorio_id = p_escritorio and f.estado = 'ativa' and f.id = any (p_filiais)
  ) = cardinality(array(select distinct unnest(p_filiais)))
$$;

-- Contexto da sessão --------------------------------------------------------

-- Escritórios em que a conta tem vínculo ativo (F3). Exige segundo fator (R-CON-3).
create function public.meus_escritorios()
returns table (escritorio_id uuid, nome text, estado public.estado_escritorio, atual boolean)
language sql stable security definer set search_path = '' as $$
  select e.id, e.nome, e.estado, e.id = c.escritorio_ativo_id
  from public.vinculos v
  join public.escritorios e on e.id = v.escritorio_id
  join public.contas c on c.id = v.conta_id
  where v.conta_id = auth.uid() and v.estado = 'ativo' and privado.aal2()
  order by e.nome
$$;

create function public.escolher_escritorio(p_escritorio uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not privado.aal2() then
    return privado.recusa('segundo_fator', 'Confirme o segundo fator para acessar um escritório.');
  end if;
  if not exists (
    select 1 from public.vinculos v
    join public.escritorios e on e.id = v.escritorio_id
    where v.conta_id = auth.uid() and v.escritorio_id = p_escritorio and v.estado = 'ativo' and e.estado = 'ativo'
  ) then
    return privado.recusa('sem_acesso', 'Você não tem acesso ativo a este escritório.');
  end if;
  update public.contas set escritorio_ativo_id = p_escritorio where id = auth.uid();
  return jsonb_build_object('ok', true, 'escritorio_id', p_escritorio);
end;
$$;

create function public.meu_contexto() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'conta', jsonb_build_object('id', c.id, 'nome', c.nome, 'email', c.email),
    'segundo_fator', privado.aal2(),
    'operador_plataforma', privado.eh_operador(),
    'escritorio', (
      select jsonb_build_object('id', e.id, 'nome', e.nome)
      from public.escritorios e where e.id = privado.escritorio_ativo()
    ),
    'papeis', to_jsonb(privado.meus_papeis()),
    'permissoes', coalesce((
      select jsonb_agg(distinct pp.permissao)
      from public.vinculo_papeis vp
      join public.papel_permissoes pp on pp.papel = vp.papel
      where vp.vinculo_id = privado.meu_vinculo()
    ), '[]'::jsonb)
  )
  from public.contas c
  where c.id = auth.uid()
$$;

-- Equipe --------------------------------------------------------------------

-- Lista a equipe; e-mail só para quem pode convidar (fundação, seção 5).
create function public.listar_equipe()
returns table (
  vinculo_id uuid, conta_id uuid, nome text, email text, estado public.estado_vinculo,
  papeis public.papel[], filiais uuid[], restrito_a_filiais boolean
)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_escritorio uuid := privado.exigir_escritorio();
  v_ve_email boolean := privado.tem_permissao('equipe.convidar');
begin
  if not privado.tem_permissao('equipe.ver') then
    return;
  end if;
  return query
    select v.id, c.id, c.nome,
           case when v_ve_email then c.email end,
           v.estado,
           coalesce(array(select vp.papel from public.vinculo_papeis vp where vp.vinculo_id = v.id order by vp.papel), '{}'),
           coalesce(array(select vf.filial_id from public.vinculo_filiais vf where vf.vinculo_id = v.id), '{}'),
           v.restrito_a_filiais
    from public.vinculos v
    join public.contas c on c.id = v.conta_id
    where v.escritorio_id = v_escritorio
    order by c.nome, c.id;
end;
$$;

-- R-PAP-1, R-PAP-2, R-PAP-3.
create function public.alterar_papeis(p_vinculo uuid, p_papeis public.papel[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_escritorio uuid := privado.exigir_escritorio();
  v_alvo public.vinculos;
  v_antes public.papel[];
  v_depois public.papel[];
  c_acao constant text := 'equipe.papeis.alterar';
begin
  -- Serializa mudanças de equipe no escritório (evita dois administradores se rebaixarem ao mesmo tempo).
  perform 1 from public.escritorios where id = v_escritorio for update;

  if not privado.tem_permissao(c_acao) then
    return privado.negar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'sem_permissao', 'Você não tem permissão para esta ação.');
  end if;
  select * into v_alvo from public.vinculos where id = p_vinculo and escritorio_id = v_escritorio;
  if not found then
    return privado.negar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'nao_encontrado', 'Membro não encontrado neste escritório.');
  end if;
  if v_alvo.conta_id = auth.uid() then
    return privado.negar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'proprio_vinculo', 'Ninguém altera o próprio vínculo. Peça a outro administrador.');
  end if;
  if v_alvo.estado <> 'ativo' then
    return privado.negar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'vinculo_desativado', 'Reative o vínculo antes de alterar os papéis.');
  end if;

  v_depois := array(select distinct unnest(coalesce(p_papeis, '{}')) order by 1);
  if cardinality(v_depois) = 0 then
    return privado.negar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'sem_papel', 'Todo membro ativo precisa de pelo menos um papel.');
  end if;

  v_antes := array(select vp.papel from public.vinculo_papeis vp where vp.vinculo_id = p_vinculo order by 1);
  if 'administrador' = any (v_antes) and not ('administrador' = any (v_depois))
     and privado.administradores_ativos(v_escritorio) <= 1 then
    return privado.negar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'ultimo_administrador', 'O escritório precisa ter pelo menos um administrador ativo.');
  end if;

  delete from public.vinculo_papeis where vinculo_id = p_vinculo;
  insert into public.vinculo_papeis (escritorio_id, vinculo_id, papel)
    select v_escritorio, p_vinculo, unnest(v_depois);

  perform privado.registrar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'concluido',
    jsonb_build_object('antes', v_antes, 'depois', v_depois));
  return jsonb_build_object('ok', true);
end;
$$;

create function public.alterar_filiais_do_vinculo(p_vinculo uuid, p_filiais uuid[], p_restrito boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_escritorio uuid := privado.exigir_escritorio();
  v_alvo public.vinculos;
  v_filiais uuid[] := array(select distinct unnest(coalesce(p_filiais, '{}')));
  c_acao constant text := 'equipe.filiais.alterar';
begin
  if not privado.tem_permissao(c_acao) then
    return privado.negar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'sem_permissao', 'Você não tem permissão para esta ação.');
  end if;
  select * into v_alvo from public.vinculos where id = p_vinculo and escritorio_id = v_escritorio;
  if not found then
    return privado.negar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'nao_encontrado', 'Membro não encontrado neste escritório.');
  end if;
  if v_alvo.conta_id = auth.uid() then
    return privado.negar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'proprio_vinculo', 'Ninguém altera o próprio vínculo. Peça a outro administrador.');
  end if;
  if not privado.filiais_validas(v_escritorio, v_filiais) then
    return privado.negar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'filial_invalida', 'Escolha só filiais ativas deste escritório.');
  end if;
  if coalesce(p_restrito, false) and cardinality(v_filiais) = 0 then
    return privado.negar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'sem_filial', 'Para restringir alguém às filiais, escolha pelo menos uma.');
  end if;

  delete from public.vinculo_filiais where vinculo_id = p_vinculo;
  insert into public.vinculo_filiais (escritorio_id, vinculo_id, filial_id)
    select v_escritorio, p_vinculo, unnest(v_filiais);
  update public.vinculos set restrito_a_filiais = coalesce(p_restrito, false) where id = p_vinculo;

  perform privado.registrar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'concluido',
    jsonb_build_object('filiais', v_filiais, 'restrito', coalesce(p_restrito, false)));
  return jsonb_build_object('ok', true);
end;
$$;

-- R-PAP-1, R-PAP-2, R-CON-4.
create function public.desativar_vinculo(p_vinculo uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_escritorio uuid := privado.exigir_escritorio();
  v_alvo public.vinculos;
  c_acao constant text := 'equipe.desativar';
begin
  perform 1 from public.escritorios where id = v_escritorio for update;
  if not privado.tem_permissao(c_acao) then
    return privado.negar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'sem_permissao', 'Você não tem permissão para esta ação.');
  end if;
  select * into v_alvo from public.vinculos where id = p_vinculo and escritorio_id = v_escritorio;
  if not found then
    return privado.negar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'nao_encontrado', 'Membro não encontrado neste escritório.');
  end if;
  if v_alvo.conta_id = auth.uid() then
    return privado.negar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'proprio_vinculo', 'Ninguém altera o próprio vínculo. Peça a outro administrador.');
  end if;
  if v_alvo.estado = 'desativado' then
    return privado.negar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'ja_desativado', 'Este vínculo já está desativado.');
  end if;
  if exists (select 1 from public.vinculo_papeis vp where vp.vinculo_id = p_vinculo and vp.papel = 'administrador')
     and privado.administradores_ativos(v_escritorio) <= 1 then
    return privado.negar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'ultimo_administrador', 'O escritório precisa ter pelo menos um administrador ativo.');
  end if;

  update public.vinculos set estado = 'desativado', desativado_em = now() where id = p_vinculo;
  perform privado.registrar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'concluido');
  return jsonb_build_object('ok', true);
end;
$$;

create function public.reativar_vinculo(p_vinculo uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_escritorio uuid := privado.exigir_escritorio();
  v_alvo public.vinculos;
  c_acao constant text := 'equipe.reativar';
begin
  if not privado.tem_permissao('equipe.desativar') then
    return privado.negar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'sem_permissao', 'Você não tem permissão para esta ação.');
  end if;
  select * into v_alvo from public.vinculos where id = p_vinculo and escritorio_id = v_escritorio;
  if not found then
    return privado.negar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'nao_encontrado', 'Membro não encontrado neste escritório.');
  end if;
  if v_alvo.conta_id = auth.uid() then
    return privado.negar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'proprio_vinculo', 'Ninguém altera o próprio vínculo. Peça a outro administrador.');
  end if;
  if v_alvo.estado = 'ativo' then
    return privado.negar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'ja_ativo', 'Este vínculo já está ativo.');
  end if;

  update public.vinculos set estado = 'ativo', desativado_em = null where id = p_vinculo;
  perform privado.registrar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'concluido');
  return jsonb_build_object('ok', true);
end;
$$;

-- F4: o administrador apaga o autenticador de outra pessoa e encerra as sessões dela.
create function public.redefinir_segundo_fator(p_vinculo uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_escritorio uuid := privado.exigir_escritorio();
  v_alvo public.vinculos;
  c_acao constant text := 'equipe.segundo_fator.redefinir';
begin
  if not privado.tem_permissao(c_acao) then
    return privado.negar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'sem_permissao', 'Você não tem permissão para esta ação.');
  end if;
  select * into v_alvo from public.vinculos where id = p_vinculo and escritorio_id = v_escritorio;
  if not found or v_alvo.estado <> 'ativo' then
    return privado.negar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'nao_encontrado', 'Membro ativo não encontrado neste escritório.');
  end if;
  if v_alvo.conta_id = auth.uid() then
    return privado.negar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'proprio_vinculo', 'Ninguém redefine o próprio segundo fator.');
  end if;

  delete from auth.mfa_factors where user_id = v_alvo.conta_id;
  delete from auth.sessions where user_id = v_alvo.conta_id;
  perform privado.registrar(v_escritorio, c_acao, 'vinculo', p_vinculo, 'concluido');
  return jsonb_build_object('ok', true);
end;
$$;

-- Convites ------------------------------------------------------------------
-- O servidor gera o token aleatório, manda o link por e-mail e passa aqui só o resumo
-- SHA-256 em hexadecimal (R-CON-2).

create function privado.inserir_convite(
  p_escritorio uuid, p_email text, p_papeis public.papel[], p_filiais uuid[], p_restrito boolean, p_token_hash text
) returns public.convites
language plpgsql security definer set search_path = '' as $$
declare
  v_convite public.convites;
begin
  -- Um convite pendente por e-mail: o anterior é revogado.
  update public.convites set revogado_em = now()
  where escritorio_id = p_escritorio and email = p_email and aceito_em is null and revogado_em is null;

  insert into public.convites (escritorio_id, email, papeis, filiais, restrito_a_filiais, token_hash, criado_por, expira_em)
  values (p_escritorio, p_email, p_papeis, p_filiais, p_restrito, p_token_hash, auth.uid(), now() + interval '7 days')
  returning * into v_convite;
  return v_convite;
end;
$$;

create function public.criar_convite(
  p_email text, p_papeis public.papel[], p_filiais uuid[], p_restrito boolean, p_token_hash text
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_escritorio uuid := privado.exigir_escritorio();
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_papeis public.papel[] := array(select distinct unnest(coalesce(p_papeis, '{}')) order by 1);
  v_filiais uuid[] := array(select distinct unnest(coalesce(p_filiais, '{}')));
  v_convite public.convites;
  c_acao constant text := 'convite.criar';
begin
  if not privado.tem_permissao('equipe.convidar') then
    return privado.negar(v_escritorio, c_acao, 'convite', null, 'sem_permissao', 'Você não tem permissão para esta ação.');
  end if;
  if not privado.email_valido(v_email) then
    return privado.recusa('email_invalido', 'Informe um e-mail válido.');
  end if;
  if not privado.hash_valido(p_token_hash) then
    raise exception 'Resumo do token inválido.' using errcode = '22023';
  end if;
  if cardinality(v_papeis) = 0 then
    return privado.recusa('sem_papel', 'Escolha pelo menos um papel.');
  end if;
  if not privado.filiais_validas(v_escritorio, v_filiais) then
    return privado.recusa('filial_invalida', 'Escolha só filiais ativas deste escritório.');
  end if;
  if coalesce(p_restrito, false) and cardinality(v_filiais) = 0 then
    return privado.recusa('sem_filial', 'Para restringir alguém às filiais, escolha pelo menos uma.');
  end if;
  if exists (
    select 1 from public.vinculos v join public.contas c on c.id = v.conta_id
    where v.escritorio_id = v_escritorio and lower(c.email) = v_email
  ) then
    return privado.recusa('ja_membro', 'Esta pessoa já faz parte do escritório. Para um vínculo desativado, use Reativar.');
  end if;

  v_convite := privado.inserir_convite(v_escritorio, v_email, v_papeis, v_filiais, coalesce(p_restrito, false), p_token_hash);
  perform privado.registrar(v_escritorio, c_acao, 'convite', v_convite.id, 'concluido',
    jsonb_build_object('papeis', v_papeis, 'filiais', v_filiais, 'restrito', coalesce(p_restrito, false)));
  return jsonb_build_object('ok', true, 'convite_id', v_convite.id, 'expira_em', v_convite.expira_em);
end;
$$;

-- Novo link para o mesmo convite; o anterior deixa de valer.
create function public.reenviar_convite(p_convite uuid, p_token_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_escritorio uuid := privado.exigir_escritorio();
  v_antigo public.convites;
  v_novo public.convites;
  c_acao constant text := 'convite.reenviar';
begin
  if not privado.tem_permissao('equipe.convidar') then
    return privado.negar(v_escritorio, c_acao, 'convite', p_convite, 'sem_permissao', 'Você não tem permissão para esta ação.');
  end if;
  if not privado.hash_valido(p_token_hash) then
    raise exception 'Resumo do token inválido.' using errcode = '22023';
  end if;
  select * into v_antigo from public.convites where id = p_convite and escritorio_id = v_escritorio;
  if not found or v_antigo.aceito_em is not null or v_antigo.revogado_em is not null then
    return privado.recusa('nao_pendente', 'Só convites pendentes ou expirados podem ser reenviados.');
  end if;

  v_novo := privado.inserir_convite(v_escritorio, v_antigo.email, v_antigo.papeis, v_antigo.filiais, v_antigo.restrito_a_filiais, p_token_hash);
  perform privado.registrar(v_escritorio, c_acao, 'convite', v_novo.id, 'concluido', jsonb_build_object('substitui', p_convite));
  return jsonb_build_object('ok', true, 'convite_id', v_novo.id, 'expira_em', v_novo.expira_em);
end;
$$;

create function public.revogar_convite(p_convite uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_escritorio uuid := privado.exigir_escritorio();
  c_acao constant text := 'convite.revogar';
begin
  if not privado.tem_permissao('equipe.convidar') then
    return privado.negar(v_escritorio, c_acao, 'convite', p_convite, 'sem_permissao', 'Você não tem permissão para esta ação.');
  end if;
  update public.convites set revogado_em = now()
  where id = p_convite and escritorio_id = v_escritorio and aceito_em is null and revogado_em is null;
  if not found then
    return privado.recusa('nao_pendente', 'Este convite não está pendente.');
  end if;
  perform privado.registrar(v_escritorio, c_acao, 'convite', p_convite, 'concluido');
  return jsonb_build_object('ok', true);
end;
$$;

-- F2 e R-CON-1: uso único, 7 dias, mesmo e-mail, segundo fator já confirmado.
create function public.aceitar_convite(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_convite public.convites;
  v_email text;
  v_vinculo uuid;
  c_acao constant text := 'convite.aceitar';
begin
  if auth.uid() is null or not privado.aal2() then
    return privado.recusa('segundo_fator', 'Configure e confirme o segundo fator antes de aceitar o convite.');
  end if;

  select * into v_convite from public.convites
  where token_hash = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex')
  for update;
  if not found then
    return privado.recusa('invalido', 'Convite não encontrado. Confira o link recebido por e-mail.');
  end if;
  if v_convite.revogado_em is not null then
    return privado.negar(v_convite.escritorio_id, c_acao, 'convite', v_convite.id, 'revogado', 'Este convite foi cancelado pelo escritório.');
  end if;
  if v_convite.aceito_em is not null then
    return privado.negar(v_convite.escritorio_id, c_acao, 'convite', v_convite.id, 'aceito', 'Este convite já foi usado.');
  end if;
  if now() >= v_convite.expira_em then
    return privado.negar(v_convite.escritorio_id, c_acao, 'convite', v_convite.id, 'expirado', 'Este convite expirou. Peça um novo ao administrador do escritório.');
  end if;

  select lower(email) into v_email from public.contas where id = auth.uid();
  if v_email is distinct from v_convite.email then
    return privado.negar(v_convite.escritorio_id, c_acao, 'convite', v_convite.id, 'email_diferente', 'Este convite é para outro e-mail. Saia e entre com o e-mail convidado.');
  end if;
  if not exists (select 1 from public.escritorios where id = v_convite.escritorio_id and estado = 'ativo') then
    return privado.negar(v_convite.escritorio_id, c_acao, 'convite', v_convite.id, 'escritorio_suspenso', 'Este escritório está suspenso.');
  end if;
  if exists (select 1 from public.vinculos where escritorio_id = v_convite.escritorio_id and conta_id = auth.uid()) then
    return privado.negar(v_convite.escritorio_id, c_acao, 'convite', v_convite.id, 'ja_membro', 'Você já faz parte deste escritório.');
  end if;

  insert into public.vinculos (escritorio_id, conta_id, restrito_a_filiais)
  values (v_convite.escritorio_id, auth.uid(), v_convite.restrito_a_filiais)
  returning id into v_vinculo;

  insert into public.vinculo_papeis (escritorio_id, vinculo_id, papel)
    select v_convite.escritorio_id, v_vinculo, unnest(v_convite.papeis);

  -- Só as filiais que continuam ativas.
  insert into public.vinculo_filiais (escritorio_id, vinculo_id, filial_id)
    select v_convite.escritorio_id, v_vinculo, f.id
    from public.filiais f
    where f.escritorio_id = v_convite.escritorio_id and f.estado = 'ativa' and f.id = any (v_convite.filiais);

  update public.convites set aceito_em = now(), aceito_por = auth.uid() where id = v_convite.id;
  update public.contas set escritorio_ativo_id = coalesce(escritorio_ativo_id, v_convite.escritorio_id) where id = auth.uid();

  perform privado.registrar(v_convite.escritorio_id, c_acao, 'convite', v_convite.id, 'concluido',
    jsonb_build_object('papeis', v_convite.papeis));
  return jsonb_build_object('ok', true, 'escritorio_id', v_convite.escritorio_id, 'vinculo_id', v_vinculo);
end;
$$;

-- Filiais -------------------------------------------------------------------

create function public.criar_filial(p_nome text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_escritorio uuid := privado.exigir_escritorio();
  v_nome text := btrim(coalesce(p_nome, ''));
  v_id uuid;
  c_acao constant text := 'filiais.criar';
begin
  if not privado.tem_permissao('filiais.gerenciar') then
    return privado.negar(v_escritorio, c_acao, 'filial', null, 'sem_permissao', 'Você não tem permissão para esta ação.');
  end if;
  if char_length(v_nome) not between 1 and 80 then
    return privado.recusa('nome_invalido', 'O nome da filial precisa ter de 1 a 80 caracteres.');
  end if;
  if exists (select 1 from public.filiais where escritorio_id = v_escritorio and lower(btrim(nome)) = lower(v_nome)) then
    return privado.recusa('nome_repetido', 'Já existe uma filial com este nome.');
  end if;
  insert into public.filiais (escritorio_id, nome) values (v_escritorio, v_nome) returning id into v_id;
  perform privado.registrar(v_escritorio, c_acao, 'filial', v_id, 'concluido', jsonb_build_object('nome', v_nome));
  return jsonb_build_object('ok', true, 'filial_id', v_id);
end;
$$;

create function public.renomear_filial(p_filial uuid, p_nome text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_escritorio uuid := privado.exigir_escritorio();
  v_nome text := btrim(coalesce(p_nome, ''));
  v_antes text;
  c_acao constant text := 'filiais.renomear';
begin
  if not privado.tem_permissao('filiais.gerenciar') then
    return privado.negar(v_escritorio, c_acao, 'filial', p_filial, 'sem_permissao', 'Você não tem permissão para esta ação.');
  end if;
  select nome into v_antes from public.filiais where id = p_filial and escritorio_id = v_escritorio;
  if not found then
    return privado.recusa('nao_encontrada', 'Filial não encontrada neste escritório.');
  end if;
  if char_length(v_nome) not between 1 and 80 then
    return privado.recusa('nome_invalido', 'O nome da filial precisa ter de 1 a 80 caracteres.');
  end if;
  if exists (
    select 1 from public.filiais
    where escritorio_id = v_escritorio and id <> p_filial and lower(btrim(nome)) = lower(v_nome)
  ) then
    return privado.recusa('nome_repetido', 'Já existe uma filial com este nome.');
  end if;
  update public.filiais set nome = v_nome where id = p_filial;
  perform privado.registrar(v_escritorio, c_acao, 'filial', p_filial, 'concluido', jsonb_build_object('antes', v_antes, 'depois', v_nome));
  return jsonb_build_object('ok', true);
end;
$$;

-- F6: não deixa um membro restrito sem nenhuma filial ativa.
create function public.arquivar_filial(p_filial uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_escritorio uuid := privado.exigir_escritorio();
  c_acao constant text := 'filiais.arquivar';
begin
  if not privado.tem_permissao('filiais.gerenciar') then
    return privado.negar(v_escritorio, c_acao, 'filial', p_filial, 'sem_permissao', 'Você não tem permissão para esta ação.');
  end if;
  if not exists (select 1 from public.filiais where id = p_filial and escritorio_id = v_escritorio and estado = 'ativa') then
    return privado.recusa('nao_encontrada', 'Filial ativa não encontrada neste escritório.');
  end if;
  if exists (
    select 1 from public.vinculos v
    where v.escritorio_id = v_escritorio and v.estado = 'ativo' and v.restrito_a_filiais
      and exists (select 1 from public.vinculo_filiais vf where vf.vinculo_id = v.id and vf.filial_id = p_filial)
      and not exists (
        select 1 from public.vinculo_filiais vf
        join public.filiais f on f.id = vf.filial_id
        where vf.vinculo_id = v.id and f.estado = 'ativa' and f.id <> p_filial
      )
  ) then
    return privado.negar(v_escritorio, c_acao, 'filial', p_filial, 'membro_ficaria_sem_filial',
      'Há membros restritos só a esta filial. Ajuste o vínculo deles antes de arquivar.');
  end if;
  update public.filiais set estado = 'arquivada' where id = p_filial;
  perform privado.registrar(v_escritorio, c_acao, 'filial', p_filial, 'concluido');
  return jsonb_build_object('ok', true);
end;
$$;

-- Configurações do escritório (F7) -----------------------------------------

create function public.atualizar_dados_escritorio(p_dados jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_escritorio uuid := privado.exigir_escritorio();
  v_campos text[] := array['nome_exibicao', 'razao_social', 'cnpj', 'telefone', 'email', 'endereco', 'site'];
  v_cnpj text;
  c_acao constant text := 'escritorio.dados.editar';
begin
  if not privado.tem_permissao(c_acao) then
    return privado.negar(v_escritorio, c_acao, 'escritorio', v_escritorio, 'sem_permissao', 'Você não tem permissão para esta ação.');
  end if;
  if jsonb_typeof(p_dados) is distinct from 'object'
     or exists (select 1 from jsonb_object_keys(p_dados) k where not (k = any (v_campos))) then
    return privado.recusa('campo_invalido', 'Há campos que não podem ser alterados aqui.');
  end if;
  if p_dados ? 'cnpj' then
    v_cnpj := nullif(regexp_replace(coalesce(p_dados ->> 'cnpj', ''), '[^0-9]', '', 'g'), '');
    if v_cnpj is not null and char_length(v_cnpj) <> 14 then
      return privado.recusa('cnpj_invalido', 'O CNPJ precisa ter 14 dígitos.');
    end if;
  end if;

  insert into public.escritorio_dados (escritorio_id) values (v_escritorio) on conflict do nothing;
  update public.escritorio_dados set
    nome_exibicao = case when p_dados ? 'nome_exibicao' then nullif(btrim(p_dados ->> 'nome_exibicao'), '') else nome_exibicao end,
    razao_social  = case when p_dados ? 'razao_social'  then nullif(btrim(p_dados ->> 'razao_social'), '')  else razao_social end,
    cnpj          = case when p_dados ? 'cnpj'          then v_cnpj                                         else cnpj end,
    telefone      = case when p_dados ? 'telefone'      then nullif(btrim(p_dados ->> 'telefone'), '')      else telefone end,
    email         = case when p_dados ? 'email'         then nullif(lower(btrim(p_dados ->> 'email')), '')  else email end,
    endereco      = case when p_dados ? 'endereco'      then nullif(btrim(p_dados ->> 'endereco'), '')      else endereco end,
    site          = case when p_dados ? 'site'          then nullif(btrim(p_dados ->> 'site'), '')          else site end,
    atualizado_em = now()
  where escritorio_id = v_escritorio;

  perform privado.registrar(v_escritorio, c_acao, 'escritorio', v_escritorio, 'concluido',
    jsonb_build_object('campos', (select jsonb_agg(k order by k) from jsonb_object_keys(p_dados) k)));
  return jsonb_build_object('ok', true);
end;
$$;

create function public.atualizar_preferencias(p_fuso text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_escritorio uuid := privado.exigir_escritorio();
  c_acao constant text := 'escritorio.preferencias.editar';
begin
  if not privado.tem_permissao(c_acao) then
    return privado.negar(v_escritorio, c_acao, 'escritorio', v_escritorio, 'sem_permissao', 'Você não tem permissão para esta ação.');
  end if;
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = p_fuso) then
    return privado.recusa('fuso_invalido', 'Fuso horário desconhecido.');
  end if;
  insert into public.escritorio_preferencias (escritorio_id, fuso) values (v_escritorio, p_fuso)
  on conflict (escritorio_id) do update set fuso = excluded.fuso, atualizado_em = now();
  perform privado.registrar(v_escritorio, c_acao, 'escritorio', v_escritorio, 'concluido', jsonb_build_object('fuso', p_fuso));
  return jsonb_build_object('ok', true);
end;
$$;

create function public.adicionar_feriado_local(p_data date, p_nome text, p_recorrente boolean, p_filial uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_escritorio uuid := privado.exigir_escritorio();
  v_nome text := btrim(coalesce(p_nome, ''));
  v_id uuid;
  c_acao constant text := 'escritorio.feriado.adicionar';
begin
  if not privado.tem_permissao('escritorio.preferencias.editar') then
    return privado.negar(v_escritorio, c_acao, 'feriado', null, 'sem_permissao', 'Você não tem permissão para esta ação.');
  end if;
  if p_data is null or char_length(v_nome) not between 1 and 120 then
    return privado.recusa('dados_invalidos', 'Informe a data e o nome do feriado.');
  end if;
  if p_filial is not null and not privado.filiais_validas(v_escritorio, array[p_filial]) then
    return privado.recusa('filial_invalida', 'Escolha uma filial ativa deste escritório.');
  end if;
  insert into public.feriados_locais (escritorio_id, filial_id, data, nome, recorrente)
  values (v_escritorio, p_filial, p_data, v_nome, coalesce(p_recorrente, false))
  returning id into v_id;
  perform privado.registrar(v_escritorio, c_acao, 'feriado', v_id, 'concluido', jsonb_build_object('data', p_data, 'filial', p_filial));
  return jsonb_build_object('ok', true, 'feriado_id', v_id);
end;
$$;

create function public.remover_feriado_local(p_feriado uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_escritorio uuid := privado.exigir_escritorio();
  c_acao constant text := 'escritorio.feriado.remover';
begin
  if not privado.tem_permissao('escritorio.preferencias.editar') then
    return privado.negar(v_escritorio, c_acao, 'feriado', p_feriado, 'sem_permissao', 'Você não tem permissão para esta ação.');
  end if;
  delete from public.feriados_locais where id = p_feriado and escritorio_id = v_escritorio;
  if not found then
    return privado.recusa('nao_encontrado', 'Feriado não encontrado neste escritório.');
  end if;
  perform privado.registrar(v_escritorio, c_acao, 'feriado', p_feriado, 'concluido');
  return jsonb_build_object('ok', true);
end;
$$;

-- Plataforma (F1 e F9) -----------------------------------------------------
-- Operadores não leem dados de negócio dos escritórios (R-PLAT-3): estas funções só
-- mexem no cadastro do escritório e no convite do primeiro administrador.

create function public.plataforma_criar_escritorio(p_nome text, p_email_admin text, p_token_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_nome text := btrim(coalesce(p_nome, ''));
  v_email text := lower(btrim(coalesce(p_email_admin, '')));
  v_escritorio uuid;
  v_convite public.convites;
begin
  if not privado.eh_operador() then
    if auth.uid() is not null then
      perform privado.registrar_plataforma('escritorio.criar', null, 'negado', jsonb_build_object('motivo', 'sem_permissao'));
    end if;
    return privado.recusa('sem_permissao', 'Só operadores da plataforma, com segundo fator, criam escritórios.');
  end if;
  if char_length(v_nome) not between 2 and 120 then
    return privado.recusa('nome_invalido', 'O nome do escritório precisa ter de 2 a 120 caracteres.');
  end if;
  if not privado.email_valido(v_email) then
    return privado.recusa('email_invalido', 'Informe um e-mail válido para o primeiro administrador.');
  end if;
  if not privado.hash_valido(p_token_hash) then
    raise exception 'Resumo do token inválido.' using errcode = '22023';
  end if;

  insert into public.escritorios (nome) values (v_nome) returning id into v_escritorio;
  insert into public.escritorio_dados (escritorio_id, nome_exibicao) values (v_escritorio, v_nome);
  insert into public.escritorio_preferencias (escritorio_id) values (v_escritorio);
  v_convite := privado.inserir_convite(v_escritorio, v_email, array['administrador']::public.papel[], '{}', false, p_token_hash);

  perform privado.registrar_plataforma('escritorio.criar', v_escritorio, 'concluido', jsonb_build_object('convite', v_convite.id));
  perform privado.registrar(v_escritorio, 'escritorio.criar', 'escritorio', v_escritorio, 'concluido',
    jsonb_build_object('convite', v_convite.id), 'plataforma');
  return jsonb_build_object('ok', true, 'escritorio_id', v_escritorio, 'convite_id', v_convite.id, 'expira_em', v_convite.expira_em);
end;
$$;

create function public.plataforma_listar_escritorios()
returns table (escritorio_id uuid, nome text, estado public.estado_escritorio, membros_ativos integer, criado_em timestamptz)
language sql stable security definer set search_path = '' as $$
  select e.id, e.nome, e.estado,
         (select count(*)::integer from public.vinculos v where v.escritorio_id = e.id and v.estado = 'ativo'),
         e.criado_em
  from public.escritorios e
  where privado.eh_operador()
  order by e.nome
$$;

create function public.plataforma_suspender_escritorio(p_escritorio uuid, p_motivo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_motivo text := btrim(coalesce(p_motivo, ''));
begin
  if not privado.eh_operador() then
    return privado.recusa('sem_permissao', 'Só operadores da plataforma suspendem escritórios.');
  end if;
  if v_motivo = '' then
    return privado.recusa('sem_motivo', 'Informe o motivo da suspensão.');
  end if;
  update public.escritorios set estado = 'suspenso', suspenso_em = now(), motivo_suspensao = v_motivo
  where id = p_escritorio and estado = 'ativo';
  if not found then
    return privado.recusa('nao_encontrado', 'Escritório ativo não encontrado.');
  end if;
  perform privado.registrar_plataforma('escritorio.suspender', p_escritorio, 'concluido', jsonb_build_object('motivo', v_motivo));
  perform privado.registrar(p_escritorio, 'escritorio.suspender', 'escritorio', p_escritorio, 'concluido', '{}', 'plataforma');
  return jsonb_build_object('ok', true);
end;
$$;

create function public.plataforma_reativar_escritorio(p_escritorio uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.eh_operador() then
    return privado.recusa('sem_permissao', 'Só operadores da plataforma reativam escritórios.');
  end if;
  update public.escritorios set estado = 'ativo', suspenso_em = null, motivo_suspensao = null
  where id = p_escritorio and estado = 'suspenso';
  if not found then
    return privado.recusa('nao_encontrado', 'Escritório suspenso não encontrado.');
  end if;
  perform privado.registrar_plataforma('escritorio.reativar', p_escritorio, 'concluido');
  perform privado.registrar(p_escritorio, 'escritorio.reativar', 'escritorio', p_escritorio, 'concluido', '{}', 'plataforma');
  return jsonb_build_object('ok', true);
end;
$$;

-- Reenvia o convite pendente de administrador (F9).
create function public.plataforma_reenviar_convite_admin(p_escritorio uuid, p_token_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_antigo public.convites;
  v_novo public.convites;
begin
  if not privado.eh_operador() then
    return privado.recusa('sem_permissao', 'Só operadores da plataforma reenviam este convite.');
  end if;
  if not privado.hash_valido(p_token_hash) then
    raise exception 'Resumo do token inválido.' using errcode = '22023';
  end if;
  select * into v_antigo from public.convites
  where escritorio_id = p_escritorio and 'administrador' = any (papeis) and aceito_em is null and revogado_em is null
  order by criado_em desc limit 1;
  if not found then
    return privado.recusa('nao_pendente', 'Não há convite de administrador pendente neste escritório.');
  end if;
  v_novo := privado.inserir_convite(p_escritorio, v_antigo.email, v_antigo.papeis, v_antigo.filiais, v_antigo.restrito_a_filiais, p_token_hash);
  perform privado.registrar_plataforma('convite.reenviar', p_escritorio, 'concluido', jsonb_build_object('convite', v_novo.id));
  perform privado.registrar(p_escritorio, 'convite.reenviar', 'convite', v_novo.id, 'concluido',
    jsonb_build_object('substitui', v_antigo.id), 'plataforma');
  return jsonb_build_object('ok', true, 'convite_id', v_novo.id, 'expira_em', v_novo.expira_em);
end;
$$;
