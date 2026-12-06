import { Marca } from '@/components/marca';

/** Telas de entrada: cartão central, sem menu. */
export default function LayoutAcesso({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-8 px-5 py-10">
      <Marca className="text-lg" />
      <div className="rounded-lg border border-border bg-card p-6 sm:p-8">{children}</div>
      <p className="text-[12px] text-muted-foreground">Acesso restrito a membros convidados por um escritório.</p>
    </main>
  );
}
