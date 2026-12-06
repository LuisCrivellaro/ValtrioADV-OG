export function TituloAcesso({ titulo, children }: { titulo: string; children?: React.ReactNode }) {
  return (
    <header className="mb-6 grid gap-1.5">
      <h1 className="text-xl font-semibold tracking-[-0.01em]">{titulo}</h1>
      {children ? <p className="text-sm text-muted-foreground">{children}</p> : null}
    </header>
  );
}
