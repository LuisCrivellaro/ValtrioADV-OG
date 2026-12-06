# 0005 — Identidade visual: assinatura e tema

- **Data:** 06/12/2026
- **Status:** parcialmente confirmada (a tipografia continua pendente)

## Contexto

As cores já estão definidas (paleta do dono, ver [`docs/design-system.md`](../design-system.md)). Faltavam a tipografia definitiva e a assinatura visual. As duas propostas visuais anteriores convergiam num "selo" ou "carimbo" para marcar decisões humanas, e a demonstração `/sistema` já usa esse carimbo em Aprovações.

## Escolha

- **Assinatura visual: o carimbo.** Toda decisão humana (aprovado, aguardando, ajustar, recusado, vencido) é marcada por um selo, sempre com texto e ícone, nunca só por cor.
- **Tema:** escuro por padrão, com o azul do Valtrio, coerente com a landing.
- **Tipografia: pendente.** Será decidida nas primeiras telas reais da Fase 2, comparando Inter (padrão provisório, igual à landing), IBM Plex Sans + Plex Mono e Geist + Geist Mono. Algarismos de largura fixa para CPF, CNJ, prazos e valores são obrigatórios em qualquer escolha.

## Consequências

- O carimbo vira componente do sistema de design do produto, com estados e regras de acessibilidade documentados.
- Até a escolha da tipografia, o produto usa Inter.
- As regras de contenção da seção 9 do CLAUDE.md continuam valendo para o app real: o movimento da demonstração não é referência para o produto.
