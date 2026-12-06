-- Fundação do Valtrio ADV — privilégios.
--
-- O Supabase dá, por padrão, acesso total às tabelas e funções de public para anon e
-- authenticated. Aqui tudo é fechado e só o necessário é aberto:
-- * authenticated LÊ tabelas (sempre filtradas por RLS) e chama as funções públicas;
-- * anon não acessa nada;
-- * nenhuma escrita direta em tabela: alterações só pelas funções.

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema privado from public, anon, authenticated;

-- Objetos criados por migrações futuras também nascem fechados.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges in schema privado revoke execute on functions from public, anon, authenticated;

-- Funções de contexto usadas nas políticas RLS (o esquema privado não é exposto pela API).
grant usage on schema privado to authenticated;
grant execute on function
  privado.aal2(),
  privado.escritorio_ativo(),
  privado.meu_vinculo(),
  privado.tem_permissao(text),
  privado.filial_visivel(uuid),
  privado.eh_operador()
to authenticated;

-- Leitura (filtrada por RLS).
grant select on
  public.papeis,
  public.permissoes,
  public.papel_permissoes,
  public.escritorios,
  public.escritorio_dados,
  public.escritorio_preferencias,
  public.filiais,
  public.feriados_nacionais,
  public.feriados_locais,
  public.inscricoes_oab,
  public.vinculos,
  public.vinculo_papeis,
  public.vinculo_filiais,
  public.eventos_auditoria,
  public.eventos_plataforma
to authenticated;

-- Colunas sensíveis ficam de fora: e-mail e escritório ativo das contas; resumo do token dos convites.
grant select (id, nome) on public.contas to authenticated;
grant select (
  id, escritorio_id, email, papeis, filiais, restrito_a_filiais,
  criado_por, criado_em, expira_em, aceito_em, aceito_por, revogado_em
) on public.convites to authenticated;

-- Funções públicas (cada uma confere permissão por dentro).
grant execute on function
  public.meus_escritorios(),
  public.escolher_escritorio(uuid),
  public.meu_contexto(),
  public.listar_equipe(),
  public.alterar_papeis(uuid, public.papel[]),
  public.alterar_filiais_do_vinculo(uuid, uuid[], boolean),
  public.desativar_vinculo(uuid),
  public.reativar_vinculo(uuid),
  public.redefinir_segundo_fator(uuid),
  public.criar_convite(text, public.papel[], uuid[], boolean, text),
  public.reenviar_convite(uuid, text),
  public.revogar_convite(uuid),
  public.aceitar_convite(text),
  public.criar_filial(text),
  public.renomear_filial(uuid, text),
  public.arquivar_filial(uuid),
  public.atualizar_dados_escritorio(jsonb),
  public.atualizar_preferencias(text),
  public.adicionar_feriado_local(date, text, boolean, uuid),
  public.remover_feriado_local(uuid),
  public.plataforma_criar_escritorio(text, text, text),
  public.plataforma_listar_escritorios(),
  public.plataforma_suspender_escritorio(uuid, text),
  public.plataforma_reativar_escritorio(uuid),
  public.plataforma_reenviar_convite_admin(uuid, text)
to authenticated;
