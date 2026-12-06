import { Archive, Ban, Check, Clock, TriangleAlert } from 'lucide-react';
import { cn } from '@valtrio/ui/lib/utils';

/**
 * Carimbo: a assinatura visual do Valtrio para estados de decisão (decisão 0005).
 * Sempre texto e ícone; a cor só reforça (CLAUDE.md, seção 9).
 */
export type TomCarimbo = 'confirmado' | 'aguardando' | 'alerta' | 'apagado' | 'recusado';

const ESTILO: Record<TomCarimbo, { classe: string; Icone: typeof Check }> = {
  confirmado: { classe: 'border-destaque-texto/70 text-destaque-texto', Icone: Check },
  aguardando: { classe: 'border-linha-forte text-muted-foreground', Icone: Clock },
  alerta: { classe: 'border-alerta/70 text-alerta', Icone: TriangleAlert },
  recusado: { classe: 'border-alerta/70 text-alerta', Icone: Ban },
  apagado: { classe: 'border-border text-muted-foreground', Icone: Archive },
};

export function Carimbo({ tom, children, className }: { tom: TomCarimbo; children: React.ReactNode; className?: string }) {
  const { classe, Icone } = ESTILO[tom];
  return (
    <span
      className={cn(
        'inline-flex -rotate-1 items-center gap-1 rounded-sm border-[1.5px] border-double px-1.5 py-0.5 text-[12px] font-semibold uppercase leading-none tracking-[0.06em]',
        classe,
        className,
      )}
    >
      <Icone aria-hidden className="size-3" strokeWidth={2.5} />
      {children}
    </span>
  );
}
