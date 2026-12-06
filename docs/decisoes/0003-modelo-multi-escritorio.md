# 0003 — Modelo de multi-escritório e filiais

- **Data:** 06/12/2026
- **Status:** confirmada pelo dono

## Contexto

O CLAUDE.md exige multi-escritório desde o início, com isolamento imposto no banco e não só na interface. Um protótipo anterior previa escritório e filial.

## Opções avaliadas

1. Banco compartilhado com **isolamento por linha (RLS)**, com filiais.
2. Isolamento por linha, sem filiais.
3. Esquema por escritório.
4. Banco por escritório.

## Escolha

Opção 1.

- Um banco PostgreSQL compartilhado. Toda tabela de dado de negócio tem a coluna do escritório (`escritorio_id`), obrigatória.
- Políticas RLS em todas essas tabelas: um usuário só lê e escreve linhas do escritório a que pertence.
- **Filial** é uma unidade opcional dentro do escritório. Casos e membros da equipe podem ser ligados a uma filial para filtrar visão e trabalho. O escritório sem filiais funciona normalmente.
- O isolamento é entre escritórios. A filial organiza e restringe a visão dentro do escritório, mas não é uma fronteira de assinatura nem de cobrança.

## Por que

É o modelo mais simples de operar e de evoluir: uma migração vale para todos os escritórios, e o PostgreSQL garante o isolamento. Prever a filial agora evita migrar dados quando um escritório com mais de uma sede assinar.

## Consequências

- Testes automatizados que provam que um escritório não lê nem altera dados de outro.
- Índices começando por `escritorio_id` nas tabelas grandes.
- Exportação e exclusão de dados por escritório (LGPD) feitas por filtro dessa coluna.
- Se um cliente grande exigir banco próprio por contrato, isso será tratado como exceção futura.
