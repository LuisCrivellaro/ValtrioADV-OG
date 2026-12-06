import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { Papel } from '@valtrio/dominio';
import { Button } from '@valtrio/ui/components/button';
import { Campo, Selecao } from '@/components/campos';
import { Carimbo } from '@/components/carimbo';
import { CabecalhoPagina, Secao, Vazio } from '@/components/pagina';
import { ACOES, diaSeguinte, inicioDoDia, nomeDaAcao } from '@/lib/auditoria';
import { carregarEquipe } from '@/lib/equipe';
import { dataHora, nomesDosPapeis } from '@/lib/formato';
import { exigirEscritorio, pode } from '@/lib/sessao';

export const metadata: Metadata = { title: 'Log de auditoria' };

const POR_PAGINA = 50;

interface Evento {
  id: number;
  momento: string;
  conta_id: string | null;
  papeis: Papel[];
  origem: 'escritorio' | 'plataforma' | 'sistema';
  acao: string;
  alvo_tipo: string | null;
  resultado: 'concluido' | 'negado' | 'falhou';
  detalhe: Record<string, unknown>;
  conta: { nome: string } | null;
}

interface Filtros {
  de?: string;
  ate?: string;
  conta?: string;
  acao?: string;
  resultado?: string;
  pagina?: string;
}

const RESULTADO = {
  concluido: { tom: 'confirmado', texto: 'Concluído' },
  negado: { tom: 'recusado', texto: 'Negado' },
  falhou: { tom: 'alerta', texto: 'Falhou' },
} as const;

