'use server';

import { redirect } from 'next/navigation';
import { FALHA_INESPERADA, deRpc, texto, type EstadoAcao } from '@/lib/acao';
import { envServidor } from '@/lib/env-servidor';
import { destinoDaEtapa, destinoSeguro, etapaDeEntrada, comProximo } from '@/lib/sessao';
import { criarContaDeConvidado } from '@/lib/supabase/admin';
import { supabaseServidor, type ClienteSupabase } from '@/lib/supabase/servidor';
import { novosCodigosDeRecuperacao } from '@/lib/tokens';

const SENHA_FRACA = 'A senha precisa ter pelo menos 10 caracteres, com letras e números.';

function senhaValida(senha: string): boolean {
  return senha.length >= 10 && /[a-zA-Z]/.test(senha) && /[0-9]/.test(senha);
}

function codigoDoAutenticador(dados: FormData, campo = 'codigo'): string | null {
  const c = texto(dados, campo).replace(/\s/g, '');
  return /^[0-9]{6}$/.test(c) ? c : null;
}

async function fatorVerificado(supabase: ClienteSupabase): Promise<string | null> {
  const { data } = await supabase.auth.mfa.listFactors();
  return data?.totp.find((f) => f.status === 'verified')?.id ?? null;
}

// F3 ------------------------------------------------------------------------

export async function entrar(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const email = texto(dados, 'email').toLowerCase();
  const senha = dados.get('senha');
  const proximo = destinoSeguro(texto(dados, 'proximo'), '/');
  if (!email || typeof senha !== 'string' || !senha) return { ok: false, mensagem: 'Informe e-mail e senha.' };

  const supabase = await supabaseServidor();
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (error) {
    if (error.status === 429) return { ok: false, mensagem: 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.' };
    // Mensagem neutra: não revela se o e-mail tem conta.
    return { ok: false, mensagem: 'E-mail ou senha incorretos.' };
  }
  redirect(destinoDaEtapa(await etapaDeEntrada(supabase), proximo));
}

export async function confirmarSegundoFator(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const proximo = destinoSeguro(texto(dados, 'proximo'), '/');
  const codigo = codigoDoAutenticador(dados);
  if (!codigo) return { ok: false, mensagem: 'Digite os 6 dígitos do autenticador.' };

  const supabase = await supabaseServidor();
  const fator = await fatorVerificado(supabase);
  if (!fator) redirect(destinoDaEtapa(await etapaDeEntrada(supabase), proximo));
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: fator, code: codigo });
  if (error) {
    if (error.status === 429) return { ok: false, mensagem: 'Muitas tentativas seguidas. Espere alguns minutos.' };
    return { ok: false, mensagem: 'Código incorreto ou vencido. Confira o relógio do celular e tente o código atual.' };
  }
  redirect(proximo);
}

/** F4: autenticador perdido. O código apaga o fator atual; a pessoa configura outro em seguida. */
export async function usarCodigoDeRecuperacao(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const proximo = destinoSeguro(texto(dados, 'proximo'), '/');
  const codigo = texto(dados, 'codigo');
  if (!codigo) return { ok: false, mensagem: 'Digite um dos códigos de recuperação.' };

  const supabase = await supabaseServidor();
  const { data, error } = await supabase.rpc('usar_codigo_recuperacao', { p_codigo: codigo });
  const r = deRpc(data, error, '');
  if (!r?.ok) return r;
  // A sessão guardada ainda lista o fator apagado: renovar traz a conta atualizada.
  await supabase.auth.refreshSession();
  redirect(comProximo('/configurar-autenticador', proximo));
}

// Configurar autenticador -----------------------------------------------------

export type EstadoAutenticador = { ok: boolean; mensagem: string; codigos?: string[] } | null;

/**
 * Confirma o autenticador recém-cadastrado. Na troca (Minha conta), também confere o
 * autenticador atual e remove o antigo. Os códigos de recuperação vêm na tela seguinte:
 * confirmar renova o cookie da sessão, e o Next redesenha a página atual.
 */
export async function confirmarAutenticador(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const fatorNovo = texto(dados, 'fator');
  const codigo = codigoDoAutenticador(dados);
  const proximo = destinoSeguro(texto(dados, 'proximo'), '/');
  if (!fatorNovo) return FALHA_INESPERADA;
  if (!codigo) return { ok: false, mensagem: 'Digite os 6 dígitos que aparecem no aplicativo.' };

  const supabase = await supabaseServidor();
  const troca = texto(dados, 'troca') === '1';
  let fatorAntigo: string | null = null;

  if (troca) {
    fatorAntigo = await fatorVerificado(supabase);
    const atual = codigoDoAutenticador(dados, 'codigo_atual');
    if (!fatorAntigo || !atual) return { ok: false, mensagem: 'Digite também o código do autenticador atual.' };
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: fatorAntigo, code: atual });
    if (error) return { ok: false, mensagem: 'O código do autenticador atual está incorreto.' };
  }

  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: fatorNovo, code: codigo });
  if (error) return { ok: false, mensagem: 'Código incorreto ou vencido. Confira o relógio do celular e tente o código atual.' };

  if (fatorAntigo && fatorAntigo !== fatorNovo) {
    const { error: erroRemocao } = await supabase.auth.mfa.unenroll({ factorId: fatorAntigo });
    if (erroRemocao) {
      return { ok: false, mensagem: 'O novo autenticador foi confirmado, mas o antigo não pôde ser removido. Tente de novo em Minha conta.' };
    }
  }
  redirect(comProximo('/codigos-de-recuperacao', proximo));
}

