import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { BotaoSair } from '@/components/botao-sair';
import { Carimbo } from '@/components/carimbo';
import { FormAcao } from '@/components/form-acao';
import { TituloAcesso } from '@/components/titulo-acesso';
import { exigirSegundoFator } from '@/lib/sessao';
import { escolherEscritorio } from '../acoes';

export const metadata: Metadata = { title: 'Escolher escritório' };

interface Opcao {
  escritorio_id: string;
  nome: string;
  estado: 'ativo' | 'suspenso';
  atual: boolean;
}

/** F3: com um vínculo ativo entra direto; com vários, escolhe. Suspenso aparece e não abre. */
export default async function EscolherEscritorio({ searchParams }: { searchParams: Promise<{ trocar?: string }> }) {
  const { supabase, contexto } = await exigirSegundoFator('/escolher-escritorio');
  const trocar = (await searchParams).trocar === '1';
  const { data } = await supabase.rpc('meus_escritorios');
  const opcoes = (data ?? []) as Opcao[];
  const ativos = opcoes.filter((o) => o.estado === 'ativo');

  if (!trocar) {
    if (contexto.escritorio) redirect('/');
    if (ativos.length === 1 && opcoes.length === 1) {
      const { data: r } = await supabase.rpc('escolher_escritorio', { p_escritorio: ativos[0]!.escritorio_id });
      if ((r as { ok?: boolean } | null)?.ok) redirect('/');
    }
    if (opcoes.length === 0 && contexto.operador_plataforma) redirect('/plataforma');
  }

  return (
    <>
      <TituloAcesso titulo="Escolher escritório">
        {opcoes.length ? 'Escolha em qual escritório você vai trabalhar agora. A escolha fica lembrada.' : null}
      </TituloAcesso>

      {opcoes.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Sua conta não tem acesso ativo a nenhum escritório. Se você foi convidado, use o link do e-mail de convite. Se o seu
          acesso foi desativado, fale com o Administrador do escritório.
        </p>
      ) : (
        <ul className="grid gap-2">
          {opcoes.map((o) => (
            <li key={o.escritorio_id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border p-3">
              <div className="grid gap-1">
                <span className="font-medium">{o.nome}</span>
                <span className="flex gap-2">
                  {o.estado === 'suspenso' ? <Carimbo tom="recusado">Suspenso</Carimbo> : null}
                  {o.atual ? <Carimbo tom="confirmado">Atual</Carimbo> : null}
                </span>
              </div>
              {o.estado === 'ativo' ? (
                <FormAcao acao={escolherEscritorio} rotulo={o.atual ? 'Continuar' : 'Entrar'} rotuloAcessivel={`${o.atual ? 'Continuar' : 'Entrar'} em ${o.nome}`} rotuloPendente="Abrindo…" tamanho="sm" variante={o.atual ? 'outline' : 'default'}>
                  <input type="hidden" name="escritorio" value={o.escritorio_id} />
                </FormAcao>
              ) : (
                <span className="text-[13px] text-muted-foreground">Indisponível enquanto estiver suspenso.</span>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-sm">
        {contexto.operador_plataforma ? (
          <Link href="/plataforma" className="text-destaque-texto underline-offset-4 hover:underline">
            Área da plataforma
          </Link>
        ) : (
          <Link href="/conta" className="text-destaque-texto underline-offset-4 hover:underline">
            Minha conta
          </Link>
        )}
        <BotaoSair />
      </div>
    </>
  );
}
