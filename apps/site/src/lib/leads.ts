/**
 * Adaptador da lista de lançamento.
 *
 * A landing é estática e não tem backend. O envio vai para o endereço definido em
 * PUBLIC_LEAD_ENDPOINT (um serviço escolhido e autorizado pelo dono do projeto).
 * Sem esse endereço, nada é enviado e a interface diz isso com clareza:
 * nunca mostramos um cadastro como feito sem a confirmação do serviço.
 */

export type LeadResult =
  | { ok: true }
  | { ok: false; reason: 'invalid' | 'not-configured' | 'failed' };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(value: string): boolean {
  return EMAIL.test(value.trim());
}

export async function submitLead(email: string): Promise<LeadResult> {
  const value = email.trim();
  if (!isValidEmail(value)) return { ok: false, reason: 'invalid' };

  const endpoint = import.meta.env.PUBLIC_LEAD_ENDPOINT as string | undefined;
  if (!endpoint) return { ok: false, reason: 'not-configured' };

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email: value, source: 'landing' }),
    });
    return res.ok ? { ok: true } : { ok: false, reason: 'failed' };
  } catch {
    return { ok: false, reason: 'failed' };
  }
}
