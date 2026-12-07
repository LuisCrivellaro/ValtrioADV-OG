import type { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '@valtrio/ui/components/button';
import { redefinirSenha } from '@/app/(acesso)/acoes';
import { Campo, Selecao } from '@/components/campos';
import { Carimbo } from '@/components/carimbo';
import { FormAcao } from '@/components/form-acao';
import { GerarCodigos } from '@/components/gerar-codigos';
import { CabecalhoPagina, Secao, Vazio } from '@/components/pagina';
import { UFS, nomesDosPapeis } from '@/lib/formato';
import { exigirSegundoFator } from '@/lib/sessao';
import { adicionarInscricaoOab, encerrarOutrasSessoes, removerInscricaoOab, salvarNome } from './acoes';

export const metadata: Metadata = { title: 'Minha conta' };

interface Inscricao {
  id: string;
  uf: string;
  numero: string;
  tipo: 'principal' | 'suplementar';
}

interface Vinculo {
  escritorio_id: string;
  nome: string;
  estado: 'ativo' | 'suspenso';
  atual: boolean;
}

/** F8. A pessoa vê os próprios vínculos, mas não altera os próprios papéis. */
export default async function MinhaConta() {
  const { supabase, contexto } = await exigirSegundoFator('/conta');
  const [inscricoes, restantes, vinculos] = await Promise.all([
    supabase.from('inscricoes_oab').select('id, uf, numero, tipo').eq('conta_id', contexto.conta.id).order('tipo').order('uf'),
    supabase.rpc('codigos_recuperacao_restantes'),
    supabase.rpc('meus_escritorios'),
  ]);
  const codigosRestantes = (restantes.data as number | null) ?? 0;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] max-w-3xl gap-6">
      <CabecalhoPagina trilha="Você" titulo="Minha conta">
        {contexto.conta.email}
      </CabecalhoPagina>

      <Secao id="nome" titulo="Nome">
        <FormAcao acao={salvarNome} rotulo="Salvar nome" rotuloPendente="Salvando…">
          <Campo rotulo="Nome completo" name="nome" defaultValue={contexto.conta.nome} required minLength={2} maxLength={120} autoComplete="name" className="max-w-md" />
        </FormAcao>
      </Secao>

      <Secao id="oab" titulo="Inscrições na OAB" descricao="Usadas para identificar o advogado nas peças. Quem não é advogado pode deixar em branco.">
        {(inscricoes.data ?? []).length === 0 ? (
          <Vazio>Nenhuma inscrição cadastrada.</Vazio>
        ) : (
          <ul className="mb-6 divide-y divide-border rounded-md border border-border">
            {((inscricoes.data ?? []) as Inscricao[]).map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 text-sm">
                <span>
                  <span className="tabular font-medium">
                    OAB/{i.uf} {i.numero}
                  </span>
                  <span className="ml-2 text-[12px] text-muted-foreground">{i.tipo === 'principal' ? 'Principal' : 'Suplementar'}</span>
                </span>
                <FormAcao acao={removerInscricaoOab} rotulo="Remover" rotuloAcessivel={`Remover inscrição OAB/${i.uf} ${i.numero}`} rotuloPendente="Removendo…" variante="ghost" tamanho="sm">
                  <input type="hidden" name="inscricao" value={i.id} />
                </FormAcao>
              </li>
            ))}
          </ul>
        )}
        <FormAcao acao={adicionarInscricaoOab} rotulo="Adicionar inscrição" rotuloPendente="Adicionando…" variante="outline" limparAoConcluir>
          <div className="grid gap-4 sm:grid-cols-[6rem_1fr_10rem]">
            <Selecao rotulo="UF" name="uf" required defaultValue="">
              <option value="" disabled>
                UF
              </option>
              {UFS.map((uf) => (
                <option key={uf} value={uf}>
                  {uf}
                </option>
              ))}
            </Selecao>
            <Campo rotulo="Número" name="numero" required maxLength={12} pattern="[0-9A-Za-z.\-]{1,12}" inputMode="numeric" />
            <Selecao rotulo="Tipo" name="tipo" defaultValue="principal">
              <option value="principal">Principal</option>
              <option value="suplementar">Suplementar</option>
            </Selecao>
          </div>
        </FormAcao>
      </Secao>

      <Secao id="senha" titulo="Senha">
        <FormAcao acao={redefinirSenha} rotulo="Trocar senha" rotuloPendente="Salvando…" limparAoConcluir>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo rotulo="Nova senha" name="senha" type="password" autoComplete="new-password" required minLength={10} ajuda="Pelo menos 10 caracteres, com letras e números." />
            <Campo rotulo="Repita a nova senha" name="confirmacao" type="password" autoComplete="new-password" required minLength={10} />
          </div>
        </FormAcao>
      </Secao>

      <Secao id="autenticador" titulo="Autenticador e códigos de recuperação">
        <div className="grid gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">Trocou de celular? Cadastre o aplicativo novo. O código do atual é pedido para confirmar.</p>
            <Button asChild variant="outline">
              <Link href="/conta/autenticador" prefetch={false}>
                Trocar autenticador
              </Link>
            </Button>
          </div>
          <div className="grid gap-3 border-t border-border pt-5">
            <p className="flex flex-wrap items-center gap-2 text-sm">
              Códigos de recuperação disponíveis: <span className="tabular font-medium">{codigosRestantes} de 10</span>
              {codigosRestantes <= 3 ? <Carimbo tom="alerta">Poucos códigos</Carimbo> : null}
            </p>
            <GerarCodigos proximo="/conta" substitui={codigosRestantes > 0} rotulo="Gerar códigos novos" />
          </div>
        </div>
      </Secao>

      <Secao id="sessoes" titulo="Sessões" descricao="Encerra o acesso em outros navegadores e aparelhos. Esta sessão continua aberta.">
        <FormAcao acao={encerrarOutrasSessoes} rotulo="Encerrar outras sessões" rotuloPendente="Encerrando…" variante="outline" />
      </Secao>

      <Secao id="escritorios" titulo="Escritórios" descricao="Seus papéis são definidos pelo Administrador de cada escritório.">
        {(vinculos.data ?? []).length === 0 ? (
          <Vazio>Sua conta não tem acesso ativo a nenhum escritório.</Vazio>
        ) : (
          <ul className="divide-y divide-border">
            {((vinculos.data ?? []) as Vinculo[]).map((v) => (
              <li key={v.escritorio_id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm">
                <div className="grid gap-0.5">
                  <span className="font-medium">{v.nome}</span>
                  {v.atual && contexto.papeis.length ? <span className="text-[12px] text-muted-foreground">{nomesDosPapeis(contexto.papeis)}</span> : null}
                </div>
                <span className="flex gap-2">
                  {v.atual ? <Carimbo tom="confirmado">Atual</Carimbo> : null}
                  {v.estado === 'suspenso' ? <Carimbo tom="recusado">Suspenso</Carimbo> : null}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Secao>
    </div>
  );
}
