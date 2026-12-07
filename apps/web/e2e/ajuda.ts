import { expect, type Page } from '@playwright/test';
import { generateSync } from 'otplib';
import { auditar } from './acessibilidade';

const MAILPIT = 'http://127.0.0.1:54324';

const ultimoCodigo = new Map<string, string>();

/** Código TOTP atual. Se já foi usado, espera a próxima janela de 30 s. */
export async function codigoTotp(segredo: string): Promise<string> {
  for (;;) {
    const codigo = generateSync({ secret: segredo });
    if (ultimoCodigo.get(segredo) !== codigo) {
      ultimoCodigo.set(segredo, codigo);
      return codigo;
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
}

export async function entrar(page: Page, email: string, senha: string) {
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(senha);
  await page.getByRole('button', { name: 'Continuar' }).click();
}

/** Configura o autenticador na tela atual e devolve o segredo e os códigos de recuperação. */
export async function configurarAutenticador(page: Page, verificar = false): Promise<{ segredo: string; codigos: string[] }> {
  await expect(page.getByRole('heading', { name: 'Configurar autenticador' })).toBeVisible();
  if (verificar) await auditar(page, 'Configurar autenticador');
  await page.getByText('Não consigo ler o código').click();
  const segredo = (await page.locator('details code').innerText()).trim();
  await page.getByLabel(/Digite o código de 6 dígitos/).fill(await codigoTotp(segredo));
  await page.getByRole('button', { name: 'Confirmar autenticador' }).click();
  await expect(page.getByRole('heading', { name: 'Códigos de recuperação' })).toBeVisible();
  if (verificar) await auditar(page, 'Códigos de recuperação');
  await page.getByRole('button', { name: 'Gerar meus códigos' }).click();
  const lista = page.getByRole('list', { name: 'Códigos de recuperação' });
  await expect(lista).toBeVisible();
  if (verificar) await auditar(page, 'Códigos de recuperação gerados');
  const codigos = await lista.getByRole('listitem').allInnerTexts();
  expect(codigos).toHaveLength(10);
  await page.getByLabel('Guardei os códigos num lugar seguro.').check();
  await page.getByRole('link', { name: 'Continuar' }).click();
  return { segredo, codigos };
}

export async function confirmarSegundoFator(page: Page, segredo: string) {
  await expect(page.getByRole('heading', { name: 'Código do autenticador' })).toBeVisible();
  await page.getByLabel('Código do autenticador').fill(await codigoTotp(segredo));
  await page.getByRole('button', { name: 'Confirmar' }).click();
}

export async function sair(page: Page) {
  await page.getByRole('button', { name: 'Sair' }).filter({ visible: true }).first().click();
  await expect(page).toHaveURL(/\/entrar/);
}

/** Link do convite no e-mail entregue à caixa local (Mailpit). */
export async function linkDoConvite(email: string): Promise<string> {
  for (let tentativa = 0; tentativa < 20; tentativa++) {
    const busca = (await (await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`)).json()) as {
      messages: { ID: string }[];
    };
    const id = busca.messages[0]?.ID;
    if (id) {
      const mensagem = (await (await fetch(`${MAILPIT}/api/v1/message/${id}`)).json()) as { Text: string };
      const link = /https?:\/\/\S+\/convite\/[A-Za-z0-9_-]+/.exec(mensagem.Text)?.[0];
      if (link) return link;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Nenhum convite chegou para ${email}.`);
}
