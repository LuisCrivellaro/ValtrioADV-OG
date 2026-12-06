# Design system da landing page

Este documento descreve o visual da landing page do Valtrio ADV (`apps/site`). Para o produto, a assinatura visual (o carimbo) e o tema escuro já foram decididos ([decisão 0005](decisoes/0005-identidade-visual.md)); a tipografia definitiva ainda é uma [decisão pendente](../CLAUDE.md#12-decisões-pendentes). O que está aqui vale para a landing e serve de ponto de partida para o produto.

## Origem

- **Estrutura, composição, tipografia, espaçamento e movimento:** template Metrivo (Framer), recriado em código. A ordem das seções (hero, 00 a 11, rodapé) é a mesma do template.
- **Cores:** exclusivamente da paleta de referência indicada pelo dono (Pin do Pinterest 1117385357585818553). Nenhuma cor do Metrivo foi mantida, exceto o vermelho de alerta (ver Exceções).

## Paleta de referência

| Token | Valor | Observação |
|---|---|---|
| `brand-black` | `#000000` | fundo da referência |
| `brand-900` | `#03195b` | |
| `brand-700` | `#0b2cb1` | |
| `brand-500` | `#1951fc` | |
| `brand-400` | `#3781fc` | |
| `brand-300` | `#6ab9fe` | a legenda do Pin mostra `#3781fc` também no quinto tom; a amostragem dos pixels dá `#6ab9fe`, que foi usado |
| `brand-100` | `#cbe9fd` | |

## Mapeamento dos papéis do Metrivo

| Papel | Metrivo | Valtrio | Uso |
|---|---|---|---|
| `ink` | `#10372A` | `#03195b` | texto principal, superfícies escuras, botão principal |
| `accent` | `#2F8F62` | `#1951fc` | preenchimentos de destaque |
| `accent-ink` | `#21744E` | `#0b2cb1` | texto de destaque em fundo claro |
| `glow` | `#8FD3AE` | `#6ab9fe` | destaque sobre fundo escuro |
| `tint` | `#E4F5EB` | `#e5f4fe` | selos, realces claros |
| `canvas` | `#F2F4EF` | `#f4faff` | fundo da página |
| `line` | `#D5DED3` | `#e1e3eb` | bordas |
| `line-strong` | `#C9D3CC` | `#cfd3e0` | bordas fortes, trilhos |
| `muted` | `#5D7166` | `#54638f` | texto de apoio |
| `deep` / `night` | `#0A281E` | `#021344` / `#020f37` | fundos mais profundos |
| fundo escuro | gradiente verde | radial `#062079` → `#03195b` → `#021344` | hero, CTA final, cartões escuros |

Os neutros (`canvas`, `line`, `muted`, `subtle`, `ink-2`) são misturas das cores da referência com branco ou preto, sem matiz novo.

## Contraste verificado

| Combinação | Razão |
|---|---|
| `muted` `#54638f` sobre `canvas` | 5,61:1 |
| branco sobre `accent` `#1951fc` | 5,79:1 |
| `glow` `#6ab9fe` sobre `ink` `#03195b` | 7,72:1 |
| `subtle` `#818cad` sobre `canvas` | 3,18:1, só para decoração e metadados grandes, nunca texto corrido |

## Exceções

- **Vermelho de alerta** (`#ff6a5c`, `#a8342a`, `#ffece9`): mantido do Metrivo por ter função semântica (prazo vencido, problema). Não vem da paleta de referência. Se o dono preferir, pode ser trocado por um tom da paleta, com perda do sinal de alerta.
- **Padrões que a skill Taste sinaliza e o template exige:** sombras em cartões e na navbar, filetes divisórios, numeração das seções (00 a 11), gradientes nos fundos escuros e nas composições, cartões com borda de 1 px e o vidro da navbar. Ficam porque a instrução do dono é preservar o template sem redesenho.

## Tipografia e medidas

- Inter Variable (pacote local `@fontsource-variable/inter`, sem CDN).
- Título de seção: `clamp(2rem, 3.6vw, 2.875rem)`, peso 500, `-0.028em`.
- Container de 1200 px úteis; raios de 6 a 32 px; botões com 44 px de altura mínima.
- Números comparáveis com `tabular-nums`.

## Movimento

- Revelação ao rolar (opacidade, deslocamento e desfoque), só com JavaScript ativo.
- Fluxos SVG animados no hero, faixas de ícones em deriva, painel com inclinação ao entrar na tela, etapas fixas em "Como funciona", contadores, letreiro curvo no CTA final.
- `prefers-reduced-motion`: tudo para no estado final e o preloader não aparece.
