'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@valtrio/ui/lib/utils';

export interface ItemMenu {
  href: string;
  rotulo: string;
}

export interface GrupoMenu {
  titulo: string;
  itens: ItemMenu[];
}

/** Menu lateral. A página atual é marcada com `aria-current` e um traço, não só por cor. */
export function Navegacao({ grupos }: { grupos: GrupoMenu[] }) {
  const caminho = usePathname();
  return (
    <nav aria-label="Principal" className="grid gap-5">
      {grupos.map((g) => (
        <div key={g.titulo} className="grid gap-1">
          <p className="px-2 text-[12px] font-medium uppercase tracking-[0.08em] text-muted-foreground">{g.titulo}</p>
          <ul className="grid gap-0.5">
            {g.itens.map((i) => {
              const atual = caminho === i.href || caminho.startsWith(`${i.href}/`);
              return (
                <li key={i.href}>
                  <Link
                    href={i.href}
                    aria-current={atual ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-2 rounded-md border-l-2 px-2 py-1.5 text-sm transition-colors',
                      atual
                        ? 'border-destaque-texto bg-secondary font-medium text-foreground'
                        : 'border-transparent text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
                    )}
                  >
                    {i.rotulo}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
