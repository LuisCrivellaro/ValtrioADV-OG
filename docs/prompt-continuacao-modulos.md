# Prompt de continuação: telas dos módulos na demonstração `/sistema`

> Arquivo temporário de passagem de trabalho entre sessões de IA. Apague quando a tarefa terminar.
> Escrito em 06/12/2026, com o trabalho interrompido no meio a pedido do dono.

## Como usar

Cole o bloco abaixo numa nova sessão do Claude Code aberta na raiz do repositório.

---

```text
Você vai continuar uma tarefa interrompida no repositório do Valtrio ADV.

Antes de tudo, leia por inteiro:
1. CLAUDE.md (regras invioláveis, decisões e diretrizes; ele prevalece sobre qualquer outra coisa).
2. docs/demonstracao-sistema.md (escopo da demonstração /sistema, já atualizado com as telas dos módulos).
3. docs/prompt-continuacao-modulos.md (este arquivo: estado exato do trabalho e o que falta).

O PEDIDO DO DONO
"Tem módulos que fala que faz parte do produto, quero que você faça eles estarem ativos para o cliente poder ver também."
Ou seja: na página /sistema (apps/site), cada item do menu lateral (Atendimento, Clientes, Produção,
Aprovações, Auditoria, Protocolo, Andamentos, Treinamento de IA, Integrações, Configurações) deve abrir
uma tela navegável, no mesmo estilo do painel do Assessor: azul do Valtrio em destaque e bem animado.
Dados sempre fictícios. Nada é enviado, salvo, aprovado ou protocolado de verdade; toda ação mostra um aviso
(toast) dizendo que é simulação. A IA só prepara; quem decide é uma pessoa.

Siga a seção "O que falta" deste arquivo, na ordem. Não faça commit nem push sem o dono pedir.
Termine com um relatório curto em português: o que foi feito, o que foi verificado, o que ficou pendente.
```

---

## Contexto rápido

- A landing comercial fica em `apps/site` (Astro 7, Tailwind CSS v4, TypeScript). `npm run dev` na raiz abre em `http://localhost:4321`; `npm run build` roda `astro check` e o build estático.
- `/sistema` é uma página da landing (`apps/site/src/pages/sistema.astro`), só frontend. Antes desta tarefa ela tinha só o painel do Assessor; os outros itens do menu davam um aviso de "ainda não está na demonstração".
- Último commit publicado: `e70e8cf Cria a demonstração navegável do painel em /sistema`. Tudo o que está descrito abaixo ainda **não** foi commitado.

## O que já foi feito (não refaça)

1. **Documentação** — `docs/demonstracao-sistema.md` ganhou a seção "Telas dos módulos", com uma tabela do que cada tela mostra e qual interação tem. Use essa tabela como especificação.
2. **Dados fictícios** — `apps/site/src/content/sistema-modulos.ts`: conversas, mensagens prontas, clientes (CPF e telefone mascarados), produção (checklist, pastas, minuta com marcadores), aprovações (3 itens, iguais ao contador do menu), 16 categorias da auditoria e 2 mudanças propostas, fila e etapas do protocolo, andamentos (CNJ com tribunal "00", que não existe), agentes de IA com testes, integrações (provedor "a definir"), dados do escritório com marcadores, equipe com papéis de exemplo, preferências e log de auditoria inicial.
3. **Componentes das telas** — `apps/site/src/components/app/modulos/`:
   `ModuleHead.astro` (cabeçalho comum), `Atendimento.astro`, `Clientes.astro`, `Producao.astro`, `Aprovacoes.astro`, `Auditoria.astro`, `Protocolo.astro`, `Andamentos.astro`, `Treinamento.astro`, `Integracoes.astro`, `Configuracoes.astro`.
   Cada um é uma `<section class="sx-view" data-view="<id>" data-search-hint="…" hidden>`, com título `h1#sx-<id>-title` (tabindex -1).
