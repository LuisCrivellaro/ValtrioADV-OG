import { useId } from 'react';
import { Input } from '@valtrio/ui/components/input';
import { Label } from '@valtrio/ui/components/label';
import { cn } from '@valtrio/ui/lib/utils';

/** Campo de texto com rótulo e ajuda ligados por id (leitor de tela). */
export function Campo({
  rotulo,
  ajuda,
  className,
  ...props
}: React.ComponentProps<'input'> & { rotulo: string; ajuda?: React.ReactNode; name: string }) {
  const id = useId();
  const idAjuda = ajuda ? `${id}-ajuda` : undefined;
  return (
    <div className={cn('grid gap-1.5', className)}>
      <Label htmlFor={id}>{rotulo}</Label>
      <Input id={id} aria-describedby={idAjuda} {...props} />
      {ajuda ? (
        <p id={idAjuda} className="text-[12px] text-muted-foreground">
          {ajuda}
        </p>
      ) : null}
    </div>
  );
}

/** Código de 6 dígitos do autenticador. */
export function CampoCodigo({ rotulo = 'Código do autenticador', name = 'codigo', autoFocus }: { rotulo?: string; name?: string; autoFocus?: boolean }) {
  return (
    <Campo
      rotulo={rotulo}
      name={name}
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern="[0-9]{6}"
      maxLength={6}
      minLength={6}
      required
      autoFocus={autoFocus}
      className="max-w-48"
      ajuda="Os 6 dígitos que aparecem agora no aplicativo autenticador."
    />
  );
}

export function Selecao({
  rotulo,
  children,
  className,
  ...props
}: React.ComponentProps<'select'> & { rotulo: string; name: string }) {
  const id = useId();
  return (
    <div className={cn('grid gap-1.5', className)}>
      <Label htmlFor={id}>{rotulo}</Label>
      <select
        id={id}
        className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50"
        {...props}
      >
        {children}
      </select>
    </div>
  );
}

/** Caixa de marcação nativa: funciona sem JavaScript e vai no FormData. */
export function Marcavel({
  rotulo,
  ajuda,
  className,
  ...props
}: Omit<React.ComponentProps<'input'>, 'type'> & { rotulo: React.ReactNode; ajuda?: string; name: string }) {
  const id = useId();
  return (
    <div className={cn('flex items-start gap-2', className)}>
      <input id={id} type="checkbox" className="mt-0.5 size-4 shrink-0 accent-[var(--destaque)]" {...props} />
      <div className="grid gap-0.5">
        <label htmlFor={id} className="text-sm leading-tight">
          {rotulo}
        </label>
        {ajuda ? <span className="text-[12px] text-muted-foreground">{ajuda}</span> : null}
      </div>
    </div>
  );
}

/** Grupo de caixas de marcação com legenda. */
export function Grupo({ legenda, children, className }: { legenda: string; children: React.ReactNode; className?: string }) {
  return (
    <fieldset className={cn('grid gap-2', className)}>
      <legend className="mb-1 text-sm font-medium">{legenda}</legend>
      {children}
    </fieldset>
  );
}