/** Gera 10 códigos novos; os anteriores deixam de valer. Exige o segundo fator. */
export async function gerarCodigosDeRecuperacao(_: EstadoAutenticador, dados: FormData): Promise<EstadoAutenticador> {
  if (dados.get('confirmo') !== 'on') return { ok: false, mensagem: 'Marque a confirmação: os códigos atuais deixam de valer.' };
  const supabase = await supabaseServidor();
  if ((await etapaDeEntrada(supabase)) !== 'pronto') return { ok: false, mensagem: 'Confirme o segundo fator antes de gerar os códigos.' };
  const { codigos, hashes } = novosCodigosDeRecuperacao();
  const { data, error } = await supabase.rpc('gerar_codigos_recuperacao', { p_hashes: hashes });
  if (error || !(data as { ok?: boolean } | null)?.ok) return { ok: false, mensagem: 'Os códigos não foram gerados. Os anteriores, se houver, continuam valendo.' };
  return { ok: true, mensagem: 'Códigos gerados.', codigos };
}

// Escritório ativo --------------------------------------------------------------

export async function escolherEscritorio(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const escritorio = texto(dados, 'escritorio');
  const supabase = await supabaseServidor();
  const { data, error } = await supabase.rpc('escolher_escritorio', { p_escritorio: escritorio });
  const r = deRpc(data, error, '');
  if (!r?.ok) return r;
  redirect('/');
}

export async function sair(dados: FormData): Promise<void> {
  const supabase = await supabaseServidor();
  await supabase.auth.signOut({ scope: 'local' });
  redirect(comProximo('/entrar', texto(dados, 'proximo')));
}

// F4: senha ---------------------------------------------------------------------

export async function pedirRedefinicaoDeSenha(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const email = texto(dados, 'email').toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, mensagem: 'Informe um e-mail válido.' };
  const supabase = await supabaseServidor();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${envServidor.appUrl}/auth/confirmar?proximo=/redefinir-senha`,
  });
  if (error) {
    if (error.status === 429) return { ok: false, mensagem: 'Muitos pedidos seguidos. Espere alguns minutos antes de pedir de novo.' };
    return { ok: false, mensagem: 'O e-mail não foi enviado: o serviço de e-mail não respondeu. Tente de novo em instantes.' };
  }
  // O serviço não revela se o e-mail tem conta; a mensagem também não.
  return {
    ok: true,
    mensagem: 'Pedido registrado. Se houver uma conta com este e-mail, o link chega em instantes. Ele vale por 1 hora e só pode ser usado uma vez.',
  };
}

export async function redefinirSenha(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const senha = dados.get('senha');
  const confirmacao = dados.get('confirmacao');
  if (typeof senha !== 'string' || !senhaValida(senha)) return { ok: false, mensagem: SENHA_FRACA };
  if (senha !== confirmacao) return { ok: false, mensagem: 'As duas senhas não são iguais.' };
  const supabase = await supabaseServidor();
  const { error } = await supabase.auth.updateUser({ password: senha });
  if (error) {
    if (error.code === 'same_password') return { ok: false, mensagem: 'A nova senha precisa ser diferente da atual.' };
    if (error.code === 'weak_password') return { ok: false, mensagem: SENHA_FRACA };
    return FALHA_INESPERADA;
  }
  return { ok: true, mensagem: 'Senha alterada.' };
}

// F2: convite -------------------------------------------------------------------

interface Convite {
  ok: boolean;
  escritorio?: string;
  email?: string;
  situacao?: string;
  conta_existe?: boolean;
}

export async function criarContaPeloConvite(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const token = texto(dados, 'token');
  const nome = texto(dados, 'nome');
  const senha = dados.get('senha');
  const confirmacao = dados.get('confirmacao');
  if (nome.length < 2 || nome.length > 120) return { ok: false, mensagem: 'Informe seu nome completo.' };
  if (typeof senha !== 'string' || !senhaValida(senha)) return { ok: false, mensagem: SENHA_FRACA };
  if (senha !== confirmacao) return { ok: false, mensagem: 'As duas senhas não são iguais.' };

  const supabase = await supabaseServidor();
  const { data } = await supabase.rpc('ver_convite', { p_token: token });
  const convite = data as Convite | null;
  if (!convite?.ok || convite.situacao !== 'pendente' || !convite.email) {
    return { ok: false, mensagem: 'Este convite não está mais disponível. Recarregue a página.' };
  }
  if (convite.conta_existe) return { ok: false, mensagem: 'Já existe uma conta com este e-mail. Entre com ela para aceitar o convite.' };

  // O e-mail vem do convite, nunca do formulário.
  const criada = await criarContaDeConvidado({ email: convite.email, senha, nome });
  if (!criada.ok) return { ok: false, mensagem: criada.mensagem };

  const { error } = await supabase.auth.signInWithPassword({ email: convite.email, password: senha });
  if (error) return { ok: false, mensagem: 'A conta foi criada, mas a entrada falhou. Entre pela tela de acesso.' };
  redirect(comProximo('/configurar-autenticador', `/convite/${token}`));
}

export async function aceitarConvite(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const token = texto(dados, 'token');
  const supabase = await supabaseServidor();
  const { data, error } = await supabase.rpc('aceitar_convite', { p_token: token });
  const r = deRpc(data, error, '');
  if (!r?.ok) return r;
  const escritorio = (data as { escritorio_id: string }).escritorio_id;
  await supabase.rpc('escolher_escritorio', { p_escritorio: escritorio });
  redirect('/');
}
