import { NextResponse, type NextRequest } from 'next/server';
import { destinoSeguro } from '@/lib/sessao';
import { supabaseServidor } from '@/lib/supabase/servidor';

/** Destino do link de redefinição de senha (fluxo PKCE): troca o código por uma sessão. */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const codigo = url.searchParams.get('code');
  const proximo = destinoSeguro(url.searchParams.get('proximo'), '/');

  if (codigo) {
    const supabase = await supabaseServidor();
    const { error } = await supabase.auth.exchangeCodeForSession(codigo);
    if (!error) return NextResponse.redirect(new URL(proximo, url.origin));
  }
  return NextResponse.redirect(new URL('/link-invalido', url.origin));
}