4. **Página** — `apps/site/src/pages/sistema.astro` já importa e monta as 10 telas dentro de `main#conteudo.sx-body`. O Assessor virou `<section class="sx-view sx-view--assessor" data-view="assessor">` envolvendo `AppMain` e `AppAside`. A página também importa `@/styles/app-modulos.css`, **que ainda não existe** (o build quebra até ele ser criado).
5. **Menu lateral** — `AppSidebar.astro`: os itens viraram links `<a href="#<id>" class="sx-nav-item" data-module="<id>">`. Os contadores têm `data-nav-count="<id>"`. Agora há **uma única** pílula `[data-nav-pill]`, filha direta do `<nav>` (antes ficava dentro do primeiro `ul`), para deslizar também até os itens de "Ajustes".
6. **Barra superior** — `AppTopbar.astro`: a trilha mostra "Escritório Exemplo › [ícone] Módulo". Os ícones de todos os módulos estão renderizados com `data-crumb-icon="<id>"` (só o do Assessor visível), e o nome fica em `[data-crumb]`.
7. **Scripts novos** (prontos, ainda não ligados a nada):
   - `apps/site/src/scripts/sx/ui.ts`: `$`, `$$`, `reduce`, `easing`, `wait`, `clock`, `bump`, `toast`, `placeX`, `navCount(id, delta)`, `audit(action, result)` (dispara o evento `sx:audit`), `refreshEmpties(root)` (mostra `[data-q-empty]` quando todos os `[data-q]` do mesmo pai estão com `data-hidden` ou `data-filtered`), `flipList`, `removeItem`.
   - `apps/site/src/scripts/sx/modulos.ts`: o comportamento de cada tela. Exporta `initModules()`, que liga todas e devolve `Record<id, (instant: boolean) => void>`, o que rodar quando a tela aparece. Eventos usados entre telas:
     - `sx:audit` → a tela de Configurações acrescenta a linha no log de auditoria;
     - `sx:approved` `{ id, from }` → Produção e Aprovações ficam em sincronia na checklist `a1`;
     - `sx:aprov` (detail = delta, ex.: -1) → **o Assessor precisa ouvir** para ajustar "esperam a sua aprovação" e o indicador "Aguardando aprovação".
   - A última linha de `modulos.ts` (`export { easing };`) é desnecessária e pode ser removida.

## O que falta

### 1. Ligar o roteador e a busca em `apps/site/src/scripts/sistema.ts`

Esse arquivo ainda é o da versão anterior (só Assessor). Ajuste sem quebrar o que funciona:

- Importar de `./sx/ui` o que hoje está duplicado no arquivo (`$`, `$$`, `toast`, `placeX`, `reduce`, `easing`, `clock`) e importar `initModules` de `./sx/modulos`.
- **Roteador por hash**: as telas são `[data-view]`. Ler `location.hash` (sem `#`). Se não for um id de tela conhecido, ignorar: o link de pular conteúdo usa `#conteudo`. Sem hash, abrir `assessor`. Ouvir `hashchange`. Ao trocar de tela:
  - esconder as outras (`hidden`);
  - pôr `aria-current="page"` só no `[data-module]` certo e mover a pílula do menu;
  - atualizar a trilha (`[data-crumb]` e o `[data-crumb-icon]` visível);
  - trocar o placeholder da busca por `data-search-hint` da tela e limpar a busca;
  - atualizar `document.title` (ex.: "Atendimento · Demonstração · Valtrio ADV");
  - rolar para o topo e focar o `h1` da tela (`preventScroll`). No Assessor, o `h1` é `#sx-hello-title`: dê `tabindex="-1"` a ele;
  - chamar o "show" da tela devolvido por `initModules()`. No Assessor, reposicionar as pílulas de filtros e abas e a linha do "agora", porque elas não medem nada enquanto escondidas;
  - fechar o menu no celular. O clique num `[data-module]` também chama `setMenu(false)`.
