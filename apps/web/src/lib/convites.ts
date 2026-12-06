import 'server-only';
import { VALIDADE_CONVITE_DIAS } from '@valtrio/dominio';
import type { EstadoAcao } from '@/lib/acao';
import { emailDeConvite, enviarEmail } from '@/lib/email';
import { envServidor } from '@/lib/env-servidor';

/**
 * Envia o link do convite. O token só existe aqui, em memória: o banco guarda o resumo
 * (R-CON-2). O resultado diz a verdade sobre o envio (R-HON-1).
 */
export async function enviarConvite(args: { email: string; escritorio: string; token: string; acao: 'criado' | 'reenviado' }): Promise<EstadoAcao> {
  const link = `${envServidor.appUrl}/convite/${args.token}`;
  const envio = await enviarEmail({ para: args.email, ...emailDeConvite({ escritorio: args.escritorio, link, validadeDias: VALIDADE_CONVITE_DIAS }) });
  if (envio.enviado) {
    return { ok: true, mensagem: `Convite ${args.acao}. O e-mail foi aceito pelo provedor para envio a ${args.email}.` };
  }
  return {
    ok: false,
    mensagem: `Convite ${args.acao}, mas o e-mail NÃO foi enviado: ${envio.motivo}. Use “Reenviar” para tentar de novo.`,
  };
}
