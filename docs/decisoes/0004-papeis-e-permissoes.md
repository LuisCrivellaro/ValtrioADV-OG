# 0004 — Papéis e permissões

- **Data:** 06/12/2026
- **Status:** confirmada pelo dono

## Contexto

Os papéis da operação anterior (advogada sênior, advogado júnior, atendente, operações, administrador) eram de um escritório só. O produto precisa de papéis genéricos e das regras herdadas: só papel jurídico aprova checklist, minuta e protocolo; a aprovação é validada no servidor; ninguém altera o próprio papel.

## Opções avaliadas

1. Papéis padrão no lançamento e papéis personalizados depois.
2. Papéis padrão e personalizados desde o início.
3. Só papéis fixos, sem personalização prevista.

## Escolha

Opção 1.

Papéis padrão no lançamento (nomes de trabalho, a refinar na especificação da Fase 2):

| Papel | Papel jurídico | Visão padrão |
|---|---|---|
| Administrador | Não | Escritório inteiro (configurações, equipe, log) |
| Advogado responsável | Sim | Escritório inteiro |
| Advogado | Sim | Próprios casos |
| Atendente | Não | Próprios atendimentos |
| Operações | Não | Próprios casos |

- **Papel jurídico** é um atributo do papel. Só ele libera aprovação de checklist, minuta e protocolo, sempre conferida no servidor.
- Uma pessoa pode acumular papéis (por exemplo, advogado responsável e administrador).
- Ninguém altera o próprio papel. Mudanças de papel são registradas no log de auditoria.
- Papéis personalizados, com permissões escolhidas uma a uma, ficam para uma fase posterior, possivelmente ligados a um plano.

## Por que

Permite lançar com segurança nos portões jurídicos e testar o modelo com escritórios reais antes de abrir personalização. O desenho por permissões (o papel é um conjunto de permissões) deixa a personalização futura sem refazer a base.

## Consequências

- O banco guarda permissões e papéis como dados, não como regras fixas no código.
- A matriz completa de permissões por papel será escrita na especificação de Configurações (`docs/modulos/`) antes da implementação.
