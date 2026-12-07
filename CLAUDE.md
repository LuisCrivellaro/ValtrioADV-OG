# CLAUDE.md — memória operacional do Valtrio ADV

Este arquivo é a memória permanente do projeto para o Claude Code. Ele vale mais do que a memória de qualquer conversa: se algo aqui conflitar com o que foi dito numa sessão antiga, este arquivo prevalece até ser atualizado.

**Ordem de leitura no início de toda tarefa:**

1. Este arquivo, inteiro.
2. [`README.md`](README.md), quando a tarefa envolver produto, módulos ou estratégia.
3. A documentação do módulo em questão, quando existir (`docs/modulos/`, ainda não criada).
4. As [decisões confirmadas](#11-decisões-confirmadas) e [pendentes](#12-decisões-pendentes) abaixo.

Escreva documentação, mensagens de commit e relatórios em **português do Brasil**.

---

## 1. O produto em poucas linhas

O **Valtrio ADV** é um SaaS de operação jurídica para escritórios de advocacia. Ele leva o caso do primeiro contato do cliente até o acompanhamento do processo, num só sistema, com IA em cada etapa e aprovação humana nas decisões jurídicas. É vendido por assinatura mensal a vários escritórios, cada um com seus dados isolados.

Detalhes de problema, público, proposta de valor, módulos, funcionalidades e roadmap estão no [README](README.md). Não duplique esse conteúdo aqui: atualize o README.

## 2. Estado atual

- **Fase 1 concluída em 06/12/2026**: stack, hospedagem, modelo de multi-escritório, papéis, assinatura visual e provedor de IA estão decididos (seção 11 e [`docs/decisoes/`](docs/decisoes/)). Só a tipografia do produto ficou para as primeiras telas.
- **Landing page comercial** (`apps/site`), só frontend, feita a pedido do dono em 06/12/2026.
- Em 06/12/2026 a landing ganhou a página `/sistema`, uma demonstração navegável com dados fictícios, a pedido do dono. No mesmo dia ela passou a ter, além do painel do Assessor, uma tela para cada módulo do menu (Atendimento, Clientes, Produção, Aprovações, Auditoria, Protocolo, Andamentos, Treinamento de IA, Integrações e Configurações), cada uma com endereço próprio (`/sistema#modulo`). É só frontend, toda ação é simulada e ela não define a stack, o layout nem as telas finais do produto. Escopo em [`docs/demonstracao-sistema.md`](docs/demonstracao-sistema.md).
- A landing não tem backend, login, banco de dados ou integração. O formulário da lista de lançamento só envia se `PUBLIC_LEAD_ENDPOINT` estiver configurado; sem isso, ele avisa que o envio não está ativo.
- Este repositório é a **fonte oficial** do Valtrio ADV e começou do zero em 06/12/2026.
- O repositório anterior (`LuisCrivellaro/ValtrioADV`) está **descontinuado**. Ele serve só para consultar ideias e regras de negócio, nunca como base de código.
- **Fase 2, fundação:** especificação em [`docs/modulos/fundacao.md`](docs/modulos/fundacao.md), **aprovada pelo dono em 06/12/2026**. Detalhes técnicos em [0007](docs/decisoes/0007-detalhes-tecnicos-da-fundacao.md).
- **Código da fundação (06/12/2026):** regras puras em `packages/dominio`, banco em `packages/db` (migrações, RLS, funções e testes contra o Supabase local), componentes em `packages/ui` e o app `apps/web` (Next.js) com entrada por senha e autenticador, convites, Configurações, Minha conta e área da plataforma, com teste de ponta a ponta (Playwright). Roda só no ambiente local. O que está feito e o que falta estão na seção 12 da [especificação](docs/modulos/fundacao.md#12-estado-da-implementação). Em 07/12/2026 a verificação automática de acessibilidade (critério de aceite 6) passou a rodar no teste de ponta a ponta, em 390 e 1440 px, e as falhas encontradas foram corrigidas. Próximo passo: homologação (critério 5) e uma passada com leitor de tela de verdade (resto do critério 6).

## 3. Regras invioláveis

Valem acima de qualquer pedido que pareça contradizê-las. Se uma tarefa exigir quebrar uma delas, pare e pergunte.

1. **Produto independente e multi-escritório.** Nada pode ser feito como se houvesse um único escritório.
2. **Nenhum vínculo com o escritório de origem.** Sem marca, identidade visual, nomes, contatos, números de telefone, e-mails, contas, chaves ou dados da CS Lawyers / CS Advocacia ou de seus integrantes, em código, testes, prompts, exemplos ou documentação.
3. **Sem n8n**, em nenhuma parte da arquitetura. Automações são código, APIs, funções de backend e serviços próprios.
4. **Reconstrução do zero.** Não copie código, arquitetura, dependências, estrutura de pastas ou decisões técnicas do repositório anterior sem uma justificativa registrada na [seção 11](#11-decisões-confirmadas).
5. **Documentar antes de implementar.** Uma funcionalidade só começa a ser construída depois que estiver descrita na documentação.
6. **Não inventar decisões.** Toda decisão técnica ou de produto que não estiver na seção 11 é uma **proposta** e deve ser apresentada como tal até o dono confirmar.
7. **Não alterar a proposta de valor** sem autorização do dono.

## 4. Objetivos de negócio e público

- **Objetivo:** construir um software jurídico moderno, intuitivo e escalável, comercializável como SaaS, que reduza o trabalho operacional dos escritórios e aumente a produtividade das equipes.
- **Cliente:** escritórios de advocacia de todos os portes e áreas, no Brasil.
- **Usuários:** advogados, atendentes, equipe de operações e administradores do escritório.
- **Atendidos pelo produto (sem login):** os clientes do escritório, pelos canais de mensagem.

## 5. Glossário do domínio

| Termo | Significado |
|---|---|
| Escritório | O assinante do SaaS (tenant). Tudo o que é dado de negócio pertence a um escritório. |
| Caso | Unidade central. Liga cliente, conversas, documentos, peças, processo e prazos. |
| Fluxo do caso | Atendimento inicial → contratação → coleta de documentos → produção → auditoria IA → revisão humana → autuação → protocolo → cadastro e acompanhamento processual. |
| Trato feito | Termo da operação anterior para o momento em que o cliente fecha com o escritório. Dispara pedido de documentos-base, pasta do cliente e contrato. |
| Documentos-base | Documentos pedidos a todo cliente após a contratação (na operação anterior: RG ou CNH, CPF, comprovante de endereço, e-mail). Devem ser configuráveis por escritório. |
| Checklist | Lista de documentos e informações do caso. Precisa de aprovação jurídica. |
| Minuta | Rascunho da peça jurídica. Precisa de aprovação jurídica. |
| Portão | Ponto do fluxo que só avança com aprovação humana validada no servidor. |
| Autuação | Preparação dos dados e do pacote final do processo. |
| Protocolo | Registro da peça no tribunal. Só é real com o recibo do tribunal. |
| Andamento | Movimentação do processo; pode gerar prazo e aviso ao cliente. |
| Prazo fatal | Prazo processual que não pode ser perdido. |
| CNJ | Numeração única dos processos judiciais. |
| Etiqueta de área | Classificação do caso por área do direito (na operação anterior: AC, cível/família; RT, trabalhista). |
| Visual Law | Padrão visual aplicado às peças para facilitar a leitura. |
| Memorial de cálculos | Documento com os cálculos que sustentam os valores pedidos. |
| Ana | Nome da assistente virtual de atendimento na concepção anterior. Manter ou não é decisão pendente. |
| Assessor | Módulo-painel com o que fazer hoje, prazos e indicadores. |

## 6. Regras de produto herdadas da operação real

Estas regras vieram do sistema que originou o produto e se mostraram certas na prática. São **conceitos a preservar**, independentemente da implementação.

**Aprovação e conteúdo jurídico**
- Aprovação de checklist, minuta e protocolo é feita por um papel jurídico e validada no servidor. Atendente, operações e administrador sem papel jurídico não aprovam.
- A aprovação fica atrelada a uma versão do material (por exemplo, um hash do conteúdo). Qualquer alteração material invalida a aprovação.
- O início da produção é sempre manual.
- A IA nunca conclui uma ação final sozinha. Respostas jurídicas viram rascunho; sugestões entram marcadas; mudanças da auditoria pedem aceite ou rejeição uma a uma.
- Prompts jurídicos ficam no servidor e nunca inventam dados do escritório ou do caso: usam marcadores (por exemplo, `[NOME DO ADVOGADO RESPONSÁVEL]`, `[OAB/UF Nº]`) quando falta informação.

**Documentos**
- Originais enviados pelo cliente nunca são alterados, movidos ou apagados. A organização trabalha sobre cópias.
- A análise compara o conteúdo real, não o nome do arquivo. Dúvida vai para revisão humana.
- Contratos entre cliente e escritório não entram no pacote enviado ao juízo.
- Limites de tamanho de arquivo e agrupamento de fotos seguem as exigências dos tribunais e devem ser configuráveis.

**Honestidade operacional**
- Nada simulado é apresentado como envio, importação, assinatura, cobrança ou protocolo real.
- Nunca inventar recibo, autorização, disponibilidade de agenda ou link de reunião. Só mostrar o que o serviço externo devolveu de fato.
- Falha ou incerteza vai para a equipe, sem alegar sucesso.

**Atendimento e assistente virtual**
- A assistente é virtual, não é advogada e não dá orientação jurídica.
- Para quando a equipe assume a conversa e só volta quando alguém a retoma.
- Agenda: confere disponibilidade real antes de oferecer e antes de reservar; cancelamento só com pergunta explícita e confirmação posterior do cliente; remarcação cria o novo compromisso antes de cancelar o antigo, com reversão em caso de falha.
- Horários, dias de atendimento, duração da consulta e regras por tipo de cliente eram fixos do escritório de origem. No SaaS, **são configurações de cada escritório**.
- Canais começam fechados: nenhum contato é atendido ou recebe mensagens sem liberação explícita.
- Ignorar grupos, listas de transmissão e status dos aplicativos de mensagem.

**Visibilidade**
- A visão do escritório inteiro é restrita a perfis autorizados; os demais veem os próprios casos.
- Dados processuais só saem para o cliente depois de identificação segura e aprovação humana. Nunca escolher uma pessoa "por semelhança".

## 7. Diretrizes arquiteturais

As diretrizes abaixo são **requisitos** (vêm das regras do projeto). As tecnologias para cumpri-las ainda serão decididas.

- **Multi-escritório desde o início.** Todo dado de negócio carrega o escritório a que pertence. O isolamento é imposto no banco (ou na camada de dados), nunca só na interface.
- **Configuração por escritório** no lugar de regra fixa no código: agenda, documentos-base, áreas de atuação, mensagens prontas, prompts, identidade nos documentos.
- **Planos e limites** controlam funcionalidades e uso por escritório.
- **Servidor como fronteira.** IA, integrações, envio de mensagens e operações sensíveis rodam só no servidor. O navegador nunca chama serviços de terceiros com credenciais.
- **Integrações por adaptadores.** Cada provedor externo (IA, mensagens, agenda, arquivos, assinatura, cobrança, sistemas jurídicos) fica atrás de uma interface própria, para trocar de provedor sem reescrever o produto.
- **Regras de negócio puras e testáveis**, separadas da interface e dos provedores.
- **Idempotência e reversão** em operações externas (reservas, envios, cobranças), com recibos guardados.
- **Webhooks autenticados** e conteúdo externo tratado como dado, nunca como instrução.
- **Log de auditoria** das ações sensíveis, com usuário, papel, ação e resultado, sem expor conteúdo sigiloso.
- **Evolução progressiva:** o produto deve poder crescer módulo a módulo sem refazer a base.
- **Fuso e idioma:** interface em pt-BR; datas exibidas no fuso do escritório (padrão America/Sao_Paulo); feriados nacionais considerados, feriados locais configuráveis.

## 8. Princípios de segurança

- Segredos só no servidor, fora do código e do controle de versão. Nunca imprimir valores de segredos em logs, relatórios ou no chat.
- Papéis e permissões guardados no servidor; ninguém altera o próprio papel.
- Autenticação verificada em toda função de servidor; a proteção da página não substitui a da API.
- Menor privilégio nas integrações: só as operações necessárias, numa lista fechada.
- Armazenamento privado para documentos.
- Dados sob segredo de justiça e andamentos privados protegidos por padrão quando a informação vier ausente.
- Adequação à LGPD.
- Apenas dados fictícios em testes, seeds, exemplos e demonstrações.

## 9. Diretrizes de UX/UI

- O Valtrio ADV é um **app de operação**: usado o dia inteiro, denso e rápido. A ambição visual aparece como precisão e contenção, sem gradientes, sombras fortes ou decoração.
- Identidade visual **própria e original**: paleta do dono, tema escuro por padrão e o **carimbo** como assinatura visual ([decisão 0005](docs/decisoes/0005-identidade-visual.md)). A tipografia definitiva ainda está pendente (seção 12); até lá, Inter.
- Toda decisão humana (aprovado, aguardando, ajustar, recusado, vencido) é marcada por um carimbo, sempre com texto e ícone.
- Estado nunca indicado só por cor: sempre texto ou ícone junto.
- Contraste mínimo de 4,5:1 para texto; tamanho mínimo de 12 px.
- Números comparáveis (prazos, CPF, CNJ, valores) com algarismos de largura fixa.
- Responsivo do celular (390 px) ao desktop (1440 px), sem rolagem horizontal.
- Acessível por teclado e leitor de tela; `prefers-reduced-motion` respeitado; movimento curto e só para indicar estado.
- Textos de interface claros e diretos. Textos jurídicos, prazos, valores, artigos de lei e nomes de partes nunca são reescritos por ferramentas de estilo.

## 10. Organização do projeto

**Documentação** (crie as pastas que ainda não existem quando forem necessárias):

| Local | Conteúdo |
|---|---|
| `README.md` | Visão do produto: problema, público, valor, módulos, funcionalidades, roadmap, status. |
| `CLAUDE.md` | Regras, decisões, diretrizes e instruções de trabalho. |
| `docs/modulos/<modulo>.md` | Especificação de cada módulo, escrita antes da implementação. |
| `docs/decisoes/NNNN-titulo.md` | Registro de cada decisão relevante (contexto, opções, escolha, consequências). Resumir a decisão na seção 11. |

Regras de documentação:
- Cada informação tem um único lugar. Visão de produto vai no README; regra e decisão vão aqui; detalhe de módulo vai em `docs/modulos/`.
- Ao confirmar uma decisão, mova-a da seção 12 para a seção 11, com data.
- Ao definir ou implementar uma funcionalidade, atualize o README e a documentação do módulo.

**Código:** estrutura na [decisão 0007](docs/decisoes/0007-detalhes-tecnicos-da-fundacao.md).

| Local | Conteúdo |
|---|---|
| `packages/dominio` | Regras de negócio puras (papéis, permissões, equipe, convites, filiais). A matriz de permissões em `src/papeis.ts` é a fonte de verdade. Testes em `test/`. |
| `packages/db` | Supabase local: `supabase/config.jsonc`, migrações em `supabase/migrations`, testes do banco em `test/` (cada teste roda numa transação desfeita no fim). Tabela nova de escritório precisa de `escritorio_id`, RLS e entrada na lista do teste de isolamento. Alterações só por funções que conferem permissão e gravam o log. |
| `packages/ui` | Tema (`src/styles/globals.css`, tokens da paleta) e componentes shadcn/ui restilizados. Teste de contraste em `test/`. |
| `apps/web` | Produto (Next.js). Telas de entrada em `src/app/(acesso)`, casca e telas internas em `src/app/(app)`. Ações de servidor em `acoes.ts` ao lado das telas; cada uma chama uma função do banco. Sessão e permissões em `src/lib/sessao.ts`; e-mail atrás do adaptador `src/lib/email`; a chave secreta do Supabase só em `src/lib/supabase/admin.ts`. Variáveis em `.env.example`. Teste de ponta a ponta em `e2e/`. |

Landing page:

| Local | Conteúdo |
|---|---|
| `apps/site` | Landing page (Astro). Seções em `src/components/sections`, textos em `src/content`, tokens em `src/styles/global.css`. |
| `apps/site/src/pages/sistema.astro` | Demonstração do sistema. Assessor em `src/components/app`; telas dos módulos em `src/components/app/modulos`. Dados fictícios em `src/content/sistema.ts` e `src/content/sistema-modulos.ts`. Estilos em `src/styles/app.css` (casca e Assessor) e `src/styles/app-modulos.css` (telas dos módulos). Interações em `src/scripts/sistema.ts` (roteador por endereço, busca e Assessor) e `src/scripts/sx/` (utilitários em `ui.ts`, telas em `modulos.ts`). |
| `docs/modulos/fundacao.md` | Especificação da Fase 2: escritórios, filiais, contas, vínculos, papéis, configurações, log de auditoria e área da plataforma. |
| `docs/design-system.md` | Paleta, mapeamento de cores do template, contraste e exceções. |
| `docs/demonstracao-sistema.md` | Escopo, telas e regras da demonstração `/sistema`. |

Comandos na raiz: `npm install`; `npm run dev` (landing, porta 4321); `npm run dev:web` (produto, porta 3000; precisa do Supabase local no ar e de `apps/web/.env.local`, copiado de `.env.example`); `npm run e2e` (teste de ponta a ponta do produto, com o Google Chrome instalado); `npm run build`; `npm run check` (tipos de todos os pacotes); `npm run db:start` (sobe o Supabase local; precisa do Docker aberto) e `npm run db:reset` (recria o banco a partir das migrações); `npm test` (domínio e banco; o banco precisa estar no ar). `npm run local:sem-autenticador` desliga a exigência do autenticador **só no ambiente local** (muda a função `privado.aal2()` no banco local, sem migração, e uma variável em `apps/web/.env.local`; o app só aceita com `next dev` e Supabase local) e `npm run local:com-autenticador` religa; os testes se recusam a rodar com ele desligado. Homologação e produção sempre exigem o segundo fator.

## 11. Decisões confirmadas

| Data | Decisão | Origem |
|---|---|---|
| 31/10/2026 | O produto se chama **Valtrio ADV** e é independente do sistema interno que o originou (Manager ADV). | README do repositório anterior |
| 31/10/2026 | Modelo de negócio: **SaaS por assinatura mensal**, com vários escritórios, isolamento de dados, usuários e permissões, planos diferentes e limites por plano. | README do repositório anterior |
| 31/10/2026 | Arquitetura **multi-escritório desde o início**. | README do repositório anterior |
| 31/10/2026 | **Sem n8n.** Automações em código, APIs, funções de backend e serviços próprios. | README anterior e prompt mestre de 06/12/2026 |
| 31/10/2026 | Integrações e operações sensíveis executadas **no servidor**, nunca no frontend. | README do repositório anterior |
| 31/10/2026 | Módulos do produto: Assessor, Atendimento, Produção, Auditoria, Protocolo, Andamentos, Treinamento de IA, Configurações (Clientes, Aprovações e Integrações vieram do sistema de origem). | README anterior e sistema de origem |
| 31/10/2026 | Adequação à **LGPD** desde a arquitetura. | README do repositório anterior |
| 01/11/2026 | **Nenhum vínculo** com o escritório de origem: dados, contas, números, chaves, conexões ou marca. Banco de dados começa do zero, sem migração de dados. | Decisão do dono registrada no repositório anterior; reafirmada no prompt mestre |
| 01/11/2026 | O produto roda nas contas do próprio projeto, sem depender de serviços pagos da plataforma Lovable usada no sistema de origem. | Decisão do dono registrada no repositório anterior |
| 06/12/2026 | **Reconstrução do zero** em repositório novo. O repositório anterior está descontinuado. | Prompt mestre |
| 06/12/2026 | Primeira entrega é documental: README e CLAUDE.md antes de qualquer código. | Prompt mestre |
| 06/12/2026 | **Landing page comercial** em `apps/site`, com Astro, Tailwind CSS v4 e TypeScript, em workspaces npm. Vale só para o site; a stack do produto é outra decisão (abaixo). | Pedido do dono (prompt de front-end) |
| 06/12/2026 | Landing baseada na estrutura do template **Metrivo**, sem redesenho; só as cores mudam. | Adendo obrigatório do dono |
| 06/12/2026 | **Paleta de cores** da referência do dono (Pin 1117385357585818553): `#03195b`, `#0b2cb1`, `#1951fc`, `#3781fc`, `#6ab9fe`, `#cbe9fd` sobre preto. Mapeamento em [`docs/design-system.md`](docs/design-system.md). | Adendo obrigatório do dono |
| 06/12/2026 | **Stack do produto:** TypeScript em tudo; Next.js na aplicação web, com as funções de servidor como fronteira; Supabase (PostgreSQL com RLS, autenticação e armazenamento privado); worker Node separado para tarefas longas; regras de negócio em pacotes TypeScript puros; provedores atrás de adaptadores. [0001](docs/decisoes/0001-stack-do-produto.md) | Dono, Fase 1 |
| 06/12/2026 | **Hospedagem:** Vercel (funções na região de São Paulo), Supabase em São Paulo e worker em plataforma gerenciada de contêineres. Ambientes: local, homologação e produção, cada um com projeto e segredos próprios. [0002](docs/decisoes/0002-hospedagem-e-ambientes.md) | Dono, Fase 1 |
| 06/12/2026 | **Multi-escritório:** banco compartilhado com `escritorio_id` em toda tabela de negócio e isolamento por RLS. **Filial** é uma unidade opcional dentro do escritório, para organizar e restringir a visão; não é fronteira de assinatura. [0003](docs/decisoes/0003-modelo-multi-escritorio.md) | Dono, Fase 1 |
| 06/12/2026 | **Papéis:** padrão no lançamento (Administrador, Advogado responsável, Advogado, Atendente, Operações); "papel jurídico" é atributo do papel e só ele aprova; pessoa pode acumular papéis; papéis personalizados ficam para depois. [0004](docs/decisoes/0004-papeis-e-permissoes.md) | Dono, Fase 1 |
| 06/12/2026 | **Identidade visual:** o carimbo é a assinatura visual do produto; tema escuro por padrão com o azul do Valtrio. Tipografia segue pendente. [0005](docs/decisoes/0005-identidade-visual.md) | Dono, Fase 1 |
| 06/12/2026 | **IA:** Anthropic (Claude) como provedor principal, atrás de adaptador. O consumo é pago pela plataforma e incluído no plano, com cota mensal por escritório e pacotes extras. [0006](docs/decisoes/0006-provedor-e-custo-de-ia.md) | Dono, Fase 1 |
| 06/12/2026 | **Entrada de escritórios na Fase 2:** criados por um operador da plataforma numa área interna mínima, que convida o primeiro Administrador. Autocadastro fica para a fase comercial. [Fundação](docs/modulos/fundacao.md) | Dono, especificação da Fase 2 |
| 06/12/2026 | **Login:** e-mail e senha com verificação em duas etapas (aplicativo autenticador) **obrigatória para todos**; sem ela, nenhum dado de escritório é acessível. [Fundação](docs/modulos/fundacao.md) | Dono, especificação da Fase 2 |
| 06/12/2026 | **Conta com vários escritórios:** uma conta pode ter vínculos com mais de um escritório, com escolha e troca do escritório ativo. [Fundação](docs/modulos/fundacao.md) | Dono, especificação da Fase 2 |
| 06/12/2026 | **Filiais:** por padrão só organizam e filtram; o Administrador pode restringir um membro às filiais dele. A filial nunca amplia acesso. [Fundação](docs/modulos/fundacao.md) | Dono, especificação da Fase 2 |
| 06/12/2026 | **Detalhes técnicos da fundação:** Tailwind CSS v4 + shadcn/ui; Vitest (regras e RLS contra o Supabase local) e Playwright; Resend para e-mail transacional, atrás de adaptador; npm workspaces + Turborepo com `apps/web`, `packages/dominio`, `packages/db` e `packages/ui`. [0007](docs/decisoes/0007-detalhes-tecnicos-da-fundacao.md) | Dono, Fase 2 |

## 12. Decisões pendentes

Agrupadas por prioridade proposta. As decisões de base (Fase 1) já foram tomadas e estão na seção 11.

**Fase 2 — fundação**
1. **Tipografia definitiva do produto:** decidir nas primeiras telas reais, comparando Inter (padrão provisório), IBM Plex Sans + Plex Mono e Geist + Geist Mono. ([0005](docs/decisoes/0005-identidade-visual.md))
2. **Detalhes técnicos restantes:** provedor e fila do worker (Railway ou Fly; só quando houver a primeira tarefa longa), domínio do produto, backup e restauração. ([0002](docs/decisoes/0002-hospedagem-e-ambientes.md), [0007](docs/decisoes/0007-detalhes-tecnicos-da-fundacao.md))

**Produto e comercial**
3. Preços, planos, o que cada plano inclui e como medir uso (usuários, casos, mensagens, consumo de IA), incluindo o tamanho da cota de IA e dos pacotes extras.
4. Período de teste, forma de cobrança da assinatura e provedor de pagamento da plataforma. (Mercado Pago aparecia como cobrança de honorários do escritório ao cliente, que é outra coisa.)
5. Segmento inicial: porte de escritório, áreas do direito e região a atacar primeiro.
6. Canal de vendas e onboarding (autoatendimento ou assistido); migração de dados de escritórios que já usam outro sistema.
7. Nome da assistente virtual: manter "Ana" para todos, ou deixar cada escritório escolher.
8. Classificação final dos módulos em essencial, opcional e futuro (o README traz uma proposta).
9. Áreas do direito com orientações próprias de produção e auditoria no lançamento (a operação anterior tinha cível/família e trabalhista).
10. Indicadores de sucesso do produto.

**Integrações**
11. Papel do ProJuris: o Valtrio ADV substitui um sistema de gestão jurídica ou integra com ele? Quais outros sistemas jurídicos suportar.
12. WhatsApp: provedor não oficial ou API oficial do WhatsApp Business (a API oficial permite botões e listas; a anterior não).
13. Armazenamento de arquivos: Google Drive do escritório, armazenamento próprio da plataforma, ou ambos. (O armazenamento próprio já existe pela stack: Supabase Storage privado.)
14. Assinatura eletrônica (ZapSign citado) e cobrança de honorários (Mercado Pago citado): manter, trocar ou deixar para depois.
15. Integração com tribunais (PJe, e-SAJ, Projudi, eproc) e certificado digital: viabilidade e prazo.
16. Finalidade de Jusbrasil e Plaud, citados sem descrição.
17. Endpoint MCP somente leitura para assistentes de IA dos usuários: manter na visão do produto?
18. Fonte para verificar jurisprudência citada pela IA.

**Conformidade**
19. Detalhes de LGPD: encarregado (DPO), retenção e exclusão de dados, termos de uso e política de privacidade, contrato de operador com os escritórios e transferência internacional de dados ao provedor de IA. (Banco e arquivos ficam no Brasil, pela decisão 0002.)

## 13. Funcionalidades planejadas

A lista completa está no [README, seções 7 a 10](README.md#7-módulos-planejados). Antes de implementar qualquer uma, escreva a especificação em `docs/modulos/` e confirme com o dono os pontos em aberto.

## 14. Restrições importantes

- Não use dados, nomes, números ou contas reais de pessoas ou escritórios em nada versionado.
- Não reaproveite código do repositório anterior por conveniência.
- Não crie uma aplicação jurídica genérica: o produto tem um fluxo, portões e regras próprios, descritos aqui e no README.
- Não ative integração, não envie mensagem, não cobre e não protocole nada real sem autorização explícita do dono.
- Não reescreva histórico publicado do git (force push, rebase ou amend de commits já enviados).

## 15. Instruções para futuras sessões

1. Leia este arquivo e confira a [seção 2](#2-estado-atual) para saber em que fase o projeto está.
2. Se a tarefa depender de uma decisão pendente, **pare e pergunte** ao dono, mostrando as opções e uma recomendação. Não decida sozinho.
3. Se a tarefa for uma funcionalidade nova, confira se ela já está especificada. Se não estiver, especifique primeiro.
4. Preserve a coerência com a visão do README e com as regras das seções 3 e 6.
5. Ao propor algo que não está decidido, diga que é uma proposta.
6. Depois de uma decisão, registre-a (seção 11 e, se for relevante, `docs/decisoes/`) e tire-a da seção 12.
7. Depois de definir ou implementar algo, atualize o README e a documentação do módulo. Mantenha a seção 2 em dia.
8. Não duplique documentação; aponte para o lugar certo.
9. Quando houver código: escreva testes para as regras de negócio, rode a verificação antes de dizer que algo está pronto e separe o que foi verificado do que depende de conta ou serviço externo.
10. Termine cada tarefa com um relatório curto em português: o que foi feito, o que foi verificado, o que ficou pendente e quais decisões o dono precisa tomar.
