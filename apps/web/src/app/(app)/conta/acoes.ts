'use server';

import { revalidatePath } from 'next/cache';
import { deRpc, texto, type EstadoAcao } from '@/lib/acao';
import { exigirSegundoFator } from '@/lib/sessao';

/* F8: Minha conta. Valem sem escritório ativo; todas exigem o segundo fator. */

function concluir(data: unknown, error: unknown, mensagem: string): EstadoAcao {
  const r = deRpc(data, error, mensagem);
  if (r?.ok) revalidatePath('/conta');
  return r;
}

export async function salvarNome(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { supabase } = await exigirSegundoFator();
  const { data, error } = await supabase.rpc('atualizar_meu_nome', { p_nome: texto(dados, 'nome') });
  const r = concluir(data, error, 'Nome salvo.');
  if (r?.ok) revalidatePath('/', 'layout');
  return r;
}

export async function adicionarInscricaoOab(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { supabase } = await exigirSegundoFator();
  const { data, error } = await supabase.rpc('adicionar_inscricao_oab', {
    p_uf: texto(dados, 'uf'),
    p_numero: texto(dados, 'numero'),
    p_tipo: texto(dados, 'tipo') || 'principal',
  });
  return concluir(data, error, 'Inscrição adicionada.');
}

export async function removerInscricaoOab(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { supabase } = await exigirSegundoFator();
  const { data, error } = await supabase.rpc('remover_inscricao_oab', { p_inscricao: texto(dados, 'inscricao') });
  return concluir(data, error, 'Inscrição removida.');
}

export async function encerrarOutrasSessoes(_: EstadoAcao): Promise<EstadoAcao> {
  const { supabase } = await exigirSegundoFator();
  const { error } = await supabase.auth.signOut({ scope: 'others' });
  if (error) return { ok: false, mensagem: 'Não foi possível encerrar as outras sessões agora.' };
  return { ok: true, mensagem: 'As outras sessões foram encerradas. Esta continua aberta.' };
}
