import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { BotaoSair } from '@/components/botao-sair';
import { CadastroAutenticador } from '@/components/cadastro-autenticador';
import { TituloAcesso } from '@/components/titulo-acesso';
import { cadastrarFatorNovo } from '@/lib/autenticador';
import { destinoDaEtapa, destinoSeguro, etapaDeEntrada } from '@/lib/sessao';
import { supabaseServidor } from '@/lib/supabase/servidor';

export const metadata: Metadata = { title: 'Configurar autenticador' };

/** R-CON-3: sem segundo fator confirmado, esta é a única tela disponível. */
export default async function ConfigurarAutenticador({ searchParams }: { searchParams: Promise<{ proximo?: string }> }) {
  const proximo = destinoSeguro((await searchParams).proximo, '/');
  const supabase = await supabaseServidor();
  const etapa = await etapaDeEntrada(supabase);
  if (etapa !== 'configurar_autenticador') redirect(destinoDaEtapa(etapa, proximo));

  const fator = await cadastrarFatorNovo(supabase);

  return (
    <>
      <TituloAcesso titulo="Configurar autenticador">
        Todo acesso ao Valtrio ADV pede um código do aplicativo autenticador, além da senha. Sem isso, nenhum dado de escritório
        fica disponível.
      </TituloAcesso>
      {fator ? (
        <CadastroAutenticador fator={fator.id} qr={fator.qr} segredo={fator.segredo} proximo={proximo} />
      ) : (
        <p role="alert" className="text-sm text-alerta">
          Não foi possível preparar o autenticador agora. Recarregue a página em instantes.
        </p>
      )}
      <div className="mt-6 border-t border-border pt-4">
        <BotaoSair />
      </div>
    </>
  );
}
