import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { envPublico } from '@/lib/env';
import { envServidor } from '@/lib/env-servidor';

/**
 * Cliente com a chave secreta: IGNORA RLS. Uso restrito às funções nomeadas abaixo
 * (fundação, R-ISO-4). Não exporte o cliente.
 */
function clienteAdmin() {
  return createClient(envPublico.supabaseUrl, envServidor.supabaseChaveSecreta, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * Cria a conta de quem aceita um convite (o cadastro aberto está desligado).
 * O e-mail vem do convite, não do formulário; o link recebido por e-mail comprova a posse.
 */
export async function criarContaDeConvidado(args: { email: string; senha: string; nome: string }) {
  const { data, error } = await clienteAdmin().auth.admin.createUser({
    email: args.email,
    password: args.senha,
    email_confirm: true,
    user_metadata: { nome: args.nome },
  });
  if (error) return { ok: false as const, mensagem: traduzirErroDeConta(error.message) };
  return { ok: true as const, contaId: data.user.id };
}

function traduzirErroDeConta(mensagem: string): string {
  if (/password/i.test(mensagem)) return 'A senha precisa ter pelo menos 10 caracteres, com letras e números.';
  if (/already|registered|exists/i.test(mensagem)) return 'Já existe uma conta com este e-mail. Entre com ela para aceitar o convite.';
  return 'Não foi possível criar a conta agora. Tente de novo em instantes.';
}