- **Remover** o handler antigo que dava o toast "O módulo X faz parte do produto, mas ainda não está nesta demonstração." Os itens agora são `<a>`, não `<button>`.
- **Pílula do menu**: trocar `placeY` por um cálculo relativo ao `<nav>`: `top = alvo.getBoundingClientRect().top - nav.getBoundingClientRect().top`, mais a altura do alvo. Há uma pílula só (`[data-nav-pill]`, dentro do `<nav>`).
- **Busca genérica**: fora do Assessor, `applySearch()` deve marcar `data-hidden` nos `[data-q]` da tela ativa que não contêm o texto e depois chamar `refreshEmpties(tela)`. No Assessor, manter a lógica atual (cartões, linhas da tabela).
- **Contadores e log a partir do Assessor**: no clique "Enviar para revisão", `navCount('aprovacoes', 1)` e `audit(...)`. Em "Aprovar", `navCount('aprovacoes', -1)` e `audit(...)`.
- **Ouvir `sx:aprov`**: ajustar `[data-waiting]` e `adjustKpi('aprov', delta)`.
- **Simulação ao vivo** (`arrive()`): só rodar com o Assessor visível.
- `layout(instant)` no carregamento, ao terminar de carregar as fontes e no `resize`: posicionar a pílula do menu e, conforme a tela ativa, as pílulas do Assessor ou o "show" da tela.

### 2. Criar `apps/site/src/styles/app-modulos.css`

Ele precisa estilizar todas as classes `sx-*` usadas nas telas que ainda não existem em `app.css`. Para listar as que faltam:

```bash
cd apps/site/src && grep -oh "sx-[a-z0-9-]*" components/app/modulos/*.astro scripts/sx/*.ts | sort -u > /tmp/used.txt && grep -oh "\.sx-[a-z0-9-]*" styles/app.css | sed 's/^\.//' | sort -u > /tmp/def.txt && comm -23 /tmp/used.txt /tmp/def.txt
```

Ignore ids como `sx-atendimento-title` e prefixos como `sx-msg--` ou `sx-draft-` (as classes reais são `sx-msg--cliente|assistente|equipe|sistema` e `sx-draft-head|p|h|box`).

Regras de estilo:
- **Tokens e paleta**: use os tokens de `src/styles/global.css` (`--color-ink`, `--color-accent`, `--color-accent-ink`, `--color-glow`, `--color-tint`, `--color-canvas`, `--color-line`, `--color-muted`, `--color-brand-100/300/700`, e o alerta coral `--color-alert*`, que é exceção semântica).
  - O Tailwind v4 **não emite** variáveis de tema que nenhuma classe usa: `--color-brand-400` não existe na página. Use um valor de reserva, `var(--color-brand-400, #3781fc)`.
  - Não invente cores fora da paleta documentada em `docs/design-system.md`.
- **Componentes e animações para reaproveitar**: `.sx-panel`, `.chip`, `.sx-act`, `.sx-act--approve`, `.sx-tabs`, `.sx-tabs-pill`, `.sx-stage-bar`, `.sx-live-dot`, as keyframes de `app.css` (`sx-enter`, `sx-card-in`, `sx-bump`, `sx-glow`, `sx-spin`, `sx-bounce`, `sx-grow-x`) e `[data-enter]` com `--d` para a entrada escalonada.
  - Telas que voltam a aparecer reiniciam as animações CSS sozinhas, porque saem de `display: none`.
- **Regras gerais**:
  - `[data-q][data-hidden]` e `[data-filtered]` → `display: none`.
  - `.sx-nav-count.is-bump` → animação `sx-bump`.
