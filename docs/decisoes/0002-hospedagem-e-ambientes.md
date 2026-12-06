# 0002 — Hospedagem e ambientes

- **Data:** 06/12/2026
- **Status:** confirmada pelo dono

## Contexto

A stack escolhida ([0001](0001-stack-do-produto.md)) é Next.js + Supabase + um worker Node. Os dados são pessoais e processuais, sujeitos à LGPD; mantê-los no Brasil simplifica a conformidade.

## Opções avaliadas

1. **Vercel + Supabase em São Paulo + worker em plataforma gerenciada.**
2. **Tudo na AWS São Paulo** (RDS, S3, filas, contêineres).
3. Decidir a hospedagem só na Fase 2.

## Escolha

Opção 1.

- **Aplicação web:** Vercel, com as funções de servidor na região de São Paulo.
- **Banco, autenticação e arquivos:** Supabase, região de São Paulo.
- **Worker:** plataforma gerenciada de contêineres (Railway ou Fly, a escolher na Fase 2), na região mais próxima disponível.
- **Ambientes:** desenvolvimento local (Supabase local), homologação e produção, cada um com projeto e segredos próprios. Dados reais só em produção.

## Por que

Pouca operação de infraestrutura e custo baixo no começo, com dados armazenados no Brasil. A troca para outra nuvem continua possível porque o banco é PostgreSQL padrão e a aplicação não depende de recursos exclusivos da Vercel.

## Consequências

- Segredos ficam nos painéis de cada provedor, nunca no repositório.
- Migrações de banco versionadas no repositório e aplicadas em homologação antes de produção.
- Pendente na Fase 2: provedor do worker, domínio do produto e estratégia de backup e restauração.
