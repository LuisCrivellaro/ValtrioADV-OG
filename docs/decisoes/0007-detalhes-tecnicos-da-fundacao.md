# 0007 — Detalhes técnicos da fundação

- **Data:** 06/12/2026
- **Status:** confirmada pelo dono

## Contexto

Com a stack ([0001](0001-stack-do-produto.md)), a hospedagem ([0002](0002-hospedagem-e-ambientes.md)) e a [especificação da fundação](../modulos/fundacao.md) aprovadas, faltavam quatro escolhas para começar o código: base dos componentes de interface, ferramentas de teste, e-mail transacional e organização do repositório.

## Escolhas

| Tema | Escolha | Alternativas avaliadas |
|---|---|---|
| Interface | **Tailwind CSS v4 + shadcn/ui** (componentes copiados para o repositório, sobre Radix), restilizados com a identidade do Valtrio | Mantine; componentes próprios sobre React Aria |
| Testes | **Vitest** para regras de negócio e para testes de RLS contra o Supabase local; **Playwright** para fluxos de ponta a ponta | Vitest + pgTAP + Playwright; só Vitest |
| E-mail transacional | **Resend**, atrás de um adaptador de e-mail | Amazon SES São Paulo; Postmark |
| Repositório | **npm workspaces + Turborepo**, no mesmo repositório da landing | pnpm + Turborepo; repositório separado |

## Estrutura do repositório

| Pasta | Conteúdo |
|---|---|
| `apps/site` | Landing comercial (Astro), já existente |
| `apps/web` | Produto (Next.js) |
| `apps/worker` | Tarefas longas; criada quando houver a primeira (não há na Fase 2) |
| `packages/dominio` | Regras de negócio puras em TypeScript, sem framework nem provedor |
| `packages/db` | Migrações, políticas RLS, dados fictícios de teste e tipos gerados do banco |
| `packages/ui` | Componentes de interface do produto |

## Por que

- shadcn/ui entrega acessibilidade de teclado e leitor de tela pronta, mantém o código no repositório e usa o mesmo Tailwind da landing. A concepção anterior também o usava; a escolha foi reavaliada pelos méritos (regra 4 do CLAUDE.md).
- Vitest com banco local testa o isolamento entre escritórios na mesma linguagem das regras. O Playwright automatiza os critérios de aceite de ponta a ponta e de acessibilidade.
- Resend é o mais simples de configurar. Os e-mails levam só nome, e-mail e link, e o adaptador permite trocar por SES São Paulo se a política de LGPD pedir.
- Manter npm evita migrar a landing; o Turborepo dá cache de build e testes entre pacotes.

## Consequências

- O Supabase local precisa de Docker na máquina de desenvolvimento.
- Os servidores do Resend ficam fora do Brasil: isso entra na lista de transferências internacionais da política de privacidade (CLAUDE.md, seção 12, item 19).
- Ainda pendentes: provedor e fila do worker, domínio, backup e restauração.
