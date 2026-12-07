# Fundação (Fase 2)

- **Status:** aprovada pelo dono em 06/12/2026, inclusive as propostas da seção 11. Banco, regras e telas implementados no ambiente local, com a verificação automática de acessibilidade passando; homologação e o teste com leitor de tela de verdade pendentes (ver seção 12).
- **Data:** 06/12/2026
- **Base:** decisões [0001](../decisoes/0001-stack-do-produto.md) a [0006](../decisoes/0006-provedor-e-custo-de-ia.md) e as escolhas do dono de 06/12/2026 registradas na [seção 11 do CLAUDE.md](../../CLAUDE.md#11-decisões-confirmadas).

A fundação é a base sobre a qual todos os módulos vão rodar: escritórios e filiais, contas e login, vínculos e papéis, configurações do escritório, log de auditoria e uma área interna mínima da plataforma. Ela não tem casos, clientes nem IA. Quando estiver pronta, um escritório real deve conseguir ser criado, receber a equipe com os papéis certos e ver, no log, quem fez o quê, com isolamento total em relação aos outros escritórios.

## 1. Escopo

**Dentro**
1. Administração mínima da plataforma: criar, listar, suspender e reativar escritórios; convidar o primeiro Administrador.
2. Contas: convite, criação de senha, verificação em duas etapas obrigatória, entrada, saída, recuperação de senha e de acesso.
3. Vínculo de uma conta com um ou mais escritórios, com escolha e troca do escritório ativo.
4. Papéis padrão e permissões, guardados no banco e conferidos no servidor e no banco.
5. Filiais: criar, renomear e arquivar; ligar membros a filiais; restrição opcional por filial.
6. Configurações do escritório: dados usados em documentos, fuso horário, feriados locais.
7. Log de auditoria do escritório e log da plataforma.
8. Casca do produto: menu, troca de escritório, "Minha conta" e as telas de Configurações acima.

**Fora (outras fases ou decisões pendentes)**
- Autocadastro de escritório, planos, limites, teste grátis e cobrança (Fase 8; CLAUDE.md, seção 12, itens 3, 4 e 6).
- Papéis personalizados ([0004](../decisoes/0004-papeis-e-permissoes.md)).
- Entrada com Google ou SSO.
- Casos, clientes, documentos, portões de aprovação, IA e integrações (Fase 3 em diante). A fundação só deixa pronto o que eles vão usar: escritório, filial, vínculo, papel jurídico e log.
- Acesso da plataforma aos dados de negócio de um escritório (ver R-PLAT-3).

## 2. Conceitos

| Conceito | O que é |
|---|---|
| Plataforma | O Valtrio ADV como empresa. Tem seus próprios operadores, que administram os escritórios assinantes. |
| Operador da plataforma | Conta com acesso à área interna da plataforma. Não é membro de nenhum escritório por causa disso. |
| Escritório | O assinante (tenant). Dono de todos os dados de negócio. Estados: ativo ou suspenso. |
| Filial | Unidade opcional dentro do escritório (uma sede, por exemplo). Organiza e, se configurado, restringe a visão. Estados: ativa ou arquivada. |
| Conta | A pessoa que entra no sistema: e-mail, nome, senha e segundo fator. Uma conta pode ter vínculos com vários escritórios. |
| Vínculo | A participação de uma conta num escritório: papéis, filiais, restrição por filial e estado (convidado, ativo, desativado). |
| Papel | Conjunto fixo de permissões. Pode ser jurídico ou não. Um vínculo pode ter mais de um papel. |
| Permissão | Ação específica que o sistema confere, de uma lista fechada (seção 5). |
| Convite | Pedido para alguém entrar num escritório com papéis definidos. Tem validade e é de uso único. |
| Escritório ativo | O escritório em que a pessoa está trabalhando agora, escolhido ao entrar ou trocado pelo menu. |
| Evento de auditoria | Registro imutável de uma ação sensível: quem, com que papel, o quê, sobre o quê, quando e com que resultado. |

## 3. Modelo de dados (proposta técnica)

Nomes técnicos são proposta e podem mudar na implementação, desde que as regras se mantenham. Toda tabela de escritório tem `escritorio_id` obrigatório e política RLS ([0003](../decisoes/0003-modelo-multi-escritorio.md)).

| Tabela | Campos principais | Observações |
|---|---|---|
| `escritorios` | id, nome, estado (ativo, suspenso), criado_em, suspenso_em, motivo_suspensao | Criada só pela plataforma. |
| `escritorio_dados` | escritorio_id, razão social ou nome de exibição, CNPJ (opcional), telefone, e-mail, endereço, site | Usados nos documentos. Campo vazio vira marcador, nunca valor inventado. |
| `escritorio_preferencias` | escritorio_id, fuso (padrão America/Sao_Paulo), idioma (pt-BR) | Cresce com os módulos. |
| `feriados_locais` | escritorio_id, filial_id (opcional), data, nome, recorrente | Feriados nacionais vêm de uma tabela da plataforma, não por escritório. |
| `filiais` | id, escritorio_id, nome, estado (ativa, arquivada) | Nome único dentro do escritório. |
| `contas` | id (o mesmo do usuário do Supabase Auth), nome, e-mail, criada_em | Global, fora do escopo de um escritório. Cada escritório só enxerga as contas vinculadas a ele. |
| `inscricoes_oab` | conta_id, uf, número, tipo (principal ou suplementar) | Opcional. Usada depois nos documentos. |
| `vinculos` | id, escritorio_id, conta_id, estado (ativo, desativado), restrito_a_filiais (sim ou não), criado_em, desativado_em | Um por conta e escritório. Criado quando o convite é aceito; enquanto isso, a pessoa "convidada" existe só como convite pendente. |
| `vinculo_papeis` | vinculo_id, papel | Papéis da lista da seção 4. |
| `vinculo_filiais` | vinculo_id, filial_id | Filiais da pessoa. |
| `convites` | id, escritorio_id, e-mail, papéis, filiais, criado_por, expira_em, aceito_em, revogado_em | Guarda só o resumo do token, nunca o token. |
| `operadores_plataforma` | conta_id, ativo | Lista fechada, alterada só por processo controlado (não pela interface). |
| `eventos_auditoria` | id, escritorio_id, momento, conta_id, papéis no momento, ação, alvo (tipo e id), resultado (concluído, negado, falhou), detalhe seguro | Só inserção. Ver seção 8. |
| `eventos_plataforma` | mesmos campos, sem escritorio_id obrigatório | Log da área interna. |

Papéis e permissões são dados do sistema (uma tabela de referência ou um módulo de código compartilhado), com a mesma fonte usada pelo servidor e pelas políticas do banco.

## 4. Papéis padrão

Conforme [0004](../decisoes/0004-papeis-e-permissoes.md).

| Papel | Jurídico | Visão padrão de casos (fases seguintes) |
|---|---|---|
| Administrador | Não | Não vê casos por causa deste papel; cuida do escritório, da equipe e do log |
| Advogado responsável | Sim | Escritório inteiro |
| Advogado | Sim | Próprios casos |
| Atendente | Não | Próprios atendimentos |
| Operações | Não | Próprios casos |

- Um vínculo pode somar papéis (por exemplo, Advogado responsável e Administrador). As permissões se somam.
- **Restrição por filial:** quando `restrito_a_filiais` está ligado, qualquer visão de dados por filial fica limitada às filiais do vínculo, inclusive para o Advogado responsável. Desligado, vale a visão normal do papel. A filial nunca amplia acesso.
- Dado sem filial (do escritório como um todo) continua visível para quem o papel permitir, mesmo com restrição.

## 5. Permissões da fundação

Lista fechada. Novas permissões entram junto com os módulos que as usam.

| Permissão | Admin. | Adv. resp. | Advogado | Atendente | Operações |
|---|:-:|:-:|:-:|:-:|:-:|
| `escritorio.dados.editar` (dados usados em documentos) | sim | sim | não | não | não |
| `escritorio.preferencias.editar` (fuso, feriados locais) | sim | não | não | não | não |
| `filiais.gerenciar` | sim | não | não | não | não |
| `equipe.ver` | sim | sim | sim | sim | sim |
| `equipe.convidar` | sim | não | não | não | não |
| `equipe.papeis.alterar` | sim | não | não | não | não |
| `equipe.filiais.alterar` (inclui a restrição) | sim | não | não | não | não |
| `equipe.desativar` | sim | não | não | não | não |
| `equipe.segundo_fator.redefinir` | sim | não | não | não | não |
| `auditoria.ver` | sim | sim | não | não | não |
| `aprovacao.juridica` (atributo do papel; usada a partir da Fase 3) | não | sim | sim | não | não |

`equipe.ver` mostra nome, papéis, filiais e estado. E-mail e telefone dos colegas aparecem só para quem tem `equipe.convidar`.

## 6. Fluxos

### F1. Criar escritório (operador da plataforma)
1. O operador informa o nome do escritório e o e-mail do primeiro Administrador.
2. O sistema cria o escritório (ativo), as preferências padrão e um convite com o papel Administrador.
3. O e-mail de convite é enviado. Se o envio falhar, o escritório continua criado, o convite fica pendente e a tela diz claramente que o e-mail não saiu, com a opção de reenviar.
4. Registro em `eventos_plataforma` e em `eventos_auditoria` do novo escritório.

### F2. Aceitar convite
1. A pessoa abre o link. O sistema confere se o convite existe, não expirou, não foi revogado nem usado.
2. Se o e-mail ainda não tem conta: cria nome e senha. Se já tem: entra com a conta existente (com segundo fator).
3. **Segundo fator obrigatório:** quem ainda não tem autenticador configura agora (código QR e confirmação com um código). O sistema mostra códigos de recuperação de uso único, uma única vez.
4. O vínculo é criado ou ativado com os papéis e filiais do convite. O convite é marcado como aceito.
5. Convite aberto com outra conta logada (e-mail diferente) não é aceito: o sistema pede para sair e entrar com o e-mail convidado.

### F3. Entrar e trocar de escritório
1. E-mail e senha, depois o código do autenticador (ou um código de recuperação).
2. Sem segundo fator confirmado, a pessoa não chega a nenhum dado de escritório: só à tela de configurar o autenticador.
3. Com um vínculo ativo, entra direto nele. Com vários, escolhe. A última escolha é lembrada.
4. Trocar de escritório pelo menu recarrega a aplicação no novo contexto. Nada de um escritório fica visível no outro.
5. Escritório suspenso aparece na lista como suspenso e não abre.

### F4. Recuperar acesso
- **Senha esquecida:** link por e-mail, de uso único e curta validade. Depois de trocar a senha, o segundo fator continua sendo exigido.
- **Autenticador perdido:** a pessoa usa um código de recuperação. Sem códigos, um Administrador de um escritório em que ela tem vínculo ativo redefine o segundo fator (`equipe.segundo_fator.redefinir`); a pessoa configura de novo no próximo acesso. Ninguém redefine o próprio.
- **Administrador único sem acesso:** o escritório pede à plataforma, que confere a identidade fora do sistema e redefine. Tudo registrado nos dois logs.

### F5. Gerenciar a equipe (Administrador)
- **Convidar:** e-mail, papéis (ao menos um), filiais e restrição. Convite vale 7 dias, pode ser reenviado (gera novo link e invalida o anterior) ou revogado.
- **Alterar papéis, filiais e restrição** de outra pessoa. A mudança vale no próximo pedido ao servidor, sem precisar sair e entrar.
- **Desativar** um vínculo: a pessoa perde o acesso àquele escritório na hora (sessões no escritório são invalidadas). O histórico e a autoria dos registros ficam. Pode ser reativado.
- Não existe "apagar membro". A exclusão de dados pessoais segue a política de LGPD (pendente, CLAUDE.md, seção 12, item 19).

### F6. Filiais (Administrador)
Criar, renomear e arquivar. Filial arquivada some das escolhas novas, mas continua nos registros antigos. Arquivar a última filial de um membro com restrição ligada é bloqueado até ajustar o vínculo, para ninguém ficar sem visão sem querer.

### F7. Configurações do escritório
- **Dados do escritório** (`escritorio.dados.editar`): nome de exibição, razão social, CNPJ, telefone, e-mail, endereço, site. Campo vazio aparece como marcador nos documentos (por exemplo, `[TELEFONE DO ESCRITÓRIO]`).
- **Preferências** (`escritorio.preferencias.editar`): fuso horário e feriados locais (do escritório ou de uma filial). Agenda, documentos-base e mensagens prontas chegam com os módulos que os usam.

### F8. Minha conta
Nome, inscrições na OAB, troca de senha, reconfiguração do autenticador (pede o código atual), novos códigos de recuperação, encerrar outras sessões. A pessoa vê os próprios vínculos, mas não altera os próprios papéis.

### F9. Área da plataforma (operador)
Listar escritórios (nome, estado, número de membros ativos, data de criação), criar (F1), suspender com motivo, reativar, reenviar o convite do primeiro Administrador. A área não mostra nenhum dado de negócio do escritório.

## 7. Regras de negócio

Cada regra deve ter teste automatizado.

**Isolamento**
- **R-ISO-1** Nenhuma leitura ou escrita de dado de escritório acontece sem `escritorio_id` igual ao do escritório ativo da pessoa, com vínculo ativo e escritório ativo. Isso é imposto por RLS, não só pela aplicação.
- **R-ISO-2** O escritório ativo vem da sessão validada no servidor, nunca de um parâmetro enviado pelo navegador sem conferência do vínculo.
- **R-ISO-3** Políticas RLS exigem segundo fator confirmado na sessão (nível de autenticação AAL2 do Supabase).
- **R-ISO-4** A chave de serviço, que ignora RLS, só é usada no servidor e no worker, em funções nomeadas, e cada uso que altera dados gera evento de auditoria.

**Papéis e equipe**
- **R-PAP-1** Ninguém altera os próprios papéis, filiais, restrição ou estado de vínculo.
- **R-PAP-2** Todo escritório ativo tem pelo menos um vínculo ativo com o papel Administrador. Ações que deixariam zero são recusadas.
- **R-PAP-3** Todo vínculo ativo tem pelo menos um papel.
- **R-PAP-4** Só papéis com o atributo jurídico recebem `aprovacao.juridica`. Nenhuma configuração de escritório muda isso.
- **R-PAP-5** Toda permissão é conferida no servidor (e, para dados, também no banco). Esconder um botão na interface não conta como proteção.

**Convites e contas**
- **R-CON-1** Convite é de uso único, vale 7 dias e só é aceito pela conta com o mesmo e-mail.
- **R-CON-2** O token do convite e dos links de senha nunca é guardado em texto; só o resumo.
- **R-CON-3** Sem segundo fator confirmado, a conta não acessa nenhum escritório.
- **R-CON-4** Desativar um vínculo encerra o acesso àquele escritório imediatamente.

**Filiais**
- **R-FIL-1** Com restrição ligada, dados ligados a filiais aparecem só se forem das filiais do vínculo.
- **R-FIL-2** A filial nunca amplia o que o papel permite.

**Plataforma**
- **R-PLAT-1** Só contas em `operadores_plataforma` acessam a área interna, e essa lista não é alterável pela interface.
- **R-PLAT-2** Escritório suspenso não abre para ninguém, mas nenhum dado é apagado.
- **R-PLAT-3** Operadores não leem dados de negócio dos escritórios. Acesso de suporte a dados, se um dia existir, será especificado à parte, com autorização do escritório, prazo e registro.

**Honestidade operacional**
- **R-HON-1** E-mail de convite ou de senha que não saiu aparece como "não enviado", com motivo e opção de reenviar. A tela nunca afirma envio sem confirmação do provedor de e-mail.

## 8. Log de auditoria

**O que registra (fundação):** criação, suspensão e reativação de escritório; convites (criar, reenviar, revogar, aceitar); alterações de papéis, filiais, restrição e estado de vínculo; redefinição de segundo fator; alteração de dados e preferências do escritório; criação, renomeação e arquivamento de filial; entradas com falha repetida e bloqueios; tentativas negadas por permissão.

**Campos:** momento, conta, papéis da pessoa no momento, ação (código fixo, por exemplo `equipe.papeis.alterar`), alvo (tipo e id), resultado (concluído, negado ou falhou) e detalhe seguro (por exemplo, "papéis: Advogado → Advogado, Administrador").

**Regras**
- Só inserção: nenhum papel, nem a chave de serviço pela aplicação, altera ou apaga eventos.
- Sem conteúdo sigiloso: nada de senhas, tokens, códigos, conteúdo de documentos ou de conversas.
- Quem tem `auditoria.ver` vê o log do próprio escritório, com filtro por período, pessoa, ação e resultado. A restrição por filial não esconde eventos da equipe.
- Retenção: definida pela política de LGPD (pendente). Até lá, nada é apagado.

## 9. Telas da Fase 2

| Tela | Quem vê | Conteúdo |
|---|---|---|
| Entrar | Todos | E-mail e senha; depois o código do autenticador. Link "Esqueci a senha". |
| Configurar autenticador | Conta sem segundo fator | Código QR, campo de confirmação, códigos de recuperação. |
| Aceitar convite | Quem tem o link | Nome do escritório, papéis oferecidos, criação de senha ou entrada. |
| Escolher escritório | Conta com vários vínculos | Lista de escritórios, com estado. |
| Casca | Membros | Menu com os módulos disponíveis na fase (só Configurações e Minha conta na Fase 2), troca de escritório, sair. |
| Configurações › Escritório | Com permissão | Dados do escritório e preferências. |
| Configurações › Equipe | `equipe.ver` (ações conforme permissão) | Lista de membros, convites pendentes, convidar, editar vínculo, desativar, redefinir segundo fator. |
| Configurações › Filiais | `filiais.gerenciar` | Lista, criar, renomear, arquivar. |
| Configurações › Log de auditoria | `auditoria.ver` | Tabela filtrável, com o resultado sempre em texto e ícone. |
| Minha conta | Todos | Seção F8. |
| Plataforma › Escritórios | Operadores | Seção F9. |

Interface conforme a seção 9 do CLAUDE.md: tema escuro, carimbo para estados de decisão (aqui, por exemplo, estado do convite e do vínculo), estado nunca só por cor, 12 px mínimo, teclado e leitor de tela, 390 a 1440 px.

## 10. Critérios de aceite

1. Dois escritórios de teste com dados fictícios: nenhuma consulta, por interface, API ou acesso direto ao banco com a sessão de um membro, devolve dados do outro.
2. Um membro sem segundo fator não lê nenhuma tabela de escritório, mesmo chamando a API diretamente.
3. Todos os testes das regras da seção 7 passam.
4. Cada ação da lista da seção 8 gera exatamente um evento com os campos corretos, e eventos não podem ser alterados nem apagados.
5. O fluxo F1 → F2 → F3 → F5 funciona de ponta a ponta em homologação, com e-mail real de teste.
6. As telas passam na verificação de acessibilidade (teclado, leitor de tela, contraste) em 390 e 1440 px.
7. Nenhum segredo no repositório; ambientes local, homologação e produção separados ([0002](../decisoes/0002-hospedagem-e-ambientes.md)).

## 11. Pontos aprovados como proposta

Aprovados junto com a especificação; podem mudar depois sem afetar o resto:

1. **Provedor de e-mail transacional** para convites e senha: necessário na Fase 2, porque o envio padrão do Supabase serve só para testes. A escolha do provedor está na seção 12 do CLAUDE.md, item 2.
2. **Tempo de sessão:** proposta de encerrar após 12 horas sem uso e pedir o segundo fator de novo a cada 30 dias por aparelho.
3. **Validade do convite:** 7 dias (proposta).
4. **Permissões do Advogado responsável:** a tabela da seção 5 dá a ele edição dos dados do escritório e leitura do log, mas não a gestão da equipe. Quem quiser as duas coisas acumula o papel de Administrador.
5. **Retenção do log e dos dados de contas desativadas:** depende da política de LGPD (CLAUDE.md, seção 12, item 19).

## 12. Estado da implementação

Atualizado em 07/12/2026.

**Feito (banco e regras)**
- `packages/dominio`: papéis, matriz de permissões e regras de equipe, convites, filiais e códigos de recuperação, em TypeScript puro.
- `packages/db`: migrações em `supabase/migrations` com todas as tabelas da seção 3, RLS em todas elas, privilégios fechados por padrão (o navegador só lê; alterações só por funções) e as funções dos fluxos F1 a F9.
- Cada função confere a permissão no banco, aplica as regras da seção 7 e grava o evento de auditoria na mesma transação. Recusas voltam como `{ ok: false, motivo, mensagem }` e ficam no log como "negado".
- Testes: regras do domínio (Vitest) e banco contra o Supabase local, cobrindo isolamento entre escritórios, segundo fator, escritório ativo, escrita direta bloqueada, papéis, último administrador, convites, filiais, configurações, log de auditoria, área da plataforma e Minha conta. Um teste de contrato garante que a matriz do banco é igual à do domínio.

**Feito (telas, `apps/web`)**
- Entrada (F3): e-mail e senha, depois o código do autenticador. Sem autenticador confirmado, a única tela é a de configurar (código QR e chave para digitar). Depois de confirmar, a pessoa gera os códigos de recuperação, mostrados uma vez.
- Autenticador perdido (F4): código de recuperação apaga o autenticador e leva a configurar outro. Senha esquecida: link por e-mail (serviço do Supabase), troca de senha só depois do segundo fator.
- Convite (F2): o link mostra escritório, e-mail e papéis; cria a conta (com o e-mail do convite, nunca do formulário) ou pede para entrar; sessão com outro e-mail é recusada com a opção de sair.
- Escolher e trocar de escritório (F3), com estado suspenso visível.
- Configurações: Escritório (dados, fuso, feriados locais), Equipe (membros, convites pendentes com reenviar e cancelar, convidar, e uma página por membro para papéis, filiais, desativar ou reativar e redefinir o segundo fator), Filiais e Log de auditoria (filtros por período, pessoa, ação e resultado; horários no fuso do escritório).
- Minha conta (F8): nome, inscrições na OAB, senha, troca de autenticador (pede o código do atual), códigos de recuperação novos, encerrar outras sessões, lista de escritórios.
- Plataforma (F9): lista, criar escritório com convite, suspender com motivo, reativar, reenviar o convite do primeiro Administrador.
- E-mail de convite por adaptador (`src/lib/email`): Mailpit no ambiente local e Resend em homologação e produção. A tela diz "não foi enviado", com o motivo, quando o provedor não confirma (R-HON-1).
- Teste de contraste das cores do tema (`packages/ui/test`) e teste de ponta a ponta com Playwright (`apps/web/e2e`): operador cria escritório, Administrador aceita o convite e configura o autenticador, sai e entra de novo, cria uma filial, convida uma pessoa, confere o log, e a pessoa convidada entra para ser gerenciada.
- Verificação de acessibilidade (critério 6) dentro do teste de ponta a ponta (`apps/web/e2e/acessibilidade.ts`), sem dependência nova. Cada tela da seção 9 é conferida em 390 e 1440 px: idioma, título da página, uma região principal e um `h1`; nome acessível em campos, botões, links e imagens; ids sem repetição; texto com no mínimo 12 px e contraste de 4,5:1 sobre o fundo real; nenhuma rolagem horizontal; e o percurso inteiro com Tab, em que cada parada precisa estar visível e ter indicador de foco com contraste de 3:1. O menu do celular também é conferido aberto, fechando com Esc (o foco volta ao botão) e ao escolher uma página.
- Correções de acessibilidade de 07/12/2026: o anel de foco de botões, campos e seletores passou de 50% de opacidade (2,9:1 sobre o cartão) para a cor de foco sólida (7,9:1); botões repetidos numa mesma tela dizem a que se referem para o leitor de tela ("Remover feriado Carnaval", "Arquivar filial Centro", "Reenviar convite para…"), sempre começando pelo texto visível; os rótulos "Papéis" e "Filiais" da Equipe são lidos também no desktop; o link dentro de texto em Códigos de recuperação é sublinhado; dados do escritório em modo só leitura aparecem legíveis (campo somente leitura) em vez de desativados a 50%; o menu do celular fecha ao trocar de página e com Esc.

**Escolhas de implementação** (dentro do que a especificação permite)
- O escritório ativo fica gravado na conta (`contas.escritorio_ativo_id`) e é trocado só pela função `escolher_escritorio`, que confere o vínculo. Trocar de escritório numa aba vale para as outras abas da mesma conta.
- Senha com mínimo de 10 caracteres, com letras e números.
- O segundo fator é conferido pelo nível de autenticação da sessão (AAL2 do Supabase) dentro das políticas RLS.
- Os códigos de recuperação são do próprio Valtrio (o Supabase não tem): 10 códigos de 10 caracteres, guardados só como resumo SHA-256.
- O token do convite é gerado pelo servidor do app, vai só no e-mail e o banco guarda o resumo (R-CON-2). O link do convite fica na URL, por isso o app manda `Referrer-Policy: no-referrer`.
- A conta de quem aceita convite é criada pelo servidor com a chave secreta do Supabase (o cadastro aberto está desligado). É o único uso da chave secreta no app.

**Falta**
- Critério de aceite 5 em homologação: ambiente de homologação, Resend com domínio verificado e e-mail real de teste (depende do domínio do produto, CLAUDE.md, seção 12, item 2).
- Critério de aceite 6: a parte automática passa em todas as telas (ver "Feito"). Falta uma passada com leitor de tela de verdade (VoiceOver no macOS e no iPhone, NVDA no Windows) nos fluxos de entrada, convite e Equipe, para conferir a ordem de leitura e os anúncios das mensagens de resultado. Telas sem cobertura automática: Redefinir senha vinda do link do e-mail (a tela é a mesma de Nova senha, que é verificada) e Convite indisponível ou para outro e-mail.
- E-mail de senha esquecida pelo nosso adaptador: hoje sai pelo serviço do Supabase. Em homologação, configurar o SMTP do Supabase com o Resend.
- Registro no log das entradas com falha repetida e dos bloqueios. Hoje a entrada tem só o limite de tentativas do Supabase, sem evento no log.
- Sessão encerrada não vale mais no app na hora, mas o token de acesso já emitido continua aceito pelo banco até vencer (1 hora). Na desativação de vínculo isso não importa (o RLS confere o vínculo); na redefinição do segundo fator, a pessoa pode manter acesso por até 1 hora. Proposta: conferir no banco se a sessão do token ainda existe.
- Tempo de sessão da seção 11 (12 horas sem uso, segundo fator a cada 30 dias): depende de configuração do Supabase em homologação e produção.
- Carga dos feriados nacionais (fonte a definir).
