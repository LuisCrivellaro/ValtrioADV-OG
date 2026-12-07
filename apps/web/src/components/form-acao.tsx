'use client';

import { useActionState, useEffect, useRef } from 'react';
import { Check, TriangleAlert } from 'lucide-react';
import { Button } from '@valtrio/ui/components/button';
import { cn } from '@valtrio/ui/lib/utils';
import type { EstadoAcao } from '@/lib/acao';

type Acao = (estado: EstadoAcao, dados: FormData) => Promise<EstadoAcao>;

/**
 * Formulário ligado a uma ação de servidor. Mostra o resultado em texto e ícone, numa
 * região anunciada pelo leitor de tela. Sem JavaScript, o formulário continua funcionando.
 */
export function FormAcao({
  acao,
  rotulo,
  rotuloPendente = 'Enviando…',
  variante = 'default',
  tamanho = 'default',
  limparAoConcluir = false,
  children,
  className,
  rodape,
  semBotao = false,
  rotuloAcessivel,
}: {
  acao: Acao;
  rotulo: string;
  rotuloPendente?: string;
  variante?: 'default' | 'outline' | 'destructive' | 'secondary' | 'ghost';
  tamanho?: 'default' | 'sm';
  limparAoConcluir?: boolean;
  children?: React.ReactNode;
  className?: string;
  rodape?: React.ReactNode;
  /** Só leitura: mostra os campos sem o botão de enviar. */
  semBotao?: boolean;
  /**
   * Nome do botão para leitor de tela quando o rótulo visível se repete na tela
   * (por exemplo, "Remover feriado Carnaval"). Deve começar pelo rótulo visível.
   */
  rotuloAcessivel?: string;
}) {
  const [estado, executar, pendente] = useActionState(acao, null);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (limparAoConcluir && estado?.ok) form.current?.reset();
  }, [estado, limparAoConcluir]);

  return (
    <form ref={form} action={executar} className={cn('grid gap-3', className)}>
      {children}
      <div className={cn('flex flex-wrap items-center gap-3', semBotao && 'hidden')}>
        <Button type="submit" variant={variante} size={tamanho} disabled={pendente} aria-label={pendente ? undefined : rotuloAcessivel}>
          {pendente ? rotuloPendente : rotulo}
        </Button>
        {rodape}
        <MensagemAcao estado={estado} />
      </div>
    </form>
  );
}

export function MensagemAcao({ estado }: { estado: EstadoAcao }) {
  return (
    <p role="status" aria-live="polite" className="min-h-5 text-[13px]">
      {estado ? (
        <span className={cn('inline-flex items-start gap-1.5', estado.ok ? 'text-destaque-texto' : 'text-alerta')}>
          {estado.ok ? <Check aria-hidden className="mt-0.5 size-3.5 shrink-0" /> : <TriangleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" />}
          {estado.mensagem}
        </span>
      ) : null}
    </p>
  );
}
