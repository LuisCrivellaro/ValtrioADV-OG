import Link from 'next/link';
import { Marca } from '@/components/marca';

export default function NaoEncontrado() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-5">
      <Marca className="text-lg" />
      <div className="grid gap-2">
        <h1 className="text-xl font-semibold">Página não encontrada</h1>
        <p className="text-sm text-muted-foreground">O endereço não existe ou você não tem acesso a ele neste escritório.</p>
      </div>
      <Link href="/" className="text-sm text-destaque-texto underline-offset-4 hover:underline">
        Voltar ao início
      </Link>
    </main>
  );
}
