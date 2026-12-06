import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PAPEL_INFO, type Papel } from '@valtrio/dominio';
import { Button } from '@valtrio/ui/components/button';
import { BotaoSair } from '@/components/botao-sair';
import { Campo } from '@/components/campos';
import { Carimbo } from '@/components/carimbo';
import { FormAcao } from '@/components/form-acao';
import { TituloAcesso } from '@/components/titulo-acesso';
import { comProximo, destinoDaEtapa, etapaDeEntrada } from '@/lib/sessao';
import { supabaseServidor } from '@/lib/supabase/servidor';
import { aceitarConvite, criarContaPeloConvite } from '../../acoes';

export const metadata: Metadata = { title: 'Convite' };

interface Convite {
  ok: boolean;
  escritorio?: string;
  email?: string;
  papeis?: Papel[];
  situacao?: 'pendente' | 'aceito' | 'revogado' | 'expirado' | 'escritorio_suspenso';
  expira_em?: string;
  conta_existe?: boolean;
}

const INDISPONIVEL: Record<Exclude<NonNullable<Convite['situacao']>, 'pendente'>, { carimbo: string; texto: string }> = {
  aceito: { carimbo: 'Já usado', texto: 'Este convite já foi aceito. Entre com a sua conta.' },
  revogado: { carimbo: 'Cancelado', texto: 'O escritório cancelou este convite. Se for um engano, peça um novo ao Administrador.' },
  expirado: { carimbo: 'Vencido', texto: 'Este convite venceu. Peça um novo ao Administrador do escritório.' },
  escritorio_suspenso: { carimbo: 'Suspenso', texto: 'Este escritório está suspenso no momento.' },
};

/** F2: aceitar convite. */
export default async function PaginaConvite({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const aqui = `/convite/${token}`;
  const supabase = await supabaseServidor();
  const { data } = await supabase.rpc('ver_convite', { p_token: token });
  const convite = (data ?? { ok: false }) as Convite;

  if (!convite.ok || !convite.situacao) {
    return (
      <>
        <TituloAcesso titulo="Convite não encontrado">Confira se o link foi copiado inteiro do e-mail de convite.</TituloAcesso>
        <Link href="/entrar" className="text-sm text-destaque-texto underline-offset-4 hover:underline">
          Ir para a tela de entrada
        </Link>
      </>
    );
  }

  const cabecalho = (
    <div className="mb-6 grid gap-3 rounded-md border border-border bg-background p-4 text-sm">
      <div className="grid gap-0.5">
        <span className="text-[12px] text-muted-foreground">Escritório</span>
        <span className="font-medium">{convite.escritorio}</span>
      </div>
      <div className="grid gap-0.5">
        <span className="text-[12px] text-muted-foreground">E-mail convidado</span>
        <span className="[overflow-wrap:anywhere]">{convite.email}</span>
      </div>
      <div className="grid gap-0.5">
        <span className="text-[12px] text-muted-foreground">Papéis oferecidos</span>
        <span>{(convite.papeis ?? []).map((p) => PAPEL_INFO[p].nome).join(', ')}</span>
      </div>
    </div>
  );

  if (convite.situacao !== 'pendente') {
    const info = INDISPONIVEL[convite.situacao];
    return (
      <>
        <TituloAcesso titulo="Convite indisponível" />
        <Carimbo tom={convite.situacao === 'expirado' ? 'aguardando' : 'recusado'} className="mb-4">
          {info.carimbo}
        </Carimbo>
        {cabecalho}
        <p className="text-sm text-muted-foreground">{info.texto}</p>
      </>
    );
  }

  const { data: usuario } = await supabase.auth.getUser();
  const emailDaSessao = usuario.user?.email?.toLowerCase();

  // Sessão com outra conta: não aceita (F2.5).
  if (emailDaSessao && emailDaSessao !== convite.email) {
    return (
      <>
        <TituloAcesso titulo="Convite para outro e-mail" />
        {cabecalho}
        <p className="mb-5 text-sm text-muted-foreground">
          Você está conectado como <span className="[overflow-wrap:anywhere] text-foreground">{emailDaSessao}</span>. Este convite só pode ser
          aceito pela conta de <span className="[overflow-wrap:anywhere] text-foreground">{convite.email}</span>. Saia e entre com o e-mail
          convidado.
        </p>
        <BotaoSair proximo={aqui} rotulo="Sair e entrar com o e-mail convidado" variante="default" />
      </>
    );
  }

  if (emailDaSessao) {
    const etapa = await etapaDeEntrada(supabase);
    if (etapa !== 'pronto') redirect(destinoDaEtapa(etapa, aqui));
    return (
      <>
        <TituloAcesso titulo="Aceitar convite">Confira os dados e confirme para entrar no escritório.</TituloAcesso>
        {cabecalho}
        <FormAcao acao={aceitarConvite} rotulo="Aceitar convite" rotuloPendente="Aceitando…">
          <input type="hidden" name="token" value={token} />
        </FormAcao>
      </>
    );
  }

  if (convite.conta_existe) {
    return (
      <>
        <TituloAcesso titulo="Aceitar convite">Este e-mail já tem conta no Valtrio ADV. Entre com ela para aceitar.</TituloAcesso>
        {cabecalho}
        <Button asChild>
          <Link href={comProximo('/entrar', aqui)}>Entrar para aceitar</Link>
        </Button>
      </>
    );
  }

  return (
    <>
      <TituloAcesso titulo="Criar sua conta">Depois de criar a senha, você configura o autenticador e entra no escritório.</TituloAcesso>
      {cabecalho}
      <FormAcao acao={criarContaPeloConvite} rotulo="Criar conta" rotuloPendente="Criando…">
        <input type="hidden" name="token" value={token} />
        <input type="hidden" name="email" value={convite.email} autoComplete="username" />
        <Campo rotulo="Nome completo" name="nome" autoComplete="name" required minLength={2} maxLength={120} autoFocus />
        <Campo
          rotulo="Senha"
          name="senha"
          type="password"
          autoComplete="new-password"
          required
          minLength={10}
          ajuda="Pelo menos 10 caracteres, com letras e números."
        />
        <Campo rotulo="Repita a senha" name="confirmacao" type="password" autoComplete="new-password" required minLength={10} />
      </FormAcao>
    </>
  );
}
