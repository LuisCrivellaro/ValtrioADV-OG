-- Dados do ambiente LOCAL de desenvolvimento. Rodam só em `supabase db reset` na máquina
-- de quem desenvolve; nunca em homologação ou produção. Só dados fictícios.
--
-- Operador da plataforma de desenvolvimento (para criar escritórios em /plataforma):
--   e-mail: operador@exemplo.test
--   senha:  valtrio-local-2026
-- No primeiro acesso, o sistema pede para configurar o segundo fator.
--
-- Os testes automáticos do banco não dependem destes dados: criam os próprios.

do $$
declare
  v_id uuid := '0a000000-0000-4000-8000-000000000001';
  v_email text := 'operador@exemplo.test';
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change,
    email_change_token_current, reauthentication_token, phone_change, phone_change_token
  ) values (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
    extensions.crypt('valtrio-local-2026', extensions.gen_salt('bf')), now(),
    '{"provider": "email", "providers": ["email"]}', '{"nome": "Operador de Desenvolvimento"}', now(), now(),
    '', '', '', '', '', '', '', ''
  );

  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    gen_random_uuid(), v_id, v_id::text,
    jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
    'email', now(), now(), now()
  );

  insert into public.operadores_plataforma (conta_id) values (v_id);
end;
$$;
