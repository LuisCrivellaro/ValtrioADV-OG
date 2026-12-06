import type { Metadata } from 'next';
import Link from 'next/link';
import { Campo } from '@/components/campos';
import { FormAcao } from '@/components/form-acao';
import { TituloAcesso } from '@/components/titulo-acesso';
import { pedirRedefinicaoDeSenha } from '../acoes';

export const metadata: Metadata = { title: 'Esqueci a senha' };

export default function RecuperarSenha() {
  return (
    <>
      <TituloAcesso titulo="Esqueci a senha">
        Enviamos um link para criar uma senha nova. Depois de trocar, o código do autenticador continua sendo pedido.
      </TituloAcesso>
      <FormAcao acao={pedirRedefinicaoDeSenha} rotulo="Enviar link" rotuloPendente="Enviando…">
        <Campo rotulo="E-mail" name="email" type="email" autoComplete="username" required autoFocus />
      </FormAcao>
      <p className="mt-5 text-sm">
        <Link href="/entrar" className="text-destaque-texto underline-offset-4 hover:underline">
          Voltar para a entrada
        </Link>
      </p>
    </>
  );
}
