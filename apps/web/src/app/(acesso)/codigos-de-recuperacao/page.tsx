import type { Metadata } from 'next';
import Link from 'next/link';
import { GerarCodigos } from '@/components/gerar-codigos';
import { TituloAcesso } from '@/components/titulo-acesso';
import { destinoSeguro, exigirSegundoFator } from '@/lib/sessao';

export const metadata: Metadata = { title: 'Códigos de recuperação' };

/** Logo depois de confirmar o autenticador (F2.3): códigos de uso único, mostrados uma vez. */
export default async function CodigosDeRecuperacao({ searchParams }: { searchParams: Promise<{ proximo?: string }> }) {
  const proximo = destinoSeguro((await searchParams).proximo, '/');
  const { supabase } = await exigirSegundoFator('/codigos-de-recuperacao');
  const { data: restantes } = await supabase.rpc('codigos_recuperacao_restantes');
  const jaTem = ((restantes as number | null) ?? 0) > 0;

  return (
    <>
      <TituloAcesso titulo="Códigos de recuperação">
        Autenticador confirmado. Agora gere os códigos que liberam a entrada se você perder o celular.
      </TituloAcesso>
      <GerarCodigos proximo={proximo} substitui={jaTem} rotulo="Gerar meus códigos" />
      <p className="mt-6 border-t border-border pt-4 text-[13px] text-muted-foreground">
        Prefere fazer isso depois?{' '}
        <Link href={proximo} className="text-destaque-texto underline-offset-4 hover:underline">
          Pular por enquanto
        </Link>
        . Sem códigos, só um Administrador do escritório pode liberar seu acesso se o celular se perder.
      </p>
    </>
  );
}
