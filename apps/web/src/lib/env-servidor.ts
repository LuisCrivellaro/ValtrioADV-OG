import 'server-only';

/** Variáveis só do servidor. `server-only` faz o build falhar se isto for importado no navegador. */
export const envServidor = {
  get supabaseChaveSecreta(): string {
    const v = process.env.SUPABASE_SECRET_KEY;
    if (!v) throw new Error('Variável de ambiente ausente: SUPABASE_SECRET_KEY.');
    return v;
  },
  /**
   * Atalho só do ambiente local (`npm run local:sem-autenticador`): entra sem o autenticador.
   * Só vale no `next dev` apontando para o Supabase local; em qualquer outro caso é falso.
   */
  semAutenticadorLocal:
    process.env.NODE_ENV === 'development' &&
    process.env.VALTRIO_LOCAL_SEM_AUTENTICADOR === '1' &&
    /^http:\/\/(127\.0\.0\.1|localhost):54321\/?$/.test(process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''),
  appUrl: (process.env.APP_URL ?? 'http://localhost:3000').replace(/\/$/, ''),
  email: {
    provedor: process.env.EMAIL_PROVEDOR ?? '',
    remetente: process.env.EMAIL_REMETENTE ?? 'Valtrio ADV <nao-responda@exemplo.test>',
    mailpitUrl: process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324',
    resendChave: process.env.RESEND_API_KEY ?? '',
  },
};
