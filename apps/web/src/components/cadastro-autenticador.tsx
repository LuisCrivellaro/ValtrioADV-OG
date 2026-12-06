'use client';

import { useActionState } from 'react';
import { Button } from '@valtrio/ui/components/button';
import { Input } from '@valtrio/ui/components/input';
import { Label } from '@valtrio/ui/components/label';
import { confirmarAutenticador } from '@/app/(acesso)/acoes';
import { MensagemAcao } from '@/components/form-acao';
import type { EstadoAcao } from '@/lib/acao';

/**
 * Cadastro do autenticador: código QR e confirmação. Na troca, pede também o código do
 * autenticador atual (F8). Depois de confirmar, a pessoa segue para os códigos de recuperação.
 */
export function CadastroAutenticador({
  fator,
  qr,
  segredo,
  proximo,
  troca = false,
}: {
  fator: string;
  qr: string;
  segredo: string;
  proximo: string;
  troca?: boolean;
}) {
  const [estado, executar, pendente] = useActionState<EstadoAcao, FormData>(confirmarAutenticador, null);

  return (
    <form action={executar} className="grid gap-5">
      <input type="hidden" name="fator" value={fator} />
      <input type="hidden" name="proximo" value={proximo} />
      {troca ? <input type="hidden" name="troca" value="1" /> : null}

      <ol className="grid gap-5 text-sm">
        <li className="grid gap-3">
          <p>
            <span className="font-medium">1.</span> No aplicativo autenticador do celular (Google Authenticator, Microsoft
            Authenticator, 1Password ou outro), adicione uma conta lendo o código abaixo.
          </p>
          <div className="w-fit rounded-md bg-white p-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- QR em data URI gerado pelo servidor */}
            <img src={qr} alt="Código QR para cadastrar o Valtrio ADV no aplicativo autenticador" width={176} height={176} />
          </div>
          <details className="text-muted-foreground">
            <summary className="cursor-pointer text-foreground">Não consigo ler o código</summary>
            <p className="mt-2">Digite esta chave no aplicativo, como chave de configuração do tipo “baseada em tempo”:</p>
            <code className="tabular mt-1 block break-all rounded bg-muted px-2 py-1.5 text-[13px] tracking-[0.08em] text-foreground">{segredo}</code>
          </details>
        </li>
        <li className="grid gap-2">
          <Label htmlFor="codigo">
            <span className="font-medium">2.</span>&nbsp;Digite o código de 6 dígitos que o aplicativo mostra agora
          </Label>
          <Input id="codigo" name="codigo" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required className="max-w-48" />
        </li>
        {troca ? (
          <li className="grid gap-2">
            <Label htmlFor="codigo_atual">
              <span className="font-medium">3.</span>&nbsp;Digite também um código do autenticador atual, que será substituído
            </Label>
            <Input id="codigo_atual" name="codigo_atual" inputMode="numeric" autoComplete="off" pattern="[0-9]{6}" maxLength={6} required className="max-w-48" />
          </li>
        ) : null}
      </ol>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pendente}>
          {pendente ? 'Conferindo…' : 'Confirmar autenticador'}
        </Button>
        <MensagemAcao estado={estado} />
      </div>
    </form>
  );
}
