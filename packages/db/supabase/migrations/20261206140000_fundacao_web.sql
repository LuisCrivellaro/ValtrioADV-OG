-- Ajustes pedidos pelas telas (apps/web).
--
-- O reenvio do convite do primeiro Administrador precisa devolver o e-mail convidado:
-- o operador não lê a tabela de convites (R-PLAT-3), e o app é quem manda o e-mail.

create or replace function public.plataforma_reenviar_convite_admin(p_escritorio uuid, p_token_hash text) returns jsonb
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
  return jsonb_build_object('ok', true, 'convite_id', v_novo.id, 'expira_em', v_novo.expira_em, 'email', v_novo.email);
end;
$$;
