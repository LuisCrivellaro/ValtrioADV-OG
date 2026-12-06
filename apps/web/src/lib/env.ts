/** Variáveis públicas (podem ir para o navegador). As secretas ficam em env-servidor.ts. */

function obrigatoria(nome: string, valor: string | undefined): string {
  if (!valor) throw new Error(`Variável de ambiente ausente: ${nome}. Veja apps/web/.env.example.`);
  return valor;
}

export const envPublico = {
  supabaseUrl: obrigatoria('NEXT_PUBLIC_SUPABASE_URL', process.env.NEXT_PUBLIC_SUPABASE_URL),
  supabaseChavePublica: obrigatoria('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
};
