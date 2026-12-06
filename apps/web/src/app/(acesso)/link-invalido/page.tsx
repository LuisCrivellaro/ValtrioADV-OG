import type { Metadata } from 'next';
import Link from 'next/link';
import { TituloAcesso } from '@/components/titulo-acesso';

export const metadata: Metadata = { title: 'Link inválido' };

export default function LinkInvalido() {
  return (
    <>
      <TituloAcesso titulo="Link inválido ou vencido">
        Links de redefinição de senha valem por 1 hora e só podem ser usados uma vez, no mesmo navegador em que foram pedidos.
      </TituloAcesso>
      <Link href="/recuperar-senha" className="text-sm text-destaque-texto underline-offset-4 hover:underline">
        Pedir um link novo
      </Link>
    </>
  );
}
