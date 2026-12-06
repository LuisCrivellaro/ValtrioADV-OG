/** Resultado de uma validação de regra: ok, ou recusa com motivo estável e mensagem para a interface. */
export type Resultado<M extends string> = { ok: true } | { ok: false; motivo: M; mensagem: string };

export const OK = { ok: true } as const;

export function recusa<M extends string>(motivo: M, mensagem: string): Resultado<M> {
  return { ok: false, motivo, mensagem };
}
