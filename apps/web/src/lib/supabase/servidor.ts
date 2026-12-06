import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { envPublico } from '@/lib/env';

/**
 * Cliente do Supabase com a sessão da pessoa (cookies). Respeita RLS: é o cliente
 * padrão de todas as páginas e ações.
 */
export async function supabaseServidor() {
  const loja = await cookies();
  return createServerClient(envPublico.supabaseUrl, envPublico.supabaseChavePublica, {
    cookies: {
      getAll: () => loja.getAll(),
      setAll: (lista) => {
        try {
          for (const { name, value, options } of lista) loja.set(name, value, options);
        } catch {
          // Em componentes de servidor os cookies são só leitura; o proxy renova a sessão.
        }
      },
    },
  });
}

export type ClienteSupabase = Awaited<ReturnType<typeof supabaseServidor>>;
