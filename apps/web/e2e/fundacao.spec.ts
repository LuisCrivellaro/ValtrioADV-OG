import { expect, test } from '@playwright/test';
import { configurarAutenticador, confirmarSegundoFator, entrar, linkDoConvite, sair } from './ajuda';

/**
 * Critério de aceite 5 da fundação: F1 → F2 → F3 → F5 de ponta a ponta, com dados fictícios,
 * Supabase local e a caixa de e-mail local.
 */
test('operador cria escritório, Administrador aceita o convite, entra de novo e convida a equipe', async ({ page }) => {
  const sufixo = Date.now().toString(36);
  const escritorio = `Escritório Exemplo ${sufixo}`;
  const emailAdmin = `admin.${sufixo}@exemplo.test`;
  const emailAtendente = `atendente.${sufixo}@exemplo.test`;
  const senhaAdmin = `Exemplo-${sufixo}-2026`;

  // F3 (operador): sem autenticador, a única tela é a de configurar.
  await page.goto('/');
  await expect(page).toHaveURL(/\/entrar/);
  await entrar(page, 'operador@exemplo.test', 'valtrio-local-2026');
  await configurarAutenticador(page);
  await expect(page).toHaveURL(/\/plataforma$/);

  // F1: cria o escritório e o convite do primeiro Administrador.
  await page.getByLabel('Nome do escritório').fill(escritorio);
  await page.getByLabel('E-mail do primeiro Administrador').fill(emailAdmin);
  await page.getByRole('button', { name: 'Criar e convidar' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'criado' })).toContainText('foi aceito pelo provedor');
  await expect(page.getByText(escritorio, { exact: true }).first()).toBeVisible();
  await sair(page);

  // F2: aceita o convite criando a conta.
  await page.goto(await linkDoConvite(emailAdmin));
  await expect(page.getByRole('heading', { name: 'Criar sua conta' })).toBeVisible();
  await expect(page.getByText(escritorio, { exact: true }).first()).toBeVisible();
  await page.getByLabel('Nome completo').fill('Ana Exemplo');
  await page.getByLabel('Senha', { exact: true }).fill(senhaAdmin);
  await page.getByLabel('Repita a senha').fill(senhaAdmin);
  await page.getByRole('button', { name: 'Criar conta' }).click();
  const { segredo } = await configurarAutenticador(page);
  await expect(page.getByRole('heading', { name: 'Aceitar convite' })).toBeVisible();
  await page.getByRole('button', { name: 'Aceitar convite' }).click();
  await expect(page).toHaveURL(/\/configuracoes\/equipe$/);
  await expect(page.getByRole('heading', { name: 'Equipe' })).toBeVisible();
  await expect(page.getByRole('main').getByText('Ana Exemplo')).toBeVisible();

  // F3: sai e entra de novo com senha e código; o escritório é lembrado.
  await sair(page);
  await entrar(page, emailAdmin, senhaAdmin);
  await confirmarSegundoFator(page, segredo);
  await expect(page).toHaveURL(/\/configuracoes\/equipe$/);
  await expect(page.getByText(escritorio).filter({ visible: true }).first()).toBeVisible();

  // F5: convida uma atendente; o convite aparece como pendente.
  await page.getByLabel('E-mail', { exact: true }).fill(emailAtendente);
  await page.getByLabel('Atendente').check();
  await page.getByRole('button', { name: 'Enviar convite' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Convite criado' })).toContainText('foi aceito pelo provedor');
  const pendentes = page.getByRole('region', { name: 'Convites pendentes' });
  await expect(pendentes.getByText(emailAtendente)).toBeVisible();
  await expect(pendentes.getByText('Aguardando')).toBeVisible();
  expect(await linkDoConvite(emailAtendente)).toContain('/convite/');

  // O log registra as ações, com o resultado em texto.
  await page.getByRole('link', { name: 'Log de auditoria' }).filter({ visible: true }).click();
  const eventos = page.getByRole('region', { name: 'Eventos' });
  await expect(eventos.getByText('Convite criado').first()).toBeVisible();
  await expect(eventos.getByText('Convite aceito').first()).toBeVisible();
  await expect(eventos.getByText('Concluído').first()).toBeVisible();
});

test('sem sessão, páginas internas mandam para a entrada', async ({ page }) => {
  await page.goto('/configuracoes/equipe');
  await expect(page).toHaveURL(/\/entrar\?proximo=%2Fconfiguracoes%2Fequipe/);
  await page.goto('/convite/token-que-nao-existe');
  await expect(page.getByRole('heading', { name: 'Convite não encontrado' })).toBeVisible();
});
