/** Regras de convite (docs/modulos/fundacao.md, F2, F5 e R-CON-1). */
import { OK, recusa, type Resultado } from './resultado';

export const VALIDADE_CONVITE_DIAS = 7;
const DIA_MS = 24 * 60 * 60 * 1000;

export interface Convite {
  email: string;
  expiraEm: Date;
  aceitoEm: Date | null;
  revogadoEm: Date | null;
}

export type SituacaoConvite = 'pendente' | 'expirado' | 'aceito' | 'revogado';
export type MotivoConvite = Exclude<SituacaoConvite, 'pendente'> | 'email_diferente';

export function normalizarEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function expiracaoDoConvite(criadoEm: Date): Date {
  return new Date(criadoEm.getTime() + VALIDADE_CONVITE_DIAS * DIA_MS);
}

export function situacaoDoConvite(convite: Convite, agora: Date): SituacaoConvite {
  if (convite.revogadoEm) return 'revogado';
  if (convite.aceitoEm) return 'aceito';
  if (agora.getTime() >= convite.expiraEm.getTime()) return 'expirado';
  return 'pendente';
}

const MENSAGENS: Record<MotivoConvite, string> = {
  expirado: 'Este convite expirou. Peça um novo ao administrador do escritório.',
  aceito: 'Este convite já foi usado.',
  revogado: 'Este convite foi cancelado pelo escritório.',
  email_diferente: 'Este convite é para outro e-mail. Saia e entre com o e-mail convidado.',
};

export function podeAceitarConvite(convite: Convite, emailDaConta: string, agora: Date): Resultado<MotivoConvite> {
  const situacao = situacaoDoConvite(convite, agora);
  if (situacao !== 'pendente') return recusa(situacao, MENSAGENS[situacao]);
  if (normalizarEmail(convite.email) !== normalizarEmail(emailDaConta)) {
    return recusa('email_diferente', MENSAGENS.email_diferente);
  }
  return OK;
}