- **Mova a grade do Assessor**: em `app.css`, a grade de duas colunas (`minmax(0,1fr) 340px` a partir de 1280 px) está em `.sx-body`. Passe-a para `.sx-view--assessor` e deixe `.sx-body` só com padding e largura máxima. O `[hidden]` do preflight do Tailwind tem `!important`, então uma tela com `display: grid` continua escondida quando precisa.
- **Pontos de atenção por tela**:
  - **Seletor de modo da assistente** (`.sx-seg`): três botões de mesma largura (grade de 3 colunas). A pílula `.sx-seg-pill` usa `width: calc(100% / 3)` e `transform: translateX(calc(var(--i) * 100%))`. Com `[data-taken]`, ela fica apagada e com aparência desativada.
  - **Atendimento**:
    - `.sx-chat` em grade de 3 colunas no desktop largo (fila, conversa, dados) e 2 colunas no tablet; no celular, empilhada.
    - `.sx-msgs` com altura máxima e rolagem própria.
    - As bolhas do cliente ficam à esquerda; as da equipe e da assistente, à direita, com azul.
    - A mensagem do sistema fica centralizada, como faixa discreta.
    - `.is-live` entra com animação; `.sx-bubble--typing` tem três pontinhos com `sx-bounce`.
    - O hint do composer em estado `.is-warn` usa a cor de alerta.
  - **Aprovações**: o `.sx-stamp` fica escondido e, em `.is-decided`, entra como carimbo (escala grande para 1, leve rotação, opacidade). Há variações `.is-approve` (azul), `.is-fix` e `.is-reject` (alerta). Este é o "selo/carimbo" citado no CLAUDE.md, seção 9, como candidato a assinatura visual.
  - **Auditoria**:
    - `.sx-cat` alterna os ícones `.sx-cat-ico--ok` e `--flag` conforme `.is-ok` ou `.is-flag`; `.is-kept` é a pendência mantida pelo advogado.
    - Ao abrir a tela, uma linha de varredura desce sobre `.sx-cats` uma vez, e as categorias entram em sequência pelo `--k`.
    - O anel `.sx-score-bar` usa `--len` e `--val`, como o `.sx-ring-bar` do Assessor.
    - O diff tem linha removida (`.sx-diff-del`, riscada) e linha nova (`.sx-diff-ins`, em azul claro).
  - **Protocolo**: `.sx-stepper-wrap` com trilho (`.sx-stepper-track i`, largura `calc(var(--p) * 100%)`) e quatro bolinhas (`.is-done` mostra o ícone de check, `.is-current` brilha). `.is-armed` no botão indica o segundo passo da confirmação. `.sx-waiting` tem o ícone de ampulheta girando devagar.
  - **Produção**:
    - `.sx-paper` imita uma folha; os blocos `[data-draft-block]` só aparecem com `.is-in` (revelação em sequência).
    - `mark.sx-ph` e `.sx-ph-text` destacam marcadores como `[OAB/UF Nº]`.
    - `.sx-folder.is-internal` fica visualmente separado, porque não vai ao juízo.
    - `.sx-steps` indica Checklist → Minuta → Exportação com `.is-done` e `.is-current`.
    - O botão com `.is-busy` mostra um spinner.
  - **Integrações**: cada status tem cor **e texto**:
    - `.is-ok`, azul;
    - `.is-pending`, neutro;
    - `.is-error`, alerta;
    - `.is-off`, apagado;
    - `.is-future`, tracejado.

    `.is-checking` gira o ícone do botão. `.is-flash` dá um brilho curto no cartão.
  - **Configurações**: `.sx-switch` (com `.is-on` e `.is-locked`), `.sx-tab-badge` (contador no botão do log), `tr.is-new` (realce que some) e `.sx-result.is-ok` / `.is-fail`.
  - **Classes de reação**: `.is-stamp`, `.is-ready`, `.is-flash` e `.is-filled` são animações curtas disparadas por `bump()`.
- **Acessibilidade e movimento**: o estado nunca é indicado só por cor (sempre há texto ou ícone), o contraste mínimo é 4,5:1, o tamanho mínimo de texto é 12 px e o `focus-visible` precisa ficar claro. O `global.css` já corta as durações com `prefers-reduced-motion`.
- **Responsivo**: de 390 px a 1440 px, sem rolagem horizontal. O menu lateral vira gaveta abaixo de 1024 px. Todas as grades das telas precisam ter `minmax(0, 1fr)` e `min-width: 0`.

