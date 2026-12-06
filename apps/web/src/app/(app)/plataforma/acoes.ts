'use server';

import { revalidatePath } from 'next/cache';
import { deRpc, texto, type EstadoAcao } from '@/lib/acao';
import { enviarConvite } from '@/lib/convites';
import { exigirOperador } from '@/lib/sessao';
import { novoTokenDeConvite } from '@/lib/tokens';

/* F9: área da plataforma. Cada função do banco confere se a conta é operadora (R-PLAT-1). */

export async function criarEscritorio(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { supabase } = await exigirOperador();
  const nome = texto(dados, 'nome');
  const email = texto(dados, 'email').toLowerCase();
  const { token, hash } = novoTokenDeConvite();
  const { data, error } = await supabase.rpc('plataforma_criar_escritorio', { p_nome: nome, p_email_admin: email, p_token_hash: hash });
  const r = deRpc(data, error, '');
  if (!r?.ok) return r;
  revalidatePath('/plataforma');
  const envio = await enviarConvite({ email, escritorio: nome, token, acao: 'criado' });
  return { ok: envio?.ok ?? false, mensagem: `Escritório ${nome} criado. ${envio?.mensagem ?? ''}` };
}

export async function suspenderEscritorio(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { supabase } = await exigirOperador();
  const motivo = texto(dados, 'motivo');
  if (motivo.length < 3) return { ok: false, mensagem: 'Informe o motivo da suspensão.' };
  const { data, error } = await supabase.rpc('plataforma_suspender_escritorio', { p_escritorio: texto(dados, 'escritorio'), p_motivo: motivo });
  const r = deRpc(data, error, 'Escritório suspenso. Ninguém acessa até a reativação; nenhum dado foi apagado.');
  if (r?.ok) revalidatePath('/plataforma');
  return r;
}

export async function reativarEscritorio(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { supabase } = await exigirOperador();
  const { data, error } = await supabase.rpc('plataforma_reativar_escritorio', { p_escritorio: texto(dados, 'escritorio') });
  const r = deRpc(data, error, 'Escritório reativado.');
  if (r?.ok) revalidatePath('/plataforma');
  return r;
}

export async function reenviarConviteDoAdministrador(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { supabase } = await exigirOperador();
  const escritorio = texto(dados, 'escritorio');
  const nome = texto(dados, 'nome');
  const { token, hash } = novoTokenDeConvite();
  const { data, error } = await supabase.rpc('plataforma_reenviar_convite_admin', { p_escritorio: escritorio, p_token_hash: hash });
  const r = deRpc(data, error, '');
  if (!r?.ok) return r;
  const email = (data as { email?: string }).email;
  if (!email) return { ok: false, mensagem: 'Convite reenviado, mas o e-mail do Administrador não veio na resposta. Nada foi enviado.' };
  return enviarConvite({ email, escritorio: nome, token, acao: 'reenviado' });
}
