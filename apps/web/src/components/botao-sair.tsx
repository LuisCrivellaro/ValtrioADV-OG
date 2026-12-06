import { LogOut } from 'lucide-react';
import { Button } from '@valtrio/ui/components/button';
import { sair } from '@/app/(acesso)/acoes';

/** Sai da conta neste navegador. `proximo` leva de volta a uma página depois de entrar de novo. */
export function BotaoSair({ proximo, rotulo = 'Sair', variante = 'ghost', className }: { proximo?: string; rotulo?: string; variante?: 'ghost' | 'outline' | 'default'; className?: string }) {
  return (
    <form action={sair} className={className}>
      {proximo ? <input type="hidden" name="proximo" value={proximo} /> : null}
      <Button type="submit" variant={variante} size="sm">
        <LogOut aria-hidden className="size-4" />
        {rotulo}
      </Button>
    </form>
  );
}
