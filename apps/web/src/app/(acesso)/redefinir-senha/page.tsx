import type { Metadata } from 'next';
import Link from 'next/link';
import { Campo } from '@/components/campos';
import { FormAcao } from '@/components/form-acao';
import { TituloAcesso } from '@/components/titulo-acesso';
import { exigirSegundoFator } from '@/lib/sessao';
import { redefinirSenha } from '../acoes';

export const metadata: Metadata = { title: 'Nova senha' };

/** Chega aqui pelo link do e-mail, depois de confirmar o segundo fator (F4). */
export default async function RedefinirSenha() {
  await exigirSegundoFator('/redefinir-senha');
  return (
    <>
      <TituloAcesso titulo="Nova senha">Escolha uma senha que você não usa em outros serviços.</TituloAcesso>
      <FormAcao acao={redefinirSenha} rotulo="Salvar senha" rotuloPendente="Salvando…" limparAoConcluir>
        <Campo
          rotulo="Nova senha"
          name="senha"
          type="password"
          autoComplete="new-password"
          required
          minLength={10}
          autoFocus
          ajuda="Pelo menos 10 caracteres, com letras e números."
        />
        <Campo rotulo="Repita a nova senha" name="confirmacao" type="password" autoComplete="new-password" required minLength={10} />
      </FormAcao>
      <p className="mt-5 text-sm">
        <Link href="/" className="text-destaque-texto underline-offset-4 hover:underline">
          Ir para o Valtrio ADV
        </Link>
      </p>
    </>
  );
}
