/** Resultado de uma ação de servidor, mostrado ao lado do botão. */
export type EstadoAcao = { ok: boolean; mensagem: string; dados?: Record<string, unknown> } | null;

/** Resposta das funções do banco: `{ ok, motivo?, mensagem? }`. */
export interface RespostaRpc {
  ok: boolean;
  motivo?: string;
  mensagem?: string;
  [k: string]: unknown;
}

export const FALHA_INESPERADA: EstadoAcao = {
  ok: false,
  mensagem: 'Não foi possível concluir agora. Nada foi alterado. Tente de novo em instantes.',
};

export function texto(dados: FormData, campo: string): string {
  const v = dados.get(campo);
  return typeof v === 'string' ? v.trim() : '';
}

export function lista(dados: FormData, campo: string): string[] {
  return dados.getAll(campo).filter((v): v is string => typeof v === 'string' && v !== '');
}

/** Converte a resposta do banco em mensagem para a tela. */
export function deRpc(data: unknown, error: unknown, mensagemDeSucesso: string): EstadoAcao {
  if (error || !data) return FALHA_INESPERADA;
  const r = data as RespostaRpc;
  if (!r.ok) return { ok: false, mensagem: r.mensagem ?? 'Ação recusada.' };
  return { ok: true, mensagem: mensagemDeSucesso, dados: r };
}
