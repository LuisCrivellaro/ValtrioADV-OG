import { cn } from '@valtrio/ui/lib/utils';

/** Cabeçalho de página do produto. */
export function CabecalhoPagina({ trilha, titulo, children, acoes }: { trilha?: string; titulo: string; children?: React.ReactNode; acoes?: React.ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="grid max-w-2xl gap-1.5">
        {trilha ? <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-muted-foreground">{trilha}</p> : null}
        <h1 className="text-2xl font-semibold tracking-[-0.015em]">{titulo}</h1>
        {children ? <p className="text-sm text-muted-foreground">{children}</p> : null}
      </div>
      {acoes}
    </header>
  );
}

/** Bloco de conteúdo com título. */
export function Secao({
  titulo,
  descricao,
  children,
  className,
  acoes,
  id,
}: {
  titulo: string;
  descricao?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  acoes?: React.ReactNode;
  id?: string;
}) {
  return (
    <section aria-labelledby={id ? `${id}-titulo` : undefined} className={cn('rounded-lg border border-border bg-card', className)}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
        <div className="grid gap-1">
          <h2 id={id ? `${id}-titulo` : undefined} className="text-base font-semibold">
            {titulo}
          </h2>
          {descricao ? <p className="text-[13px] text-muted-foreground">{descricao}</p> : null}
        </div>
        {acoes}
      </div>
      <div className="px-5 py-5">{children}</div>
    </section>
  );
}

/** Aviso de que a pessoa só pode ler (a permissão é conferida no servidor de qualquer forma). */
export function SoLeitura({ children }: { children: React.ReactNode }) {
  return <p className="mb-4 rounded-md border border-border bg-background px-3 py-2 text-[13px] text-muted-foreground">{children}</p>;
}

export function Vazio({ children }: { children: React.ReactNode }) {
  return <p className="py-6 text-center text-sm text-muted-foreground">{children}</p>;
}
