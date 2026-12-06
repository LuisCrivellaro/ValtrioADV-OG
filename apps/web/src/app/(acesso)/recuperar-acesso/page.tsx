import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Campo } from '@/components/campos';
import { FormAcao } from '@/components/form-acao';
import { TituloAcesso } from '@/components/titulo-acesso';
import { comProximo, destinoDaEtapa, destinoSeguro, etapaDeEntrada } from '@/lib/sessao';
import { supabaseServidor } from '@/lib/supabase/servidor';
import { usarCodigoDeRecuperacao } from '../acoes';

export const metadata: Metadata = { title: 'Perdi o autenticador' };

export default async function RecuperarAcesso({ searchParams }: { searchParams: Promise<{ proximo?: string }> }) {
  const proximo = destinoSeguro((await searchParams).proximo, '/');
  const etapa = await etapaDeEntrada(await supabaseServidor());
  if (etapa !== 'segundo_fator') redirect(destinoDaEtapa(etapa, proximo));

  return (
    <>
      <TituloAcesso titulo="Perdi o autenticador">
        Use um dos códigos de recuperação que você guardou ao configurar o autenticador. Cada código vale uma vez. Depois, você
        configura um autenticador novo.
      </TituloAcesso>
      <FormAcao acao={usarCodigoDeRecuperacao} rotulo="Usar código" rotuloPendente="Conferindo…">
        <input type="hidden" name="proximo" value={proximo} />
        <Campo
          rotulo="Código de recuperação"
          name="codigo"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          required
          autoFocus
          className="max-w-64"
          ajuda="Formato XXXXX-XXXXX. O hífen é opcional."
        />
      </FormAcao>
      <div className="mt-6 grid gap-2 border-t border-border pt-4 text-sm text-muted-foreground">
        <p>
          Sem códigos? Peça a um Administrador de um escritório em que você trabalha para redefinir o seu segundo fator. Se você é o
          único Administrador, o escritório deve falar com o suporte da plataforma.
        </p>
        <Link href={comProximo('/segundo-fator', proximo)} className="text-destaque-texto underline-offset-4 hover:underline">
          Voltar ao código do autenticador
        </Link>
      </div>
    </>
  );
}
