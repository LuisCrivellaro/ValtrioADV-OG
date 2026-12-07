import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { PAPEIS, PAPEL_INFO, type Papel } from '@valtrio/dominio';
import { Campo, Grupo, Marcavel } from '@/components/campos';
import { Carimbo } from '@/components/carimbo';
import { FormAcao } from '@/components/form-acao';
import { CabecalhoPagina, Secao, Vazio } from '@/components/pagina';
import { carregarEquipe } from '@/lib/equipe';
import { dataHora, nomesDosPapeis } from '@/lib/formato';
import { exigirEscritorio, pode } from '@/lib/sessao';
import { convidar, reenviarConvite, revogarConvite } from '../acoes';

export const metadata: Metadata = { title: 'Equipe' };

interface Convite {
  id: string;
  email: string;
  papeis: Papel[];
  expira_em: string;
  criado_em: string;
}

/** F5: equipe e convites. As ações aparecem conforme a permissão; o banco confere de novo. */
export default async function PaginaEquipe() {
  const { supabase, contexto } = await exigirEscritorio();
  if (!pode(contexto, 'equipe.ver')) redirect('/configuracoes/escritorio');
  const escritorio = contexto.escritorio.id;
  const { membros, filiais } = await carregarEquipe(supabase, escritorio);
  const podeConvidar = pode(contexto, 'equipe.convidar');
  const podeGerenciar = (['equipe.papeis.alterar', 'equipe.filiais.alterar', 'equipe.desativar', 'equipe.segundo_fator.redefinir'] as const).some((p) => pode(contexto, p));

  const { data: dadosConvites } = podeConvidar
    ? await supabase
        .from('convites')
        .select('id, email, papeis, expira_em, criado_em')
        .eq('escritorio_id', escritorio)
        .is('aceito_em', null)
        .is('revogado_em', null)
        .order('criado_em', { ascending: false })
    : { data: [] };
  const convites = (dadosConvites ?? []) as Convite[];
  const { data: preferencias } = await supabase.from('escritorio_preferencias').select('fuso').eq('escritorio_id', escritorio).maybeSingle();
  const fuso = (preferencias?.fuso as string | undefined) ?? 'America/Sao_Paulo';
  const nomeFilial = new Map(filiais.map((f) => [f.id, f.nome]));
  const filiaisAtivas = filiais.filter((f) => f.estado === 'ativa');
  const agora = Date.now();

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] max-w-5xl gap-6">
      <CabecalhoPagina trilha="Configurações" titulo="Equipe">
        Quem trabalha em {contexto.escritorio.nome} e com quais papéis. Só papéis jurídicos aprovam peças.
      </CabecalhoPagina>

      <Secao id="membros" titulo="Membros" descricao={`${membros.filter((m) => m.estado === 'ativo').length} com acesso ativo`}>
        {membros.length === 0 ? (
          <Vazio>Nenhum membro.</Vazio>
        ) : (
          <ul className="divide-y divide-border">
            <li aria-hidden className="hidden gap-4 pb-2 text-[12px] font-medium uppercase tracking-[0.06em] text-muted-foreground md:grid md:grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_minmax(0,1fr)_7.5rem_6rem]">
              <span>Pessoa</span>
              <span>Papéis</span>
              <span>Filiais</span>
              <span>Acesso</span>
              <span />
            </li>
            {membros.map((m) => {
              const voce = m.conta_id === contexto.conta.id;
              return (
                <li key={m.vinculo_id} className="grid gap-2 py-3 text-sm md:grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_minmax(0,1fr)_7.5rem_6rem] md:items-center md:gap-4">
                  <div className="grid min-w-0 gap-0.5">
                    <span className="font-medium">
                      {m.nome || 'Sem nome'}
                      {voce ? <span className="ml-1.5 text-[12px] font-normal text-muted-foreground">(você)</span> : null}
                    </span>
                    {m.email ? <span className="[overflow-wrap:anywhere] text-[12px] text-muted-foreground">{m.email}</span> : null}
                  </div>
                  <span>
                    <span className="text-[12px] text-muted-foreground md:sr-only">Papéis: </span>
                    {nomesDosPapeis(m.papeis) || '—'}
                  </span>
                  <span className="text-muted-foreground">
                    <span className="text-[12px] md:sr-only">Filiais: </span>
                    {m.filiais.length ? m.filiais.map((f) => nomeFilial.get(f) ?? '?').join(', ') : 'Todas'}
                    {m.restrito_a_filiais ? <span className="block text-[12px]">Restrito às filiais</span> : null}
                  </span>
                  <span>{m.estado === 'ativo' ? <Carimbo tom="confirmado">Ativo</Carimbo> : <Carimbo tom="apagado">Desativado</Carimbo>}</span>
                  <span className="md:text-right">
                    {podeGerenciar && !voce ? (
                      <Link
                        href={`/configuracoes/equipe/${m.vinculo_id}`}
                        className="inline-flex items-center gap-0.5 text-destaque-texto underline-offset-4 hover:underline"
                        aria-label={`Gerenciar ${m.nome || 'membro'}`}
                      >
                        Gerenciar
                        <ChevronRight aria-hidden className="size-3.5" />
                      </Link>
                    ) : null}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Secao>

      {podeConvidar ? (
        <>
          <Secao id="convites" titulo="Convites pendentes" descricao="Cada convite vale 7 dias e só pode ser usado uma vez. Reenviar gera um link novo e invalida o anterior.">
            {convites.length === 0 ? (
              <Vazio>Nenhum convite pendente.</Vazio>
            ) : (
              <ul className="divide-y divide-border">
                {convites.map((c) => {
                  const vencido = new Date(c.expira_em).getTime() <= agora;
                  return (
                    <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                      <div className="grid min-w-0 gap-1">
                        <span className="[overflow-wrap:anywhere] font-medium">{c.email}</span>
                        <span className="text-[12px] text-muted-foreground">
                          {nomesDosPapeis(c.papeis)} · {vencido ? 'venceu' : 'vence'} em <span className="tabular">{dataHora(c.expira_em, fuso)}</span>
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {vencido ? <Carimbo tom="alerta">Vencido</Carimbo> : <Carimbo tom="aguardando">Aguardando</Carimbo>}
                        <FormAcao acao={reenviarConvite} rotulo="Reenviar" rotuloAcessivel={`Reenviar convite para ${c.email}`} rotuloPendente="Reenviando…" variante="outline" tamanho="sm">
                          <input type="hidden" name="convite" value={c.id} />
                        </FormAcao>
                        <FormAcao acao={revogarConvite} rotulo="Cancelar convite" rotuloAcessivel={`Cancelar convite para ${c.email}`} rotuloPendente="Cancelando…" variante="ghost" tamanho="sm">
                          <input type="hidden" name="convite" value={c.id} />
                        </FormAcao>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Secao>

          <Secao id="convidar" titulo="Convidar pessoa" descricao="A pessoa recebe um link por e-mail, cria a senha e configura o autenticador.">
            <FormAcao acao={convidar} rotulo="Enviar convite" rotuloPendente="Enviando…" limparAoConcluir>
              <Campo rotulo="E-mail" name="email" type="email" required autoComplete="off" className="max-w-md" />
              <Grupo legenda="Papéis (ao menos um)">
                <div className="grid gap-2 sm:grid-cols-2">
                  {PAPEIS.map((p) => (
                    <Marcavel key={p} name="papeis" value={p} rotulo={PAPEL_INFO[p].nome} ajuda={PAPEL_INFO[p].juridico ? 'Papel jurídico: aprova peças' : undefined} />
                  ))}
                </div>
              </Grupo>
              {filiaisAtivas.length ? (
                <Grupo legenda="Filiais (opcional)">
                  <div className="grid gap-2 sm:grid-cols-2">
                    {filiaisAtivas.map((f) => (
                      <Marcavel key={f.id} name="filiais" value={f.id} rotulo={f.nome} />
                    ))}
                  </div>
                  <Marcavel name="restrito" rotulo="Restringir a visão às filiais marcadas" ajuda="Desmarcado, as filiais só organizam. A filial nunca amplia o acesso do papel." className="mt-1" />
                </Grupo>
              ) : null}
            </FormAcao>
          </Secao>
        </>
      ) : null}
    </div>
  );
}
