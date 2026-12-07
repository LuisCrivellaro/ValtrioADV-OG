import Link from 'next/link';
import { ArrowLeftRight, Menu } from 'lucide-react';
import { BotaoSair } from '@/components/botao-sair';
import { Marca } from '@/components/marca';
import { MenuCelular } from '@/components/menu-celular';
import { Navegacao, type GrupoMenu } from '@/components/navegacao';
import { exigirSegundoFator, pode } from '@/lib/sessao';

/**
 * Casca do produto. Na Fase 2 o menu tem só Configurações, Minha conta e, para operadores,
 * a área da plataforma (fundação, seção 9). O menu esconde o que a pessoa não pode usar,
 * mas cada página e ação confere a permissão de novo no servidor (R-PAP-5).
 */
export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const { contexto } = await exigirSegundoFator();

  const grupos: GrupoMenu[] = [];
  if (contexto.escritorio) {
    const itens = [
      { href: '/configuracoes/escritorio', rotulo: 'Escritório' },
      ...(pode(contexto, 'equipe.ver') ? [{ href: '/configuracoes/equipe', rotulo: 'Equipe' }] : []),
      ...(pode(contexto, 'filiais.gerenciar') ? [{ href: '/configuracoes/filiais', rotulo: 'Filiais' }] : []),
      ...(pode(contexto, 'auditoria.ver') ? [{ href: '/configuracoes/auditoria', rotulo: 'Log de auditoria' }] : []),
    ];
    grupos.push({ titulo: 'Configurações', itens });
  }
  grupos.push({ titulo: 'Você', itens: [{ href: '/conta', rotulo: 'Minha conta' }] });
  if (contexto.operador_plataforma) grupos.push({ titulo: 'Plataforma', itens: [{ href: '/plataforma', rotulo: 'Escritórios' }] });

  const escritorio = (
    <div className="grid gap-1">
      <span className="text-[12px] text-muted-foreground">Escritório</span>
      {contexto.escritorio ? (
        <span className="font-medium leading-tight">{contexto.escritorio.nome}</span>
      ) : (
        <span className="text-muted-foreground">Nenhum escolhido</span>
      )}
      <Link
        href="/escolher-escritorio?trocar=1"
        prefetch={false}
        className="inline-flex w-fit items-center gap-1 text-[13px] text-destaque-texto underline-offset-4 hover:underline"
      >
        <ArrowLeftRight aria-hidden className="size-3.5" />
        {contexto.escritorio ? 'Trocar de escritório' : 'Escolher escritório'}
      </Link>
    </div>
  );

  const pessoa = (
    <div className="grid gap-2 border-t border-border pt-4">
      <div className="grid gap-0.5 text-sm">
        <span className="font-medium leading-tight">{contexto.conta.nome || 'Sem nome'}</span>
        <span className="[overflow-wrap:anywhere] text-[12px] text-muted-foreground">{contexto.conta.email}</span>
      </div>
      <BotaoSair className="-ml-2" />
    </div>
  );

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_1fr]">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-card focus:px-3 focus:py-2">
        Pular para o conteúdo
      </a>

      {/* Celular: menu recolhível, sem JavaScript */}
      <header className="sticky top-0 z-40 border-b border-border bg-background md:hidden">
        <MenuCelular>
          <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 [&::-webkit-details-marker]:hidden">
            <Marca />
            <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
              <Menu aria-hidden className="size-4" />
              Menu
            </span>
          </summary>
          <div className="grid max-h-[80dvh] gap-5 overflow-y-auto border-t border-border px-4 py-4">
            {escritorio}
            <Navegacao grupos={grupos} />
            {pessoa}
          </div>
        </MenuCelular>
      </header>

      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 overflow-y-auto border-r border-border bg-card px-3 py-5 md:flex">
        <Marca className="px-2" />
        <div className="px-2">{escritorio}</div>
        <div className="flex-1">
          <Navegacao grupos={grupos} />
        </div>
        <div className="px-2">{pessoa}</div>
      </aside>

      <main id="conteudo" className="min-w-0 px-4 py-6 sm:px-6 md:px-10 md:py-8">
        {children}
      </main>
    </div>
  );
}
