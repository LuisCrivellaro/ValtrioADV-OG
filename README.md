# Valtrio ADV

**Gestão jurídica inteligente. Tudo em um só lugar.**

O Valtrio ADV é uma plataforma SaaS de operação jurídica para escritórios de advocacia. Ela reúne num só sistema o caminho inteiro de um caso: o primeiro contato do cliente, a contratação, a coleta de documentos, a produção da peça, a auditoria, o protocolo e o acompanhamento do processo. A inteligência artificial trabalha em cada etapa, mas toda decisão jurídica continua com um advogado.

> **Status:** decisões de base tomadas (Fase 1); a fundação (Fase 2) está em construção: regras, banco e as primeiras telas do produto (`apps/web`: entrada com segundo fator, convites, Configurações, Minha conta e área da plataforma) prontos e testados no ambiente local. Este repositório é a fonte oficial do Valtrio ADV e começa do zero. Existe também a landing page comercial em `apps/site`, com uma demonstração navegável do sistema em `/sistema`. Veja [Status atual](#17-status-atual).

---

## Sumário

1. [Visão geral](#1-visão-geral)
2. [Problema que resolve](#2-problema-que-resolve)
3. [Público-alvo](#3-público-alvo)
4. [Proposta de valor](#4-proposta-de-valor)
5. [Visão estratégica](#5-visão-estratégica)
6. [Como o produto funciona](#6-como-o-produto-funciona)
7. [Módulos planejados](#7-módulos-planejados)
8. [Funcionalidades conceituais por módulo](#8-funcionalidades-conceituais-por-módulo)
9. [Inteligência artificial](#9-inteligência-artificial)
10. [Integrações previstas](#10-integrações-previstas)
11. [Principais diferenciais](#11-principais-diferenciais)
12. [Modelo SaaS e visão comercial](#12-modelo-saas-e-visão-comercial)
13. [Segurança, privacidade e LGPD](#13-segurança-privacidade-e-lgpd)
14. [Roadmap conceitual](#14-roadmap-conceitual)
15. [Princípios de desenvolvimento](#15-princípios-de-desenvolvimento)
16. [Tecnologias](#16-tecnologias)
17. [Status atual](#17-status-atual)
18. [Origem do projeto](#18-origem-do-projeto)
19. [Documentação do repositório](#19-documentação-do-repositório)

---

## 1. Visão geral

O Valtrio ADV é um produto independente e comercializável, pensado para atender muitos escritórios ao mesmo tempo, cada um com seus dados isolados, seus usuários, suas permissões e suas configurações.

O produto organiza o escritório em torno do **caso**, que percorre um fluxo de etapas com portões de aprovação. A plataforma combina quatro coisas:

- **Gestão jurídica:** clientes, casos, documentos, prazos, processos e andamentos.
- **Atendimento:** conversas com clientes por canais de mensagem, com uma assistente virtual de IA.
- **Produção assistida por IA:** organização de documentos, minutas de peças, auditoria e revisão.
- **Automação e integrações:** agenda, armazenamento de arquivos, assinatura, cobrança, sistemas jurídicos e tribunais, sempre executadas pelo servidor.

## 2. Problema que resolve

A rotina de um escritório de advocacia se espalha por muitas ferramentas: WhatsApp para falar com clientes, uma agenda, uma pasta de arquivos, um sistema jurídico para processos, planilhas de prazos e editores de texto para as peças. Isso traz problemas recorrentes:

- **Trabalho operacional repetitivo:** responder as mesmas perguntas, marcar consultas, pedir e conferir documentos, renomear e organizar arquivos.
- **Informação fragmentada:** o histórico do cliente fica dividido entre conversa, pasta e sistema, e ninguém vê o caso inteiro.
- **Risco de erro nas peças:** documentos faltando, fatos novos não incorporados, valores inconsistentes, requisitos formais esquecidos.
- **Prazos e andamentos perdidos:** movimentações que não chegam a quem precisa agir.
- **IA usada sem controle:** ferramentas genéricas de IA não respeitam as etapas, as aprovações e o sigilo de um escritório.

## 3. Público-alvo

- **Cliente do produto:** escritórios de advocacia de todos os portes e áreas de atuação, no Brasil.
- **Usuários no dia a dia:** advogados (sócios, seniores, juniores), atendentes, equipe de operações e administradores do escritório.
- **Quem é atendido pelo produto, mas não o usa:** os clientes do escritório, que conversam com a equipe e com a assistente virtual pelos canais de mensagem.

A experiência anterior que deu origem ao produto veio de um escritório com atuação em direito civil, de família e trabalhista. Qual segmento atacar primeiro (porte, área de atuação, região) é uma [decisão pendente](CLAUDE.md#12-decisões-pendentes).

## 4. Proposta de valor

> Um único ambiente onde o caso anda do primeiro contato ao andamento processual, com a IA cuidando do trabalho operacional e o advogado decidindo o que é jurídico.

- **Tudo em um só lugar:** atendimento, documentos, produção, auditoria, protocolo e andamentos ligados ao mesmo caso.
- **Menos trabalho operacional:** a IA atende, agenda, organiza documentos, prepara minutas e aponta inconsistências.
- **Segurança jurídica:** portões de aprovação humana em cada etapa crítica e trilha de auditoria de quem decidiu o quê.
- **Visão do escritório:** um painel que mostra o que fazer hoje, os prazos fatais e onde cada caso está parado.
- **Produto feito a partir de uso real:** o fluxo, as regras e os cuidados vêm da operação de um escritório de verdade.

## 5. Visão estratégica

**Curto prazo:** reconstruir o produto do zero sobre uma base multi-escritório, segura e testável, começando pelo núcleo de casos, documentos e aprovações.

**Médio prazo:** colocar no ar os módulos de atendimento com IA, produção e auditoria, com as integrações essenciais (agenda, arquivos, mensagens), e começar a vender por assinatura.

**Longo prazo:** tornar o Valtrio ADV uma plataforma completa de operação jurídica, com agentes de IA especializados por atividade e por área do direito, integração com tribunais e sistemas jurídicos e um ecossistema de integrações. O lema que acompanha essa visão é **"Valtrio ADV, a nova geração da gestão jurídica"**.

## 6. Como o produto funciona

### 6.1 Fluxo operacional do caso

O caso é a unidade central. Ele percorre estas etapas, nesta ordem:

| # | Etapa | O que acontece |
|---|---|---|
| 1 | Atendimento inicial | Primeiro contato, acolhimento, identificação do assunto e agendamento da consulta. |
| 2 | Contratação | Fechamento do acordo com o cliente (chamado de "trato feito" na operação anterior), envio e assinatura do contrato e dos documentos do escritório. |
| 3 | Coleta e organização de documentos | Pedido dos documentos-base e dos específicos do caso, recebimento, análise e organização. |
| 4 | Produção jurídica | Elaboração da peça com apoio de IA, a partir dos fatos e documentos do caso. |
| 5 | Auditoria por IA | Revisão automática da peça e dos documentos, com relatório de pendências e inconsistências. |
| 6 | Revisão humana | O advogado revisa, corrige e aprova a peça. |
| 7 | Autuação | Preparação dos dados e do pacote final para o processo. |
| 8 | Protocolo | Registro do protocolo e confirmação por um advogado. |
| 9 | Cadastro e acompanhamento processual | Vínculo do número do processo ao caso e acompanhamento dos andamentos e prazos. |

### 6.2 Portões de aprovação humana

O avanço entre etapas críticas depende de aprovação de um advogado, validada pelo servidor:

- A **checklist de documentos** precisa ser aprovada antes da produção.
- A **minuta** precisa ser aprovada antes de seguir para protocolo.
- O **protocolo** precisa ser confirmado por um advogado.
- **Qualquer alteração no material aprovado invalida a aprovação**, que precisa ser feita de novo.
- Atendentes e perfis sem papel jurídico não aprovam.

### 6.3 Papel da IA no fluxo

A IA prepara, sugere e confere. Ela não decide nem conclui sozinha uma ação final: respostas jurídicas viram rascunho para revisão, sugestões entram marcadas no texto e nada é dado como enviado, assinado, pago ou protocolado sem confirmação real do serviço externo.

## 7. Módulos planejados

A classificação abaixo (essencial, opcional, futuro) é uma **proposta** feita na reconstrução para ordenar o desenvolvimento. A visão original lista os módulos, mas não os classifica.

| Módulo | Finalidade | Classificação proposta |
|---|---|---|
| **Assessor** | Painel central: o que fazer hoje, prazos fatais, agenda, indicadores e casos por etapa. | Essencial |
| **Atendimento** | Conversas com clientes por canal, assistente virtual (Ana), agenda de consultas e contratação. | Essencial |
| **Clientes** | Cadastro de clientes, ficha com casos, documentos, histórico e busca. | Essencial |
| **Produção** | Checklist e organização de documentos, minuta da peça com IA, exportação. | Essencial |
| **Aprovações** | Fila de minutas e checklists aguardando advogado, com responsável e prazo. | Essencial |
| **Auditoria** | Revisão da peça por IA e validação humana, com relatório de pendências. | Essencial |
| **Protocolo** | Conferência final, autuação, registro e confirmação do protocolo. | Essencial (registro manual); integração com tribunais é futura |
| **Andamentos** | Movimentações e prazos dos processos, tarefas e avisos ao cliente em linguagem simples. | Essencial (registro manual); captura automática é futura |
| **Treinamento de IA** | Instruções, temas proibidos, exemplos e testes dos agentes, com versões. | Essencial |
| **Integrações** | Conexão e estado de cada serviço externo do escritório. | Essencial |
| **Configurações** | Escritório, usuários, papéis e permissões, preferências, log de auditoria. | Essencial |
| **Administração da plataforma** | Gestão dos escritórios assinantes, planos, limites e cobrança da assinatura. | Essencial para vender; não existia na visão anterior |

## 8. Funcionalidades conceituais por módulo

Estas funcionalidades foram recuperadas da concepção anterior. Elas descrevem **o que** o produto deve fazer, não como foi implementado.

### Assessor
- Lista "o que fazer hoje": prazos fatais próximos, prazos do dia, consultas, mensagens aguardando resposta, casos aguardando autuação ou protocolo.
- Indicadores: prazos fatais, audiências e perícias, retornos agendados, casos em auditoria e em protocolo.
- Gráficos de casos por etapa, checklist concluída, prazos vencidos e pendências por categoria.
- Filtros por status, responsável e prioridade.
- Visão do escritório inteiro só para perfis autorizados; os demais veem os próprios casos.
- Contadores por módulo no menu.

### Atendimento
- Fila de conversas por urgência, com filtros por etapa, canal e etiqueta de área.
- Conversa no estilo de aplicativo de mensagens, com anexos, imagens, áudio e status da mensagem (enviada, entregue, lida) quando o canal informar.
- Faixa de **próximo passo** do atendimento com ação sugerida.
- **Mensagens prontas** com variáveis (nome do cliente, documentos faltantes etc.), atalho por "/", categorias e campos obrigatórios que bloqueiam o envio enquanto não forem preenchidos.
- **Assistente virtual (Ana)** com modos desligada, sugerir e automática, pausa e retomada pela equipe.
- **Agenda de consultas:** oferta de horários reais, reserva, confirmação, lembrete, cancelamento e remarcação, com link de videochamada.
- Etiquetas de área do caso (na operação anterior: cível/família e trabalhista), automáticas pela origem da campanha e ajustáveis à mão.
- **Contratação ("trato feito"):** pedido dos documentos-base, criação da pasta do cliente, envio do contrato para assinatura, registro de assinatura e aviso quando o caso está pronto para produção.
- Reconhecimento de documentos e dados recebidos na conversa (e-mail, comprovantes) com marcação na checklist e conferência humana.
- Consulta de informações processuais pelo cliente, com aprovação humana antes de qualquer resposta.
- Configuração do canal e do agente restrita a perfis autorizados.

### Clientes
- Cadastro de cliente vinculado a caso, com histórico.
- Ficha com dados, etapas, casos, documentos, checklist e histórico.
- Busca rápida por nome, CPF, RG, telefone, número de processo e protocolo, respeitando permissões.

### Produção
- Checklist de documentos do caso, com aprovação jurídica.
- Arquivos originais preservados sem alteração (somente acréscimo).
- Análise do conteúdo dos documentos por IA: classificação, extração de dados, identificação de duplicados e versões mais completas.
- Organização documental em pastas por estágio (na operação anterior: entrada, revisão, pacote final para o juízo e andamento processual), com cópias PDF nomeadas pelo conteúdo, limite de tamanho e agrupamento de fotos.
- Separação entre o que vai ao processo e o que é interno (contratos com o cliente não entram no pacote judicial).
- Quadro de casos em produção.
- Minuta da peça gerada por IA a partir de fatos e fontes, com orientações por área do direito.
- Pré-visualização com **Visual Law** e exportação em DOCX e PDF (inclusive memorial de cálculos), com cabeçalho e rodapé do escritório.
- Início da produção sempre manual.

### Aprovações
- Fila de minutas e checklists por advogado, com prazo, responsável e status da versão atual.
- Contadores de pendências por advogado.
- Revisão de respostas processuais preparadas para clientes (aprovar, corrigir, recusar).

### Auditoria
- Relatório da IA com leitura dos anexos, conferindo pelo menos 16 categorias: documentos obrigatórios; procuração e identificação; provas e sua correspondência com os fatos; fatos novos nas conversas; qualificação das partes; requisitos formais; coerência e cronologia; fundamentação; pedidos; valores e bases de cálculo; reflexos; memorial de cálculos; requerimentos finais; valor da causa; assinaturas, anexos e integridade dos arquivos; pendências e contradições.
- Classificação final de aptidão para protocolo.
- Comparação entre o texto atual e as mudanças propostas, com aceite ou rejeição de cada uma.
- Validação humana protegida por permissão.

### Protocolo
- Só recebe peças aprovadas.
- Conferência final, dados de autuação e registro do protocolo.
- Confirmação em duas etapas e confirmação por advogado.
- Nunca mostra sucesso sem o recibo real do tribunal.

### Andamentos
- Registro de movimentações, prazos e tarefas.
- Destaque de eventos (audiência, perícia, julgamento).
- Aviso ao cliente em linguagem simples, gerado por IA e revisado antes do envio.
- Marcar como lido e concluir.

### Treinamento de IA
- Instruções versionadas por agente.
- Lista de temas que o agente não pode tratar.
- Exemplos revisados e teste de respostas antes de publicar uma versão.
- Regra de aprovação humana travada, que não pode ser desligada.

### Integrações e Configurações
- Estado de cada integração (conectada, pendente, com erro) e verificação de conexão somente leitura, sem disparar operações.
- Perfil do usuário, papéis e permissões.
- Log de auditoria das ações (quem, quando, o quê, resultado).
- Dados do escritório usados em documentos (nome, contato, OAB), sem nada fixo no código.

## 9. Inteligência artificial

A IA é um dos principais diferenciais do Valtrio ADV. As aplicações previstas são:

- Atendimento automatizado e qualificação de clientes.
- Organização e análise de documentos.
- Apoio à produção de petições.
- Auditoria e identificação de inconsistências.
- Consulta e organização de informações processuais.
- Automação de tarefas administrativas.
- Agentes especializados em atividades diferentes.

### Ana, a assistente virtual do atendimento

Na concepção anterior, a assistente de atendimento se chamava **Ana**. Se o nome continua no produto, ou se cada escritório escolhe o nome da sua assistente, é uma decisão pendente. O comportamento recuperado:

- É uma assistente virtual, **não é advogada**, e diz isso.
- Atende 24 horas, acolhe, coleta dados básicos e cuida da agenda da consulta inicial.
- Não dá orientação jurídica. Perguntas jurídicas viram rascunho para a equipe e são passadas para um humano.
- Em temas delicados, acolhe sem aconselhar. Em situação de risco à vida, orienta a procurar ajuda de emergência.
- Passa a conversa para a equipe quando o cliente pede ou quando o assunto foge do que ela pode tratar.
- Para de responder quando a equipe assume a conversa e só volta quando alguém a retoma.
- Só oferece horários que conferiu na agenda real, nunca inventa disponibilidade, e só cancela ou remarca com confirmação explícita do cliente.
- Devolve uma resposta estruturada que o servidor valida; quem executa qualquer ação é o servidor, não o modelo.

### Agentes jurídicos

- **Organização documental:** analisa o conteúdo real dos documentos, não só os nomes.
- **Produção:** gera minutas por área do direito, com fatos, fundamentação, pedidos e cálculos, e nunca inventa dados (usa marcadores quando falta informação).
- **Auditoria:** confere a peça contra os documentos, as conversas e as categorias de revisão.
- **Andamentos:** traduz movimentações processuais para linguagem simples.

### Regras que valem para toda IA do produto

- Chamadas de IA acontecem só no servidor. Chaves nunca vão para o navegador.
- Conteúdo recebido de clientes nunca é tratado como instrução para a IA.
- Incerteza ou falha vai para revisão humana.
- Jurisprudência citada precisa ser real e verificável.

## 10. Integrações previstas

Serviços citados na concepção anterior. Cada um será uma integração do escritório, configurada por ele. Os provedores definitivos são decisões pendentes.

| Categoria | Serviços citados | Finalidade |
|---|---|---|
| Mensagens | WhatsApp (provedor não oficial ou API oficial), Telegram, e-mail | Conversar com clientes e receber documentos |
| Agenda | Google Calendar | Disponibilidade, reserva de consultas, link de videochamada |
| Arquivos | Google Drive | Pastas do cliente e organização documental |
| Assinatura | ZapSign | Contrato e documentos do escritório para assinatura |
| Cobrança | Mercado Pago | Cobrança de honorários do cliente do escritório |
| Sistemas jurídicos | ProJuris | Clientes, processos, andamentos e prazos |
| Tribunais | PJe, e-SAJ, Projudi, eproc | Protocolo e captura de andamentos (futuro, exige certificado digital) |
| Pesquisa e captura | Jusbrasil | Citado; finalidade não documentada |
| Gravação | Plaud | Citado; finalidade não documentada |
| IA | Provedores de modelos de linguagem | Assistente e agentes jurídicos |
| Clientes de IA | Endpoint MCP somente leitura | Permitir que assistentes de IA do usuário consultem casos com a permissão dele |

Regras recuperadas para qualquer integração: execução só no servidor; menor privilégio (listar só as operações necessárias); verificação de conexão sem efeitos colaterais; chave de idempotência e validação de webhook antes de criar cobranças, assinaturas ou mensagens; nenhum evento externo libera etapa jurídica sozinho.

## 11. Principais diferenciais

1. **Fluxo do caso de ponta a ponta:** do primeiro contato ao andamento, num só sistema.
2. **IA com governança jurídica:** a IA trabalha dentro de portões de aprovação, com trilha de auditoria.
3. **Aprovação atrelada ao conteúdo:** alterar o material aprovado invalida a aprovação.
4. **Atendimento com agenda real:** a assistente marca, confirma, cancela e remarca consultas sem prometer o que não pode cumprir.
5. **Documentos originais intocáveis:** a organização trabalha sobre cópias e nunca altera o que o cliente enviou.
6. **Honestidade operacional:** o sistema nunca apresenta uma simulação como envio, assinatura, pagamento ou protocolo real.
7. **Nascido da operação real:** as regras vêm do dia a dia de um escritório, não de uma especificação teórica.

## 12. Modelo SaaS e visão comercial

**Definido:**

- Comercialização como **SaaS por assinatura mensal**.
- Vários escritórios na mesma plataforma, com **isolamento de dados** entre eles.
- Gestão de usuários e permissões por escritório.
- **Planos comerciais diferentes**, com controle de funcionalidades e limites por plano.
- Arquitetura preparada para crescer com a base de clientes.

**Pendente** (ver [decisões pendentes](CLAUDE.md#12-decisões-pendentes)): preços, quais planos existem e o que cada um inclui, como medir uso (usuários, casos, mensagens, consumo de IA), período de teste, forma de cobrança da assinatura, canal de vendas e onboarding (autoatendimento ou assistido).

## 13. Segurança, privacidade e LGPD

A plataforma lida com dados pessoais, documentos e informações processuais, algumas sob segredo de justiça. Desde a arquitetura, ela deve garantir:

- Isolamento dos dados de cada escritório, imposto no banco de dados e não só na interface.
- Controle de acesso por usuário e papel, com papéis guardados no servidor; ninguém se promove sozinho.
- Proteção de documentos em armazenamento privado.
- Segurança nas integrações: segredos só no servidor, webhooks autenticados, menor privilégio.
- Log de auditoria das ações sensíveis.
- Canais fechados por padrão: nenhum envio a clientes sem liberação explícita.
- Adequação à **Lei Geral de Proteção de Dados (LGPD)**.
- Uso de dados fictícios em testes e demonstrações.

## 14. Roadmap conceitual

Proposta de ordem de construção. As fases e o conteúdo de cada uma ainda serão validados.

| Fase | Foco | Entregas principais |
|---|---|---|
| 0 | Documentação | README, CLAUDE.md, decisões pendentes priorizadas. **(concluída)** |
| 1 | Decisões de base | Stack, hospedagem, modelo de multi-escritório, papéis, identidade visual, provedor de IA. **(concluída em 06/12/2026, exceto a tipografia)** |
| 2 | Fundação | Escritórios e filiais, usuários, autenticação, papéis e permissões, log de auditoria, configurações. **(próxima)** |
| 3 | Núcleo do caso | Clientes, casos, fluxo de etapas, documentos com originais preservados, checklist e aprovações. |
| 4 | Assessor | Painel do dia, prazos, indicadores. |
| 5 | Atendimento | Conversas, mensagens prontas, canal de mensagens, agenda, contratação. |
| 6 | IA | Assistente de atendimento, organização documental, produção, auditoria, treinamento. |
| 7 | Protocolo e andamentos | Registro manual primeiro; integrações com sistemas jurídicos depois. |
| 8 | Comercial | Planos, limites, cobrança da assinatura, onboarding de escritórios. |
| 9 | Expansão | Tribunais, novas áreas do direito, novos agentes, ecossistema de integrações. |

## 15. Princípios de desenvolvimento

1. Produto independente, com identidade visual própria e original.
2. Multi-escritório desde o primeiro dia.
3. Experiência simples, moderna e profissional, feita para quem usa o sistema o dia inteiro.
4. Funcionalidades pensadas para uso real por escritórios.
5. Segurança, desempenho e escalabilidade como requisitos, não como etapas posteriores.
6. Integrações e operações sensíveis sempre no servidor.
7. **Sem n8n** em nenhuma parte da arquitetura. Automações são feitas em código, APIs, funções de backend e serviços próprios.
8. Regras de negócio testadas antes de uma funcionalidade ser considerada pronta.
9. Sem duplicação de funcionalidades ou de código.
10. Documentação atualizada a cada decisão.

## 16. Tecnologias

Decididas em 06/12/2026 (detalhes e motivos em [`docs/decisoes/`](docs/decisoes/)):

| Camada | Escolha |
|---|---|
| Linguagem | TypeScript em todo o produto |
| Aplicação web | Next.js, com as funções de servidor como fronteira para IA, integrações e operações sensíveis |
| Banco, login e arquivos | Supabase: PostgreSQL com isolamento por linha (RLS), autenticação e armazenamento privado |
| Tarefas longas | Worker Node separado (IA, documentos, integrações) |
| Hospedagem | Vercel e Supabase na região de São Paulo; worker em plataforma gerenciada de contêineres |
| Ambientes | Local, homologação e produção |
| IA | Anthropic (Claude), atrás de um adaptador; consumo incluído no plano, com cota por escritório |

Para a interface e os testes (decisão [0007](docs/decisoes/0007-detalhes-tecnicos-da-fundacao.md)): Tailwind CSS v4 + shadcn/ui, Vitest e Playwright, Resend para e-mails, npm workspaces + Turborepo. Ainda em aberto: provedor do worker, domínio e tipografia. A landing page comercial (`apps/site`) usa Astro, Tailwind CSS v4 e TypeScript; essa escolha vale só para o site.

Já está decidido o que **não** entra: n8n, e qualquer dependência ligada ao escritório que deu origem ao produto.

## 17. Status atual

- **Fase:** decisões de base concluídas (Fase 1); fundação (Fase 2) em construção, conforme [`docs/modulos/fundacao.md`](docs/modulos/fundacao.md).
- **Código:** a landing page comercial em `apps/site`, sem backend, com a demonstração do sistema em `/sistema` (dados fictícios). Do produto: as regras de negócio da fundação (`packages/dominio`), o banco com isolamento entre escritórios (`packages/db`), os componentes de interface (`packages/ui`) e o app `apps/web` (Next.js) com entrada por senha e autenticador, convites, Configurações (Escritório, Equipe, Filiais, Log de auditoria), Minha conta e a área da plataforma. Tudo com testes, inclusive um teste de ponta a ponta do fluxo criar escritório → aceitar convite → entrar → convidar. Roda só no ambiente local por enquanto. O repositório anterior foi descontinuado e não é reaproveitado.
- **Próximo passo:** fechar a fundação: homologação com e-mail real (critério de aceite 5), verificação de acessibilidade (critério 6) e os itens em aberto da [seção 12 da especificação](docs/modulos/fundacao.md#12-estado-da-implementação). Decisões ainda abertas em [CLAUDE.md](CLAUDE.md#12-decisões-pendentes).

## 18. Origem do projeto

O Valtrio ADV nasceu da experiência com o **Manager ADV**, um sistema interno construído para a operação de um único escritório de advocacia. Esse sistema validou o fluxo do caso, a assistente de atendimento, os portões de aprovação e boa parte das regras descritas aqui.

Em 31/10/2026 o projeto foi rebatizado como Valtrio ADV, com a decisão de se tornar um produto independente. Em seguida, o dono decidiu que ele não teria nenhum vínculo com o escritório de origem: nenhum dado, conta, número, chave ou marca.

Em 06/12/2026 o repositório anterior foi descontinuado. Este repositório reconstrói o produto do zero e preserva apenas a ideia, a proposta de valor e as regras que se mostraram certas na prática.

## 19. Documentação do repositório

| Arquivo | Papel |
|---|---|
| `README.md` | Visão oficial do produto (este arquivo). |
| [`CLAUDE.md`](CLAUDE.md) | Memória operacional: regras, decisões confirmadas e pendentes, instruções para o desenvolvimento. |
| [`docs/design-system.md`](docs/design-system.md) | Paleta e regras visuais da landing page. |
| [`docs/demonstracao-sistema.md`](docs/demonstracao-sistema.md) | Escopo e regras da demonstração do sistema (`/sistema`): Assessor e telas dos módulos. |
| `apps/site` | Código da landing page e da demonstração. |
