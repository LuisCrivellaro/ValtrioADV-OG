import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { BotaoSair } from '@/components/botao-sair';
import { CampoCodigo } from '@/components/campos';
import { FormAcao } from '@/components/form-acao';
import { TituloAcesso } from '@/components/titulo-acesso';
import { comProximo, destinoDaEtapa, destinoSeguro, etapaDeEntrada } from '@/lib/sessao';
import { supabaseServidor } from '@/lib/supabase/servidor';
import { confirmarSegundoFator } from '../acoes';

export const metadata: Metadata = { title: 'Código do autenticador' };

export default async function SegundoFator({ searchParams }: { searchParams: Promise<{ proximo?: string }> }) {
  const proximo = destinoSeguro((await searchParams).proximo, '/');
  const etapa = await etapaDeEntrada(await supabaseServidor());
  if (etapa !== 'segundo_fator') redirect(destinoDaEtapa(etapa, proximo));

  return (
    <>
      <TituloAcesso titulo="Código do autenticador">Abra o aplicativo autenticador no celular e digite o código do Valtrio ADV.</TituloAcesso>
      <FormAcao acao={confirmarSegundoFator} rotulo="Confirmar" rotuloPendente="Conferindo…">
        <input type="hidden" name="proximo" value={proximo} />
        <CampoCodigo autoFocus />
      </FormAcao>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-sm">
        <Link href={comProximo('/recuperar-acesso', proximo)} className="text-destaque-texto underline-offset-4 hover:underline">
          Perdi o autenticador
        </Link>
        <BotaoSair />
      </div>
    </>
  );
}
