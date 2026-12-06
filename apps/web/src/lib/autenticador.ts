import 'server-only';
import type { ClienteSupabase } from '@/lib/supabase/servidor';

export interface FatorNovo {
  id: string;
  qr: string;
  segredo: string;
}

/**
 * Cadastra um autenticador ainda não confirmado. Cadastros abandonados antes são
 * removidos, para não acumular. Só vale depois de confirmado com um código.
 */
export async function cadastrarFatorNovo(supabase: ClienteSupabase): Promise<FatorNovo | null> {
  const { data: fatores } = await supabase.auth.mfa.listFactors();
  for (const f of fatores?.all ?? []) {
    if (f.factor_type === 'totp' && f.status === 'unverified') await supabase.auth.mfa.unenroll({ factorId: f.id });
  }
  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: 'totp',
    issuer: 'Valtrio ADV',
    friendlyName: `Autenticador ${new Date().toISOString()}`,
  });
  if (error || !data) return null;
  return { id: data.id, qr: data.totp.qr_code, segredo: data.totp.secret };
}
