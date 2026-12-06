import 'server-only';
import { envServidor } from '@/lib/env-servidor';

/**
 * Adaptador de e-mail transacional (decisão 0007). O resto do app só conhece `enviarEmail`.
 * Honestidade operacional (R-HON-1): o resultado diz se o provedor aceitou o envio;
 * nunca afirmamos envio sem essa confirmação.
 */
export interface Mensagem {
  para: string;
  assunto: string;
  texto: string;
  html: string;
}

export type ResultadoEnvio = { enviado: true; id: string } | { enviado: false; motivo: string };

interface Provedor {
  enviar(m: Mensagem): Promise<ResultadoEnvio>;
}

function separarRemetente(remetente: string): { nome: string; email: string } {
  const m = /^(.*)<([^>]+)>\s*$/.exec(remetente);
  return m ? { nome: m[1]!.trim(), email: m[2]!.trim() } : { nome: '', email: remetente.trim() };
}

/** Mailpit: caixa de e-mail local do Supabase, só para desenvolvimento. */
const mailpit: Provedor = {
  async enviar(m) {
    const de = separarRemetente(envServidor.email.remetente);
    const r = await fetch(`${envServidor.email.mailpitUrl}/api/v1/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ From: { Email: de.email, Name: de.nome }, To: [{ Email: m.para }], Subject: m.assunto, Text: m.texto, HTML: m.html }),
    });
    if (!r.ok) return { enviado: false, motivo: `a caixa local recusou o envio (HTTP ${r.status})` };
    const corpo = (await r.json()) as { ID?: string };
    return { enviado: true, id: corpo.ID ?? 'mailpit' };
  },
};

const resend: Provedor = {
  async enviar(m) {
    if (!envServidor.email.resendChave) return { enviado: false, motivo: 'o provedor de e-mail não está configurado' };
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${envServidor.email.resendChave}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: envServidor.email.remetente, to: [m.para], subject: m.assunto, text: m.texto, html: m.html }),
    });
    if (!r.ok) return { enviado: false, motivo: `o provedor de e-mail recusou o envio (HTTP ${r.status})` };
    const corpo = (await r.json()) as { id?: string };
    return corpo.id ? { enviado: true, id: corpo.id } : { enviado: false, motivo: 'o provedor de e-mail não confirmou o envio' };
  },
};

export async function enviarEmail(m: Mensagem): Promise<ResultadoEnvio> {
  const provedor = { mailpit, resend }[envServidor.email.provedor as 'mailpit' | 'resend'];
  if (!provedor) return { enviado: false, motivo: 'o envio de e-mail está desligado neste ambiente' };
  try {
    return await provedor.enviar(m);
  } catch {
    return { enviado: false, motivo: 'não foi possível falar com o provedor de e-mail' };
  }
}

function escapar(texto: string): string {
  return texto.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

export function emailDeConvite(args: { escritorio: string; link: string; validadeDias: number }): Omit<Mensagem, 'para'> {
  const assunto = `Convite para ${args.escritorio} no Valtrio ADV`;
  const texto = [
    `Você foi convidado para fazer parte de ${args.escritorio} no Valtrio ADV.`,
    '',
    `Para aceitar, abra o link abaixo. Ele vale por ${args.validadeDias} dias e só pode ser usado uma vez:`,
    args.link,
    '',
    'Se você não esperava este convite, ignore este e-mail.',
  ].join('\n');
  const html = `<p>Você foi convidado para fazer parte de <strong>${escapar(args.escritorio)}</strong> no Valtrio ADV.</p>
<p>Para aceitar, abra o link abaixo. Ele vale por ${args.validadeDias} dias e só pode ser usado uma vez.</p>
<p><a href="${escapar(args.link)}">Aceitar o convite</a></p>
<p>Se você não esperava este convite, ignore este e-mail.</p>`;
  return { assunto, texto, html };
}
