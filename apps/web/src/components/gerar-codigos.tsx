'use client';

import { useActionState, useState } from 'react';
import { Download, TriangleAlert } from 'lucide-react';
import { Button } from '@valtrio/ui/components/button';
import { gerarCodigosDeRecuperacao, type EstadoAutenticador } from '@/app/(acesso)/acoes';
import { MensagemAcao } from '@/components/form-acao';

/**
 * Gera os códigos de recuperação e mostra uma única vez. `substitui` pede confirmação,
 * porque os códigos atuais deixam de valer.
 */
export function GerarCodigos({ proximo, substitui, rotulo }: { proximo: string; substitui: boolean; rotulo: string }) {
  const [estado, executar, pendente] = useActionState<EstadoAutenticador, FormData>(gerarCodigosDeRecuperacao, null);
  if (estado?.ok && estado.codigos) return <CodigosDeRecuperacao codigos={estado.codigos} proximo={proximo} />;
  return (
    <form action={executar} className="grid gap-3">
      {substitui ? (
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="confirmo" required className="mt-0.5 size-4 accent-[var(--destaque)]" />
          Entendo que os códigos atuais deixam de valer.
        </label>
      ) : (
        <input type="hidden" name="confirmo" value="on" />
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant={substitui ? 'outline' : 'default'} disabled={pendente}>
          {pendente ? 'Gerando…' : rotulo}
        </Button>
        <MensagemAcao estado={estado} />
      </div>
    </form>
  );
}

function CodigosDeRecuperacao({ codigos, proximo }: { codigos: string[]; proximo: string }) {
  const [guardei, setGuardei] = useState(false);

  function baixar() {
    const conteudo = ['Valtrio ADV: códigos de recuperação', 'Cada código vale uma vez.', '', ...codigos, ''].join('\n');
    const url = URL.createObjectURL(new Blob([conteudo], { type: 'text/plain;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'valtrio-codigos-de-recuperacao.txt' });
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="grid gap-5">
      <p className="text-sm text-muted-foreground">
        Se perder o celular, cada código abaixo libera uma entrada sem o autenticador. Eles aparecem só agora: guarde num gerenciador
        de senhas ou num lugar seguro.
      </p>
      <ul aria-label="Códigos de recuperação" className="tabular grid grid-cols-2 gap-x-6 gap-y-1.5 rounded-md border border-border bg-background p-4 font-mono text-sm tracking-[0.06em]">
        {codigos.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={baixar}>
          <Download aria-hidden className="size-4" />
          Baixar arquivo .txt
        </Button>
      </div>
      <p className="flex items-start gap-1.5 text-[13px] text-alerta">
        <TriangleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" />
        Ao sair desta tela, os códigos não poderão ser vistos de novo. Você pode gerar outros em Minha conta.
      </p>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-0.5 size-4 accent-[var(--destaque)]" checked={guardei} onChange={(e) => setGuardei(e.target.checked)} />
        Guardei os códigos num lugar seguro.
      </label>
      {guardei ? (
        <Button asChild className="w-fit">
          <a href={proximo}>Continuar</a>
        </Button>
      ) : (
        <Button disabled className="w-fit">
          Continuar
        </Button>
      )}
    </div>
  );
}
