# 0001 — Stack do produto

- **Data:** 06/12/2026
- **Status:** confirmada pelo dono

## Contexto

O produto precisa de multi-escritório com isolamento no banco, login, armazenamento privado de documentos, operações sensíveis só no servidor e tarefas longas (IA, processamento de documentos, integrações). A concepção anterior usava React, TypeScript, Tailwind, shadcn/ui e Supabase; a regra 4 do CLAUDE.md exige que qualquer escolha seja reavaliada, não herdada. A landing (`apps/site`) já é TypeScript em workspaces npm.

## Opções avaliadas

1. **TypeScript + Next.js + Supabase** (PostgreSQL com RLS, autenticação, armazenamento), com um serviço Node à parte para tarefas longas.
2. **TypeScript + Next.js + backend Node próprio + PostgreSQL gerenciado** (Neon ou RDS), com biblioteca de login própria.
3. **Python (FastAPI) + PostgreSQL + React.**

## Escolha

Opção 1.

- **Linguagem:** TypeScript em todo o produto.
- **Aplicação web:** Next.js. Funções de servidor (rotas e ações) são a fronteira: IA, integrações e operações sensíveis só rodam ali.
- **Banco:** PostgreSQL gerenciado pelo Supabase, com isolamento por linha (RLS). Ver [0003](0003-modelo-multi-escritorio.md).
- **Autenticação:** Supabase Auth. Papéis e permissões ficam no banco, sob controle do servidor. Ver [0004](0004-papeis-e-permissoes.md).
- **Arquivos:** Supabase Storage em buckets privados.
- **Tarefas longas:** serviço Node separado (worker), fora do limite de tempo das funções web.
- **Regras de negócio:** pacotes TypeScript puros, testáveis e sem dependência de framework ou provedor.
- **Provedores externos:** atrás de adaptadores, inclusive o próprio Supabase onde for viável (armazenamento, por exemplo).

## Por que

É o caminho mais curto até a Fase 2 (fundação): RLS, login e armazenamento privado já vêm prontos, com região em São Paulo. Um só idioma no front e no back permite compartilhar tipos e regras. A dependência do fornecedor é reduzida pelos adaptadores e pelo fato de o banco ser PostgreSQL padrão.

## Consequências

- O isolamento entre escritórios depende de políticas RLS corretas: elas precisam de testes automatizados.
- A chave de serviço do Supabase (que ignora RLS) só existe no servidor e no worker, e o uso dela fica restrito e registrado.
- Ficam para a Fase 2: biblioteca de componentes da interface, estrutura do monorepo do produto (`apps/` e `packages/`), framework de testes e a ferramenta de filas do worker.
- A landing continua em Astro; esta decisão vale para o produto.
