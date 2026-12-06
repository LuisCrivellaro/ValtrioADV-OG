import { redirect } from 'next/navigation';
import { exigirEscritorio } from '@/lib/sessao';

/** Na Fase 2 não há painel: a entrada leva a Configurações › Equipe. */
export default async function Inicio() {
  await exigirEscritorio();
  redirect('/configuracoes/equipe');
}
