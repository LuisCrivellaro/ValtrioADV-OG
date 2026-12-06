import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { CadastroAutenticador } from '@/components/cadastro-autenticador';
import { CabecalhoPagina, Secao } from '@/components/pagina';
import { cadastrarFatorNovo } from '@/lib/autenticador';
import { exigirSegundoFator } from '@/lib/sessao';

export const metadata: Metadata = { title: 'Trocar autenticador' };

/** F8: troca do autenticador. O antigo só sai depois que o novo é confirmado. */
export default async function TrocarAutenticador() {
  const { supabase } = await exigirSegundoFator('/conta/autenticador');
  const fator = await cadastrarFatorNovo(supabase);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] max-w-2xl gap-6">
      <Link href="/conta" className="inline-flex w-fit items-center gap-1 text-sm text-destaque-texto underline-offset-4 hover:underline">
        <ChevronLeft aria-hidden className="size-4" />
        Minha conta
      </Link>
      <CabecalhoPagina trilha="Minha conta" titulo="Trocar autenticador">
        O autenticador atual continua valendo até você confirmar o novo. Em seguida, você gera códigos de recuperação novos.
      </CabecalhoPagina>
      <Secao titulo="Novo autenticador">
        {fator ? (
          <CadastroAutenticador fator={fator.id} qr={fator.qr} segredo={fator.segredo} proximo="/conta" troca />
        ) : (
          <p role="alert" className="text-sm text-alerta">
            Não foi possível preparar o autenticador agora. Recarregue a página em instantes.
          </p>
        )}
      </Secao>
    </div>
  );
}
