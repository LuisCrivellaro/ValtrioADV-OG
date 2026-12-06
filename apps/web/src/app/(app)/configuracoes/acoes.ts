'use server';

import { revalidatePath } from 'next/cache';
import { ehPapel } from '@valtrio/dominio';
import { deRpc, lista, texto, type EstadoAcao } from '@/lib/acao';
import { enviarConvite } from '@/lib/convites';
import { exigirEscritorio } from '@/lib/sessao';
import { novoTokenDeConvite } from '@/lib/tokens';

/*
 * Ações de Configurações. Cada uma chama uma função do banco, que confere a permissão,
 * aplica as regras e grava o log na mesma transação (R-PAP-5). Aqui só se traduz o formulário.
 */

function atualizar() {
  revalidatePath('/configuracoes', 'layout');
}

function concluir(data: unknown, error: unknown, mensagem: string): EstadoAcao {
  const r = deRpc(data, error, mensagem);
  if (r?.ok) atualizar();
  return r;
}

function papeisDoFormulario(dados: FormData) {
  return lista(dados, 'papeis').filter(ehPapel);
}

// F7: escritório ----------------------------------------------------------------

const CAMPOS_DADOS = ['nome_exibicao', 'razao_social', 'cnpj', 'telefone', 'email', 'endereco', 'site'] as const;

export async function salvarDadosDoEscritorio(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { supabase, contexto } = await exigirEscritorio();
  const { data: atuais } = await supabase.from('escritorio_dados').select('*').eq('escritorio_id', contexto.escritorio.id).maybeSingle();

  // Só os campos que mudaram vão para o banco (e para o log).
  const alterados: Record<string, string> = {};
  for (const campo of CAMPOS_DADOS) {
    let valor = texto(dados, campo);
    if (campo === 'cnpj') valor = valor.replace(/\D/g, '');
    const anterior = ((atuais as Record<string, string | null> | null)?.[campo] ?? '') as string;
    if (valor !== anterior) alterados[campo] = valor;
  }
  if (!Object.keys(alterados).length) return { ok: true, mensagem: 'Nada mudou.' };

  const { data, error } = await supabase.rpc('atualizar_dados_escritorio', { p_dados: alterados });
  return concluir(data, error, 'Dados do escritório salvos.');
}

export async function salvarPreferencias(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { supabase } = await exigirEscritorio();
  const { data, error } = await supabase.rpc('atualizar_preferencias', { p_fuso: texto(dados, 'fuso') });
  return concluir(data, error, 'Fuso horário salvo.');
}

export async function adicionarFeriado(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { supabase } = await exigirEscritorio();
  const dia = texto(dados, 'data');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) return { ok: false, mensagem: 'Informe a data do feriado.' };
  const { data, error } = await supabase.rpc('adicionar_feriado_local', {
    p_data: dia,
    p_nome: texto(dados, 'nome'),
    p_recorrente: dados.get('recorrente') === 'on',
    p_filial: texto(dados, 'filial') || null,
  });
  return concluir(data, error, 'Feriado adicionado.');
}

export async function removerFeriado(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { supabase } = await exigirEscritorio();
  const { data, error } = await supabase.rpc('remover_feriado_local', { p_feriado: texto(dados, 'feriado') });
  return concluir(data, error, 'Feriado removido.');
}

// F6: filiais -------------------------------------------------------------------

export async function criarFilial(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { supabase } = await exigirEscritorio();
  const { data, error } = await supabase.rpc('criar_filial', { p_nome: texto(dados, 'nome') });
  return concluir(data, error, 'Filial criada.');
}

export async function renomearFilial(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { supabase } = await exigirEscritorio();
  const { data, error } = await supabase.rpc('renomear_filial', { p_filial: texto(dados, 'filial'), p_nome: texto(dados, 'nome') });
  return concluir(data, error, 'Filial renomeada.');
}

export async function arquivarFilial(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { supabase } = await exigirEscritorio();
  const { data, error } = await supabase.rpc('arquivar_filial', { p_filial: texto(dados, 'filial') });
  return concluir(data, error, 'Filial arquivada.');
}

// F5: equipe --------------------------------------------------------------------

export async function convidar(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { supabase, contexto } = await exigirEscritorio();
  const email = texto(dados, 'email').toLowerCase();
  const { token, hash } = novoTokenDeConvite();
  const { data, error } = await supabase.rpc('criar_convite', {
    p_email: email,
    p_papeis: papeisDoFormulario(dados),
    p_filiais: lista(dados, 'filiais'),
    p_restrito: dados.get('restrito') === 'on',
    p_token_hash: hash,
  });
  const r = deRpc(data, error, '');
  if (!r?.ok) return r;
  atualizar();
  return enviarConvite({ email, escritorio: contexto.escritorio.nome, token, acao: 'criado' });
}

export async function reenviarConvite(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { supabase, contexto } = await exigirEscritorio();
  const convite = texto(dados, 'convite');
  const { data: atual } = await supabase.from('convites').select('email').eq('id', convite).maybeSingle();
  if (!atual) return { ok: false, mensagem: 'Convite não encontrado.' };
  const { token, hash } = novoTokenDeConvite();
  const { data, error } = await supabase.rpc('reenviar_convite', { p_convite: convite, p_token_hash: hash });
  const r = deRpc(data, error, '');
  if (!r?.ok) return r;
  atualizar();
  return enviarConvite({ email: atual.email as string, escritorio: contexto.escritorio.nome, token, acao: 'reenviado' });
}

export async function revogarConvite(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { supabase } = await exigirEscritorio();
  const { data, error } = await supabase.rpc('revogar_convite', { p_convite: texto(dados, 'convite') });
  return concluir(data, error, 'Convite cancelado. O link deixou de valer.');
}

export async function alterarPapeis(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { supabase } = await exigirEscritorio();
  const { data, error } = await supabase.rpc('alterar_papeis', { p_vinculo: texto(dados, 'vinculo'), p_papeis: papeisDoFormulario(dados) });
  return concluir(data, error, 'Papéis salvos. Valem a partir do próximo clique da pessoa.');
}

export async function alterarFiliaisDoVinculo(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { supabase } = await exigirEscritorio();
  const { data, error } = await supabase.rpc('alterar_filiais_do_vinculo', {
    p_vinculo: texto(dados, 'vinculo'),
    p_filiais: lista(dados, 'filiais'),
    p_restrito: dados.get('restrito') === 'on',
  });
  return concluir(data, error, 'Filiais salvas.');
}

export async function desativarVinculo(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { supabase } = await exigirEscritorio();
  const { data, error } = await supabase.rpc('desativar_vinculo', { p_vinculo: texto(dados, 'vinculo') });
  return concluir(data, error, 'Acesso desativado. A pessoa perdeu o acesso a este escritório.');
}

export async function reativarVinculo(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { supabase } = await exigirEscritorio();
  const { data, error } = await supabase.rpc('reativar_vinculo', { p_vinculo: texto(dados, 'vinculo') });
  return concluir(data, error, 'Acesso reativado.');
}

export async function redefinirSegundoFator(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { supabase } = await exigirEscritorio();
  if (dados.get('confirmo') !== 'on') return { ok: false, mensagem: 'Marque a confirmação antes de redefinir.' };
  const { data, error } = await supabase.rpc('redefinir_segundo_fator', { p_vinculo: texto(dados, 'vinculo') });
  return concluir(data, error, 'Segundo fator redefinido. A pessoa foi desconectada e configura um autenticador novo ao entrar.');
}

