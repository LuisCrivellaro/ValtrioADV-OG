'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Menu recolhível do celular. Continua sendo um `<details>` nativo (funciona sem JavaScript
 * e o leitor de tela anuncia aberto ou fechado); com JavaScript, fecha ao trocar de página
 * e com Esc, devolvendo o foco ao botão do menu.
 */
export function MenuCelular({ children }: { children: React.ReactNode }) {
  const menu = useRef<HTMLDetailsElement>(null);
  const caminho = usePathname();

  useEffect(() => {
    if (menu.current) menu.current.open = false;
  }, [caminho]);

  function teclar(e: React.KeyboardEvent<HTMLDetailsElement>) {
    if (e.key !== 'Escape' || !menu.current?.open) return;
    menu.current.open = false;
    menu.current.querySelector('summary')?.focus();
  }

  return (
    <details ref={menu} className="group" onKeyDown={teclar}>
      {children}
    </details>
  );
}
