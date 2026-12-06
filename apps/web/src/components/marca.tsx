import { cn } from '@valtrio/ui/lib/utils';

/** Marca textual provisória do produto (a tipografia definitiva ainda está pendente). */
export function Marca({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-baseline gap-1.5 font-semibold tracking-[-0.01em] text-foreground', className)}>
      <span aria-hidden className="inline-block size-2.5 translate-y-[1px] rotate-45 rounded-[2px] bg-destaque-texto" />
      Valtrio <span className="text-destaque-texto">ADV</span>
    </span>
  );
}
