import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Campo } from '@/components/campos';
import { Carimbo } from '@/components/carimbo';
import { FormAcao } from '@/components/form-acao';
import { CabecalhoPagina, Secao, Vazio } from '@/components/pagina';
import type { Filial } from '@/lib/equipe';
import { exigirEscritorio, pode } from '@/lib/sessao';
import { arquivarFilial, criarFilial, renomearFilial } from '../acoes';

export const metadata: Metadata = { title: 'Filiais' };

/** F6: criar, renomear e arquivar filiais. */
export default async function PaginaFiliais() {
  const { supabase, contexto } = await exigirEscritorio();
  if (!pode(contexto, 'filiais.gerenciar')) redirect('/configuracoes/escritorio');
  const { data } = await supabase.from('filiais').select('id, nome, estado').eq('escritorio_id', contexto.escritorio.id).order('estado').order('nome');
  const filiais = (data ?? []) as Filial[];

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] max-w-3xl gap-6">
      <CabecalhoPagina trilha="Configurações" titulo="Filiais">
        Filiais são opcionais. Organizam o trabalho e, quando um membro é restrito, limitam o que ele vê.
      </CabecalhoPagina>

      <Secao id="lista" titulo="Filiais do escritório" descricao="Filial arquivada some das escolhas novas, mas continua nos registros antigos.">
        {filiais.length === 0 ? (
          <Vazio>O escritório ainda não tem filiais.</Vazio>
        ) : (
          <ul className="divide-y divide-border">
            {filiais.map((f) => (
              <li key={f.id} className="grid gap-3 py-3 sm:grid-cols-[1fr_auto] sm:items-end">
                {f.estado === 'ativa' ? (
                  <FormAcao acao={renomearFilial} rotulo="Renomear" rotuloAcessivel={`Renomear filial ${f.nome}`} rotuloPendente="Salvando…" variante="outline" tamanho="sm" className="sm:grid-cols-[minmax(0,20rem)_1fr] sm:items-end">
                    <input type="hidden" name="filial" value={f.id} />
                    <Campo rotulo="Nome" aria-label={`Nome da filial ${f.nome}`} name="nome" defaultValue={f.nome} required maxLength={80} />
                  </FormAcao>
                ) : (
                  <div className="flex items-center gap-3 text-sm">
                    <span className="text-muted-foreground">{f.nome}</span>
                    <Carimbo tom="apagado">Arquivada</Carimbo>
                  </div>
                )}
                {f.estado === 'ativa' ? (
                  <FormAcao acao={arquivarFilial} rotulo="Arquivar" rotuloAcessivel={`Arquivar filial ${f.nome}`} rotuloPendente="Arquivando…" variante="ghost" tamanho="sm">
                    <input type="hidden" name="filial" value={f.id} />
                  </FormAcao>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Secao>

      <Secao id="nova" titulo="Nova filial">
        <FormAcao acao={criarFilial} rotulo="Criar filial" rotuloPendente="Criando…" limparAoConcluir>
          <Campo rotulo="Nome" aria-label="Nome da nova filial" name="nome" required maxLength={80} placeholder="Centro" className="max-w-sm" />
        </FormAcao>
      </Secao>
    </div>
  );
}
