import type { Metadata } from 'next';
import { Campo } from '@/components/campos';
import { Carimbo } from '@/components/carimbo';
import { FormAcao } from '@/components/form-acao';
import { CabecalhoPagina, Secao, Vazio } from '@/components/pagina';
import { data } from '@/lib/formato';
import { exigirOperador } from '@/lib/sessao';
import { criarEscritorio, reativarEscritorio, reenviarConviteDoAdministrador, suspenderEscritorio } from './acoes';

export const metadata: Metadata = { title: 'Plataforma' };

interface Linha {
  escritorio_id: string;
  nome: string;
  estado: 'ativo' | 'suspenso';
  membros_ativos: number;
  criado_em: string;
}

/** F9. Nenhum dado de negócio dos escritórios aparece aqui (R-PLAT-3). */
export default async function Plataforma() {
  const { supabase } = await exigirOperador();
  const { data: dados } = await supabase.rpc('plataforma_listar_escritorios');
  const escritorios = (dados ?? []) as Linha[];

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] max-w-5xl gap-6">
      <CabecalhoPagina trilha="Plataforma" titulo="Escritórios">
        Área interna dos operadores. Mostra só nome, estado, membros ativos e data de criação; nenhum dado de negócio.
      </CabecalhoPagina>

      <Secao id="lista" titulo="Escritórios assinantes" descricao={`${escritorios.length} no total`}>
        {escritorios.length === 0 ? (
          <Vazio>Nenhum escritório criado.</Vazio>
        ) : (
          <ul className="divide-y divide-border">
            {escritorios.map((e) => (
              <li key={e.escritorio_id} className="grid gap-3 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="grid gap-0.5">
                    <span className="font-medium">{e.nome}</span>
                    <span className="text-[12px] text-muted-foreground">
                      <span className="tabular">{e.membros_ativos}</span> {e.membros_ativos === 1 ? 'membro ativo' : 'membros ativos'} · criado em{' '}
                      <span className="tabular">{data(e.criado_em)}</span>
                    </span>
                  </div>
                  {e.estado === 'ativo' ? <Carimbo tom="confirmado">Ativo</Carimbo> : <Carimbo tom="recusado">Suspenso</Carimbo>}
                </div>
                <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
                  {e.membros_ativos === 0 ? (
                    <FormAcao acao={reenviarConviteDoAdministrador} rotulo="Reenviar convite do Administrador" rotuloAcessivel={`Reenviar convite do Administrador de ${e.nome}`} rotuloPendente="Reenviando…" variante="outline" tamanho="sm">
                      <input type="hidden" name="escritorio" value={e.escritorio_id} />
                      <input type="hidden" name="nome" value={e.nome} />
                    </FormAcao>
                  ) : null}
                  {e.estado === 'ativo' ? (
                    <details className="text-sm">
                      <summary className="cursor-pointer text-destaque-texto">
                        Suspender<span className="sr-only"> {e.nome}</span>…
                      </summary>
                      <FormAcao acao={suspenderEscritorio} rotulo="Suspender escritório" rotuloPendente="Suspendendo…" variante="destructive" tamanho="sm" className="mt-3 max-w-md">
                        <input type="hidden" name="escritorio" value={e.escritorio_id} />
                        <Campo rotulo="Motivo" name="motivo" required minLength={3} maxLength={300} ajuda="Fica no log da plataforma e do escritório." />
                      </FormAcao>
                    </details>
                  ) : (
                    <FormAcao acao={reativarEscritorio} rotulo="Reativar escritório" rotuloAcessivel={`Reativar escritório ${e.nome}`} rotuloPendente="Reativando…" variante="outline" tamanho="sm">
                      <input type="hidden" name="escritorio" value={e.escritorio_id} />
                    </FormAcao>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Secao>

      <Secao id="novo" titulo="Criar escritório" descricao="O primeiro Administrador recebe um convite por e-mail, válido por 7 dias.">
        <FormAcao acao={criarEscritorio} rotulo="Criar e convidar" rotuloPendente="Criando…" limparAoConcluir>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo rotulo="Nome do escritório" name="nome" required minLength={2} maxLength={120} />
            <Campo rotulo="E-mail do primeiro Administrador" name="email" type="email" required autoComplete="off" />
          </div>
        </FormAcao>
      </Secao>
    </div>
  );
}
