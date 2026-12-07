import 'server-only';
import { redirect } from 'next/navigation';
import type { Papel, Permissao } from '@valtrio/dominio';
import { envServidor } from '@/lib/env-servidor';
import { supabaseServidor, type ClienteSupabase } from '@/lib/supabase/servidor';

export interface Contexto {
  conta: { id: string; nome: string; email: string };
  segundo_fator: boolean;
  operador_plataforma: boolean;
  escritorio: { id: string; nome: string } | null;
  papeis: Papel[];
  permissoes: Permissao[];
}

export type Etapa = 'sem_sessao' | 'configurar_autenticador' | 'segundo_fator' | 'pronto';

/** Onde a pessoa está no caminho de entrada (F3). */
export async function etapaDeEntrada(supabase: ClienteSupabase): Promise<Etapa> {
  // getUser consulta o servidor de autenticação: sessão encerrada ou fator removido aparecem na hora.
  const { data: usuario } = await supabase.auth.getUser();
  if (!usuario.user) return 'sem_sessao';
  // Só no ambiente local, quando desligado de propósito (o banco local também foi ajustado).
  if (envServidor.semAutenticadorLocal) return 'pronto';
  const temFator = (usuario.user.factors ?? []).some((f) => f.factor_type === 'totp' && f.status === 'verified');
  if (!temFator) return 'configurar_autenticador';
  const { data: nivel } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  return nivel?.currentLevel === 'aal2' ? 'pronto' : 'segundo_fator';
}

const DESTINO_DA_ETAPA: Record<Exclude<Etapa, 'pronto'>, string> = {
  sem_sessao: '/entrar',
  configurar_autenticador: '/configurar-autenticador',
  segundo_fator: '/segundo-fator',
};

/** Aceita só caminhos internos, para não virar redirecionamento aberto. */
export function destinoSeguro(valor: unknown, padrao = '/'): string {
  if (typeof valor !== 'string' || !valor.startsWith('/') || valor.startsWith('//') || valor.includes('\\')) return padrao;
  return valor;
}

export function comProximo(caminho: string, proximo?: string | null): string {
  const p = destinoSeguro(proximo, '');
  return p ? `${caminho}?proximo=${encodeURIComponent(p)}` : caminho;
}

/** Exige sessão com segundo fator. Não exige escritório. */
/** Para onde mandar a pessoa conforme a etapa, preservando o destino final. */
export function destinoDaEtapa(etapa: Etapa, proximo?: string | null): string {
  if (etapa === 'pronto') return destinoSeguro(proximo, '/');
  return comProximo(DESTINO_DA_ETAPA[etapa], proximo);
}

export async function exigirSegundoFator(proximo?: string): Promise<{ supabase: ClienteSupabase; contexto: Contexto }> {
  const supabase = await supabaseServidor();
  const etapa = await etapaDeEntrada(supabase);
  if (etapa !== 'pronto') redirect(comProximo(DESTINO_DA_ETAPA[etapa], proximo));
  const { data, error } = await supabase.rpc('meu_contexto');
  if (error || !data) throw new Error('Não foi possível carregar a sessão.');
  return { supabase, contexto: data as Contexto };
}

/** Exige segundo fator e escritório ativo (R-ISO-1). */
export async function exigirEscritorio(): Promise<{ supabase: ClienteSupabase; contexto: Contexto & { escritorio: NonNullable<Contexto['escritorio']> } }> {
  const { supabase, contexto } = await exigirSegundoFator();
  if (!contexto.escritorio) redirect('/escolher-escritorio');
  return { supabase, contexto: contexto as Contexto & { escritorio: NonNullable<Contexto['escritorio']> } };
}

export async function exigirOperador() {
  const r = await exigirSegundoFator('/plataforma');
  if (!r.contexto.operador_plataforma) redirect('/');
  return r;
}

export function pode(contexto: Contexto, permissao: Permissao): boolean {
  return contexto.permissoes.includes(permissao);
}
