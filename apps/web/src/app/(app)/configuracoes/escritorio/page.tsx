import type { Metadata } from 'next';
import { Campo, Marcavel, Selecao } from '@/components/campos';
import { FormAcao } from '@/components/form-acao';
import { CabecalhoPagina, Secao, SoLeitura, Vazio } from '@/components/pagina';
import { FUSOS_DO_BRASIL, cnpj, dataCivil } from '@/lib/formato';
import { exigirEscritorio, pode } from '@/lib/sessao';
import { adicionarFeriado, removerFeriado, salvarDadosDoEscritorio, salvarPreferencias } from '../acoes';

export const metadata: Metadata = { title: 'Escritório' };

interface Dados {
  nome_exibicao: string | null;
  razao_social: string | null;
  cnpj: string | null;
  telefone: string | null;
  email: string | null;
  endereco: string | null;
  site: string | null;
}

interface Feriado {
  id: string;
  data: string;
  nome: string;
  recorrente: boolean;
  filial_id: string | null;
}

/** F7: dados do escritório e preferências. */
export default async function PaginaEscritorio() {
  const { supabase, contexto } = await exigirEscritorio();
  const id = contexto.escritorio.id;
  const [dados, preferencias, feriados, filiais] = await Promise.all([
    supabase.from('escritorio_dados').select('*').eq('escritorio_id', id).maybeSingle(),
    supabase.from('escritorio_preferencias').select('fuso').eq('escritorio_id', id).maybeSingle(),
    supabase.from('feriados_locais').select('id, data, nome, recorrente, filial_id').eq('escritorio_id', id).order('data'),
    supabase.from('filiais').select('id, nome, estado').eq('escritorio_id', id).order('nome'),
  ]);
  const d = (dados.data ?? {}) as Partial<Dados>;
  const fuso = (preferencias.data?.fuso as string | undefined) ?? 'America/Sao_Paulo';
  const listaFiliais = (filiais.data ?? []) as { id: string; nome: string; estado: string }[];
  const nomeFilial = new Map(listaFiliais.map((f) => [f.id, f.nome]));
  const podeDados = pode(contexto, 'escritorio.dados.editar');
  const podePreferencias = pode(contexto, 'escritorio.preferencias.editar');

  const campos: { nome: keyof Dados; rotulo: string; tipo?: string; valor: string; ajuda?: string; largo?: boolean }[] = [
    { nome: 'nome_exibicao', rotulo: 'Nome de exibição', valor: d.nome_exibicao ?? '', ajuda: 'Como o escritório aparece nos documentos e mensagens.' },
    { nome: 'razao_social', rotulo: 'Razão social', valor: d.razao_social ?? '' },
    { nome: 'cnpj', rotulo: 'CNPJ', valor: cnpj(d.cnpj), ajuda: '14 dígitos. Pontos e barras são opcionais.' },
    { nome: 'telefone', rotulo: 'Telefone', tipo: 'tel', valor: d.telefone ?? '' },
    { nome: 'email', rotulo: 'E-mail', tipo: 'email', valor: d.email ?? '' },
    { nome: 'site', rotulo: 'Site', tipo: 'url', valor: d.site ?? '' },
    { nome: 'endereco', rotulo: 'Endereço', valor: d.endereco ?? '', largo: true },
  ];

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] max-w-4xl gap-6">
      <CabecalhoPagina trilha="Configurações" titulo={contexto.escritorio.nome}>
        Campo vazio aparece como marcador nos documentos, por exemplo [TELEFONE DO ESCRITÓRIO]. Nada é inventado.
      </CabecalhoPagina>

      <Secao id="dados" titulo="Dados do escritório">
        {!podeDados ? <SoLeitura>Você pode consultar estes dados. Para alterar, é preciso ser Administrador ou Advogado responsável.</SoLeitura> : null}
        <FormAcao acao={salvarDadosDoEscritorio} rotulo="Salvar dados" rotuloPendente="Salvando…" semBotao={!podeDados}>
          <fieldset className="grid gap-4 sm:grid-cols-2">
            <legend className="sr-only">Dados do escritório</legend>
            {campos.map((c) => (
              <Campo
                key={c.nome}
                rotulo={c.rotulo}
                name={c.nome}
                type={c.tipo ?? 'text'}
                defaultValue={c.valor}
                ajuda={c.ajuda}
                className={c.largo ? 'sm:col-span-2' : undefined}
                inputMode={c.nome === 'cnpj' ? 'numeric' : undefined}
                readOnly={!podeDados}
              />
            ))}
          </fieldset>
        </FormAcao>
      </Secao>

      <Secao id="preferencias" titulo="Fuso horário" descricao="Prazos e horários do escritório são mostrados neste fuso.">
        <FormAcao acao={salvarPreferencias} rotulo="Salvar fuso" rotuloPendente="Salvando…" semBotao={!podePreferencias}>
          <Selecao rotulo="Fuso do escritório" name="fuso" defaultValue={fuso} disabled={!podePreferencias} className="max-w-md">
            {FUSOS_DO_BRASIL.some((f) => f.valor === fuso) ? null : <option value={fuso}>{fuso}</option>}
            {FUSOS_DO_BRASIL.map((f) => (
              <option key={f.valor} value={f.valor}>
                {f.rotulo}
              </option>
            ))}
          </Selecao>
        </FormAcao>
      </Secao>

      <Secao
        id="feriados"
        titulo="Feriados locais"
        descricao="Feriados do município ou do estado, do escritório inteiro ou de uma filial. Os nacionais já são considerados."
      >
        {(feriados.data ?? []).length === 0 ? (
          <Vazio>Nenhum feriado local cadastrado.</Vazio>
        ) : (
          <ul className="mb-6 divide-y divide-border rounded-md border border-border">
            {((feriados.data ?? []) as Feriado[]).map((f) => (
              <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5 text-sm">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="tabular font-medium">{f.recorrente ? dataCivil(f.data).slice(0, 5) : dataCivil(f.data)}</span>
                  <span>{f.nome}</span>
                  <span className="text-[12px] text-muted-foreground">
                    {f.filial_id ? `Filial ${nomeFilial.get(f.filial_id) ?? ''}` : 'Escritório inteiro'}
                    {f.recorrente ? ' · todo ano' : ''}
                  </span>
                </div>
                {podePreferencias ? (
                  <FormAcao acao={removerFeriado} rotulo="Remover" rotuloAcessivel={`Remover feriado ${f.nome}`} rotuloPendente="Removendo…" variante="ghost" tamanho="sm">
                    <input type="hidden" name="feriado" value={f.id} />
                  </FormAcao>
                ) : null}
              </li>
            ))}
          </ul>
        )}

        {podePreferencias ? (
          <FormAcao acao={adicionarFeriado} rotulo="Adicionar feriado" rotuloPendente="Adicionando…" limparAoConcluir variante="outline">
            <div className="grid gap-4 sm:grid-cols-[10rem_1fr_14rem]">
              <Campo rotulo="Data" name="data" type="date" required />
              <Campo rotulo="Nome" name="nome" required maxLength={120} placeholder="Aniversário da cidade" />
              <Selecao rotulo="Vale para" name="filial" defaultValue="">
                <option value="">Escritório inteiro</option>
                {listaFiliais
                  .filter((f) => f.estado === 'ativa')
                  .map((f) => (
                    <option key={f.id} value={f.id}>
                      Filial {f.nome}
                    </option>
                  ))}
              </Selecao>
            </div>
            <Marcavel name="recorrente" rotulo="Repete todo ano na mesma data" />
          </FormAcao>
        ) : null}
      </Secao>

      <p className="text-[12px] text-muted-foreground">Fuso atual: {fuso}.</p>
    </div>
  );
}