### 3. Verificar

- Rodar `npm run build` na raiz, com zero erros. `Icon.astro` lança erro se um nome de ícone do Lucide não existir.
- Abrir `http://localhost:4321/sistema` e passar por cada tela pelo menu e por endereço direto (`/sistema#auditoria`). Testar:
  - **Navegação**: o botão voltar do navegador; a gaveta do menu no celular; a busca em cada tela.
  - **Assessor**: continua igual (filtros, abas, cartões, simulação ao vivo).
  - **Atendimento**:
    - trocar de conversa; mudar o modo da assistente; assumir e devolver a conversa;
    - mensagem pronta com `{data_e_hora}` bloqueia o envio; enviar mostra "não enviada · demonstração";
    - a assistente responde sozinha na primeira conversa poucos segundos depois de abrir a tela.
  - **Produção**: "Iniciar produção" só libera depois de aprovar a checklist. Aprovar lá também tira o item `a1` de Aprovações, e o contrário também vale.
  - **Aprovações**: o carimbo anima; o item sai da lista; o contador do menu e o "esperam a sua aprovação" do Assessor diminuem.
  - **Auditoria**: aceitar ou rejeitar as duas mudanças libera "Validar auditoria", e o anel atualiza.
  - **Protocolo**: as etapas avançam; a confirmação é em dois passos; o fim é "Aguardando o recibo do tribunal", nunca sucesso.
  - **Andamentos**: filtros; marcar como lido; concluir; aprovar o aviso.
  - **Treinamento de IA**: o teste digita a resposta; a regra de aprovação humana aparece travada.
  - **Integrações**: "Verificar conexão" e "Verificar todas".
  - **Configurações**: abas com pílula; interruptores; as ações das outras telas aparecem no log de auditoria, com contador na aba.
- Capturar telas em 1440, 900 e 390 px. A tela de captura embutida às vezes não repinta depois de rolar; um Chrome headless via DevTools Protocol resolve. Confirmar que `document.documentElement.scrollWidth` é igual a `innerWidth`.
- Conferir que o console não tem erros.

### 4. Documentar e relatar

- `docs/demonstracao-sistema.md`:
  - acrescentar em "Regras do produto que a demonstração respeita": aprovação presa à versão; protocolo sem recibo não é sucesso; originais nunca alterados; campos obrigatórios bloqueiam o envio de mensagem pronta;
  - conferir se a tabela das telas bate com o que foi feito.
- `CLAUDE.md`:
  - seção 2: dizer que a demonstração agora tem todas as telas dos módulos;
  - seção 10: incluir `src/components/app/modulos`, `src/content/sistema-modulos.ts`, `src/scripts/sx/` e `src/styles/app-modulos.css`.
- `README.md`: ajustar as menções à demonstração (status no topo, seção 17 e tabela da seção 19), se precisar.
- Apagar este arquivo (`docs/prompt-continuacao-modulos.md`) quando terminar.
- Relatório final em português. Pontos a sinalizar ao dono:
  - a demonstração não define a stack nem as telas finais do produto;
  - os papéis em Configurações são exemplos (decisão pendente, seção 12, item 4);
  - a assistente aparece só como "Assistente", porque o nome "Ana" é decisão pendente;
  - os provedores de integração aparecem como "a definir";
  - o CLAUDE.md, seção 9, pede movimento contido no app real, e a demonstração é animada a pedido do dono.

## Regras que não podem ser quebradas nesta tarefa

- Só dados fictícios. Nenhuma marca, nome, telefone ou dado do escritório de origem (CLAUDE.md, seção 3).
- Nada simulado aparece como envio, assinatura, cobrança ou protocolo real.
- Não inventar funcionalidade que não esteja no README, seção 8.
- Não mudar a landing (`/`) além do que for necessário.
- Não fazer commit, push nem reescrever histórico sem o dono pedir.
