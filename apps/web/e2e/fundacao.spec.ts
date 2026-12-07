import { expect, test } from '@playwright/test';
import { auditar } from './acessibilidade';
import { configurarAutenticador, confirmarSegundoFator, entrar, linkDoConvite, sair } from './ajuda';

/**
 * Critério de aceite 5 da fundação: F1 → F2 → F3 → F5 de ponta a ponta, com dados fictícios,
 * Supabase local e a caixa de e-mail local.
 * Critério de aceite 6: cada tela passa pela verificação de acessibilidade em 390 e 1440 px.
 */
test('operador cria escritório, Administrador aceita o convite, entra de novo e convida a equipe', async ({ page }) => {
  test.setTimeout(600_000);
  const sufixo = Date.now().toString(36);
  const escritorio = `Escritório Exemplo ${sufixo}`;
  const emailAdmin = `admin.${sufixo}@exemplo.test`;
  const emailAtendente = `atendente.${sufixo}@exemplo.test`;
  const senhaAdmin = `Exemplo-${sufixo}-2026`;
  const senhaAtendente = `Atende-${sufixo}-2026`;

  // F3 (operador): sem autenticador, a única tela é a de configurar.
  await page.goto('/');
  await expect(page).toHaveURL(/\/entrar/);
  await auditar(page, 'Entrar');
  await entrar(page, 'operador@exemplo.test', 'valtrio-local-2026');
  await configurarAutenticador(page, true);
  await expect(page).toHaveURL(/\/plataforma$/);

  // F1: cria o escritório e o convite do primeiro Administrador.
  await page.getByLabel('Nome do escritório').fill(escritorio);
  await page.getByLabel('E-mail do primeiro Administrador').fill(emailAdmin);
  await page.getByRole('button', { name: 'Criar e convidar' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'criado' })).toContainText('foi aceito pelo provedor');
  await expect(page.getByText(escritorio, { exact: true }).first()).toBeVisible();
  await auditar(page, 'Plataforma › Escritórios');
  await sair(page);

  // F2: aceita o convite criando a conta.
  await page.goto(await linkDoConvite(emailAdmin));
  await expect(page.getByRole('heading', { name: 'Criar sua conta' })).toBeVisible();
  await expect(page.getByText(escritorio, { exact: true }).first()).toBeVisible();
  await auditar(page, 'Convite › Criar sua conta');
  await page.getByLabel('Nome completo').fill('Ana Exemplo');
  await page.getByLabel('Senha', { exact: true }).fill(senhaAdmin);
  await page.getByLabel('Repita a senha').fill(senhaAdmin);
  await page.getByRole('button', { name: 'Criar conta' }).click();
  const { segredo } = await configurarAutenticador(page);
  await expect(page.getByRole('heading', { name: 'Aceitar convite' })).toBeVisible();
  await auditar(page, 'Convite › Aceitar convite');
  await page.getByRole('button', { name: 'Aceitar convite' }).click();
  await expect(page).toHaveURL(/\/configuracoes\/equipe$/);
  await expect(page.getByRole('heading', { name: 'Equipe' })).toBeVisible();
  await expect(page.getByRole('main').getByText('Ana Exemplo')).toBeVisible();

  // F3: sai e entra de novo com senha e código; o escritório é lembrado.
  await sair(page);
  await entrar(page, emailAdmin, senhaAdmin);
  await expect(page.getByRole('heading', { name: 'Código do autenticador' })).toBeVisible();
  await auditar(page, 'Código do autenticador');
  await page.getByRole('link', { name: 'Perdi o autenticador' }).click();
  await expect(page.getByRole('heading', { name: 'Perdi o autenticador' })).toBeVisible();
  await auditar(page, 'Perdi o autenticador');
  await page.getByRole('link', { name: 'Voltar ao código do autenticador' }).click();
  await confirmarSegundoFator(page, segredo);
  await expect(page).toHaveURL(/\/configuracoes\/equipe$/);
  await expect(page.getByText(escritorio).filter({ visible: true }).first()).toBeVisible();

  // F6: uma filial, para as telas mostrarem listas e grupos de filiais.
  await page.goto('/configuracoes/filiais');
  await page.getByRole('region', { name: 'Nova filial' }).getByLabel('Nome').fill('Centro');
  await page.getByRole('button', { name: 'Criar filial' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'criada' })).toBeVisible();
  await page.reload();
  await auditar(page, 'Configurações › Filiais');

  // F5: convida uma atendente; o convite aparece como pendente.
  await page.goto('/configuracoes/equipe');
  await page.getByLabel('E-mail', { exact: true }).fill(emailAtendente);
  await page.getByLabel('Atendente').check();
  await page.getByRole('button', { name: 'Enviar convite' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Convite criado' })).toContainText('foi aceito pelo provedor');
  const pendentes = page.getByRole('region', { name: 'Convites pendentes' });
  await expect(pendentes.getByText(emailAtendente)).toBeVisible();
  await expect(pendentes.getByText('Aguardando')).toBeVisible();
  await auditar(page, 'Configurações › Equipe');
  const linkAtendente = await linkDoConvite(emailAtendente);
  expect(linkAtendente).toContain('/convite/');

  // Menu do celular aberto: os itens também precisam funcionar pelo teclado.
  await page.setViewportSize({ width: 390, height: 900 });
  await page.getByText('Menu', { exact: true }).click();
  await expect(page.getByRole('navigation', { name: 'Principal' }).filter({ visible: true })).toBeVisible();
  await auditar(page, 'Menu do celular aberto', [390]);
  const menu = page.locator('header details');
  await page.getByRole('link', { name: 'Minha conta' }).filter({ visible: true }).focus();
  await page.keyboard.press('Escape');
  await expect(menu).not.toHaveAttribute('open');
  await expect(menu.locator('summary')).toBeFocused();
  // Escolher um item leva à página e fecha o menu.
  await page.getByText('Menu', { exact: true }).click();
  await page.getByRole('link', { name: 'Log de auditoria' }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/configuracoes\/auditoria$/);
  await expect(menu).not.toHaveAttribute('open');
  await page.setViewportSize({ width: 1280, height: 720 });

  // O log registra as ações, com o resultado em texto.
  const eventos = page.getByRole('region', { name: 'Eventos' });
  await expect(eventos.getByText('Convite criado').first()).toBeVisible();
  await expect(eventos.getByText('Convite aceito').first()).toBeVisible();
  await expect(eventos.getByText('Concluído').first()).toBeVisible();
  await auditar(page, 'Configurações › Log de auditoria');

  // Demais telas da fundação.
  for (const [caminho, titulo, tela] of [
    ['/configuracoes/escritorio', escritorio, 'Configurações › Escritório'],
    ['/conta', 'Minha conta', 'Minha conta'],
    ['/conta/autenticador', 'Trocar autenticador', 'Minha conta › Trocar autenticador'],
    ['/escolher-escritorio?trocar=1', 'Escolher escritório', 'Escolher escritório'],
    ['/redefinir-senha', 'Nova senha', 'Nova senha'],
  ] as const) {
    await page.goto(caminho);
    await expect(page.getByRole('heading', { name: titulo, level: 1 })).toBeVisible();
    await auditar(page, tela);
  }
  await page.goto('/configuracoes/equipe');
  await sair(page);

  // A atendente entra no escritório, para o Administrador ter alguém a gerenciar.
  await page.goto(linkAtendente);
  await page.getByLabel('Nome completo').fill('Bia Exemplo');
  await page.getByLabel('Senha', { exact: true }).fill(senhaAtendente);
  await page.getByLabel('Repita a senha').fill(senhaAtendente);
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await configurarAutenticador(page);
  await page.getByRole('button', { name: 'Aceitar convite' }).click();
  await expect(page).toHaveURL(/\/configuracoes\//);
  await sair(page);

  await entrar(page, emailAdmin, senhaAdmin);
  await confirmarSegundoFator(page, segredo);
  await expect(page).toHaveURL(/\/configuracoes\/equipe$/);
  await page.getByRole('link', { name: 'Gerenciar Bia Exemplo' }).click();
  await expect(page.getByRole('heading', { name: 'Bia Exemplo', level: 1 })).toBeVisible();
  await auditar(page, 'Configurações › Equipe › Gerenciar membro');
});

test('sem sessão, páginas internas mandam para a entrada', async ({ page }) => {
  await page.goto('/configuracoes/equipe');
  await expect(page).toHaveURL(/\/entrar\?proximo=%2Fconfiguracoes%2Fequipe/);
  await page.goto('/convite/token-que-nao-existe');
  await expect(page.getByRole('heading', { name: 'Convite não encontrado' })).toBeVisible();
  await auditar(page, 'Convite não encontrado');
  await page.goto('/recuperar-senha');
  await auditar(page, 'Esqueci a senha');
  await page.goto('/link-invalido');
  await auditar(page, 'Link inválido');
});