/** Detalhe seguro: o banco nunca grava senha, token ou conteúdo sigiloso (seção 8). */
function resumoDoDetalhe(detalhe: Record<string, unknown>): string {
  return Object.entries(detalhe)
    .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v)}`)
    .join(' · ');
}

/** Log do escritório para quem tem `auditoria.ver`. A restrição por filial não esconde eventos. */
export default async function PaginaAuditoria({ searchParams }: { searchParams: Promise<Filtros> }) {
  const { supabase, contexto } = await exigirEscritorio();
  if (!pode(contexto, 'auditoria.ver')) redirect('/configuracoes/escritorio');
  const filtros = await searchParams;
  const escritorio = contexto.escritorio.id;
  const pagina = Math.max(1, Number.parseInt(filtros.pagina ?? '1', 10) || 1);

  const { data: preferencias } = await supabase.from('escritorio_preferencias').select('fuso').eq('escritorio_id', escritorio).maybeSingle();
  const fuso = (preferencias?.fuso as string | undefined) ?? 'America/Sao_Paulo';

  let consulta = supabase
    .from('eventos_auditoria')
    .select('id, momento, conta_id, papeis, origem, acao, alvo_tipo, resultado, detalhe, conta:contas(nome)')
    .eq('escritorio_id', escritorio)
    .order('momento', { ascending: false })
    .order('id', { ascending: false })
    .range((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA); // um a mais, para saber se há próxima página

  const de = filtros.de ? inicioDoDia(filtros.de, fuso) : null;
  const ate = filtros.ate ? inicioDoDia(diaSeguinte(filtros.ate), fuso) : null;
  if (de) consulta = consulta.gte('momento', de);
  if (ate) consulta = consulta.lt('momento', ate);
  if (filtros.conta) consulta = consulta.eq('conta_id', filtros.conta);
  if (filtros.acao) consulta = consulta.eq('acao', filtros.acao);
  if (filtros.resultado && filtros.resultado in RESULTADO) consulta = consulta.eq('resultado', filtros.resultado);

  const [{ data, error }, { membros }] = await Promise.all([consulta, carregarEquipe(supabase, escritorio)]);
  const eventos = ((data ?? []) as unknown as Evento[]).slice(0, POR_PAGINA);
  const temMais = (data ?? []).length > POR_PAGINA;

  const params = (p: number) => {
    const q = new URLSearchParams(Object.entries({ ...filtros, pagina: String(p) }).filter(([, v]) => v) as [string, string][]);
    return `?${q.toString()}`;
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] max-w-6xl gap-6">
      <CabecalhoPagina trilha="Configurações" titulo="Log de auditoria">
        Ações sensíveis do escritório: quem fez, com quais papéis, o quê e com qual resultado. Os eventos não podem ser alterados nem
        apagados. Horários no fuso do escritório.
      </CabecalhoPagina>

      <Secao id="filtros" titulo="Filtros">
        <form method="get" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[9.5rem_9.5rem_minmax(0,1fr)_minmax(0,1fr)_9rem_auto] xl:items-end">
          <Campo rotulo="De" name="de" type="date" defaultValue={filtros.de} />
          <Campo rotulo="Até" name="ate" type="date" defaultValue={filtros.ate} />
          <Selecao rotulo="Pessoa" name="conta" defaultValue={filtros.conta ?? ''}>
            <option value="">Todas</option>
            {membros.map((m) => (
              <option key={m.conta_id} value={m.conta_id}>
                {m.nome || m.email || 'Sem nome'}
              </option>
            ))}
          </Selecao>
          <Selecao rotulo="Ação" name="acao" defaultValue={filtros.acao ?? ''}>
            <option value="">Todas</option>
            {Object.entries(ACOES).map(([codigo, nome]) => (
              <option key={codigo} value={codigo}>
                {nome}
              </option>
            ))}
          </Selecao>
          <Selecao rotulo="Resultado" name="resultado" defaultValue={filtros.resultado ?? ''}>
            <option value="">Todos</option>
            {Object.entries(RESULTADO).map(([v, r]) => (
              <option key={v} value={v}>
                {r.texto}
              </option>
            ))}
          </Selecao>
          <div className="flex gap-2">
            <Button type="submit" variant="outline">
              Filtrar
            </Button>
            <Button asChild variant="ghost">
              <Link href="/configuracoes/auditoria">Limpar</Link>
            </Button>
          </div>
        </form>
      </Secao>

      <Secao id="eventos" titulo="Eventos" descricao={pagina > 1 ? `Página ${pagina}` : undefined}>
        {error ? (
          <p role="alert" className="text-sm text-alerta">
            Não foi possível carregar o log agora.
          </p>
        ) : eventos.length === 0 ? (
          <Vazio>Nenhum evento com esses filtros.</Vazio>
        ) : (
          <ol className="divide-y divide-border">
            {eventos.map((e) => {
              const r = RESULTADO[e.resultado];
              const detalhe = resumoDoDetalhe(e.detalhe ?? {});
              return (
                <li key={e.id} className="grid gap-1.5 py-3 text-sm md:grid-cols-[9rem_minmax(0,1fr)_minmax(0,1.4fr)_7rem] md:gap-4">
                  <time dateTime={e.momento} className="tabular text-muted-foreground">
                    {dataHora(e.momento, fuso)}
                  </time>
                  <div className="grid min-w-0 gap-0.5">
                    <span className="font-medium">
                      {e.origem === 'plataforma' ? 'Plataforma' : e.origem === 'sistema' ? 'Sistema' : (e.conta?.nome ?? 'Pessoa sem acesso atual')}
                    </span>
                    {e.papeis.length ? <span className="text-[12px] text-muted-foreground">{nomesDosPapeis(e.papeis)}</span> : null}
                  </div>
                  <div className="grid min-w-0 gap-0.5">
                    <span>{nomeDaAcao(e.acao)}</span>
                    {detalhe ? <span className="break-words text-[12px] text-muted-foreground">{detalhe}</span> : null}
                  </div>
                  <span>
                    <Carimbo tom={r.tom}>{r.texto}</Carimbo>
                  </span>
                </li>
              );
            })}
          </ol>
        )}
        {pagina > 1 || temMais ? (
          <nav aria-label="Páginas do log" className="mt-4 flex gap-2 border-t border-border pt-4">
            {pagina > 1 ? (
              <Button asChild variant="outline" size="sm">
                <Link href={params(pagina - 1)}>Mais recentes</Link>
              </Button>
            ) : null}
            {temMais ? (
              <Button asChild variant="outline" size="sm">
                <Link href={params(pagina + 1)}>Mais antigos</Link>
              </Button>
            ) : null}
          </nav>
        ) : null}
      </Secao>
    </div>
  );
}
