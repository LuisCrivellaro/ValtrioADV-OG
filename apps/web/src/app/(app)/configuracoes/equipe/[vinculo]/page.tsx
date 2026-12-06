import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { PAPEIS, PAPEL_INFO } from '@valtrio/dominio';
import { Grupo, Marcavel } from '@/components/campos';
import { Carimbo } from '@/components/carimbo';
import { FormAcao } from '@/components/form-acao';
import { CabecalhoPagina, Secao } from '@/components/pagina';
import { carregarEquipe } from '@/lib/equipe';
import { exigirEscritorio, pode } from '@/lib/sessao';
import { alterarFiliaisDoVinculo, alterarPapeis, desativarVinculo, reativarVinculo, redefinirSegundoFator } from '../../acoes';

export const metadata: Metadata = { title: 'Gerenciar membro' };

/** F5: papéis, filiais, acesso e segundo fator de outra pessoa (R-PAP-1: nunca de si mesmo). */
export default async function GerenciarMembro({ params }: { params: Promise<{ vinculo: string }> }) {
  const { vinculo } = await params;
  const { supabase, contexto } = await exigirEscritorio();
  const { membros, filiais } = await carregarEquipe(supabase, contexto.escritorio.id);
  const m = membros.find((x) => x.vinculo_id === vinculo);
  if (!m) notFound();

  const voce = m.conta_id === contexto.conta.id;
  const ativo = m.estado === 'ativo';
  const filiaisVisiveis = filiais.filter((f) => f.estado === 'ativa' || m.filiais.includes(f.id));

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] max-w-3xl gap-6">
      <Link href="/configuracoes/equipe" className="inline-flex w-fit items-center gap-1 text-sm text-destaque-texto underline-offset-4 hover:underline">
        <ChevronLeft aria-hidden className="size-4" />
        Equipe
      </Link>
      <CabecalhoPagina trilha="Configurações › Equipe" titulo={m.nome || 'Sem nome'} acoes={ativo ? <Carimbo tom="confirmado">Ativo</Carimbo> : <Carimbo tom="apagado">Desativado</Carimbo>}>
        {m.email ?? undefined}
      </CabecalhoPagina>

      {voce ? (
        <p className="rounded-md border border-border bg-card p-4 text-sm text-muted-foreground">
          Ninguém altera os próprios papéis, filiais ou acesso. Peça a outro Administrador.
        </p>
      ) : (
        <>
          {pode(contexto, 'equipe.papeis.alterar') && ativo ? (
            <Secao id="papeis" titulo="Papéis" descricao="A mudança vale no próximo clique da pessoa, sem precisar sair e entrar.">
              <FormAcao acao={alterarPapeis} rotulo="Salvar papéis" rotuloPendente="Salvando…">
                <input type="hidden" name="vinculo" value={m.vinculo_id} />
                <Grupo legenda="Papéis (ao menos um)">
                  <div className="grid gap-2 sm:grid-cols-2">
                    {PAPEIS.map((p) => (
                      <Marcavel
                        key={p}
                        name="papeis"
                        value={p}
                        defaultChecked={m.papeis.includes(p)}
                        rotulo={PAPEL_INFO[p].nome}
                        ajuda={PAPEL_INFO[p].juridico ? 'Papel jurídico: aprova peças' : undefined}
                      />
                    ))}
                  </div>
                </Grupo>
              </FormAcao>
            </Secao>
          ) : null}

          {pode(contexto, 'equipe.filiais.alterar') && ativo ? (
            <Secao id="filiais" titulo="Filiais" descricao="A filial organiza e, se restrita, limita a visão. Nunca amplia o que o papel permite.">
              {filiaisVisiveis.length === 0 ? (
                <p className="text-sm text-muted-foreground">O escritório não tem filiais.</p>
              ) : (
                <FormAcao acao={alterarFiliaisDoVinculo} rotulo="Salvar filiais" rotuloPendente="Salvando…">
                  <input type="hidden" name="vinculo" value={m.vinculo_id} />
                  <Grupo legenda="Filiais da pessoa">
                    <div className="grid gap-2 sm:grid-cols-2">
                      {filiaisVisiveis.map((f) => (
                        <Marcavel
                          key={f.id}
                          name="filiais"
                          value={f.id}
                          defaultChecked={m.filiais.includes(f.id)}
                          rotulo={f.estado === 'arquivada' ? `${f.nome} (arquivada)` : f.nome}
                        />
                      ))}
                    </div>
                  </Grupo>
                  <Marcavel name="restrito" defaultChecked={m.restrito_a_filiais} rotulo="Restringir a visão às filiais marcadas" />
                </FormAcao>
              )}
            </Secao>
          ) : null}

          {pode(contexto, 'equipe.desativar') ? (
            <Secao
              id="acesso"
              titulo="Acesso ao escritório"
              descricao={
                ativo
                  ? 'Desativar encerra o acesso a este escritório na hora. O histórico e a autoria dos registros ficam.'
                  : 'A pessoa não acessa este escritório. Reativar devolve os papéis e filiais que ela tinha.'
              }
            >
              {ativo ? (
                <FormAcao acao={desativarVinculo} rotulo="Desativar acesso" rotuloPendente="Desativando…" variante="destructive">
                  <input type="hidden" name="vinculo" value={m.vinculo_id} />
                </FormAcao>
              ) : (
                <FormAcao acao={reativarVinculo} rotulo="Reativar acesso" rotuloPendente="Reativando…" variante="outline">
                  <input type="hidden" name="vinculo" value={m.vinculo_id} />
                </FormAcao>
              )}
            </Secao>
          ) : null}

          {pode(contexto, 'equipe.segundo_fator.redefinir') && ativo ? (
            <Secao
              id="segundo-fator"
              titulo="Segundo fator"
              descricao="Use quando a pessoa perdeu o autenticador e os códigos de recuperação. Confirme a identidade dela fora do sistema antes."
            >
              <FormAcao acao={redefinirSegundoFator} rotulo="Redefinir segundo fator" rotuloPendente="Redefinindo…" variante="destructive">
                <input type="hidden" name="vinculo" value={m.vinculo_id} />
                <Marcavel name="confirmo" required rotulo="Confirmei a identidade da pessoa. Ela será desconectada e vai configurar um autenticador novo." />
              </FormAcao>
            </Secao>
          ) : null}
        </>
      )}
    </div>
  );
}
