import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Campo } from '@/components/campos';
import { FormAcao } from '@/components/form-acao';
import { TituloAcesso } from '@/components/titulo-acesso';
import { destinoDaEtapa, destinoSeguro, etapaDeEntrada } from '@/lib/sessao';
import { supabaseServidor } from '@/lib/supabase/servidor';
import { entrar } from '../acoes';

export const metadata: Metadata = { title: 'Entrar' };

export default async function Entrar({ searchParams }: { searchParams: Promise<{ proximo?: string }> }) {
  const proximo = destinoSeguro((await searchParams).proximo, '/');
  const etapa = await etapaDeEntrada(await supabaseServidor());
  if (etapa !== 'sem_sessao') redirect(destinoDaEtapa(etapa, proximo));

  return (
    <>
      <TituloAcesso titulo="Entrar">Use o e-mail e a senha da sua conta. Em seguida, pedimos o código do autenticador.</TituloAcesso>
      <FormAcao acao={entrar} rotulo="Continuar" rotuloPendente="Entrando…">
        <input type="hidden" name="proximo" value={proximo} />
        <Campo rotulo="E-mail" name="email" type="email" autoComplete="username" required autoFocus />
        <Campo rotulo="Senha" name="senha" type="password" autoComplete="current-password" required />
      </FormAcao>
      <p className="mt-5 text-sm">
        <Link href="/recuperar-senha" className="text-destaque-texto underline-offset-4 hover:underline">
          Esqueci a senha
        </Link>
      </p>
    </>
  );
}
