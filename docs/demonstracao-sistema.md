# Demonstração do sistema (página `/sistema`)

Página da landing que mostra como o Valtrio ADV vai funcionar por dentro. Ela abre no painel do **Assessor** e dá acesso a todos os módulos do menu. A landing apresenta o produto; esta página deixa a pessoa explorar o sistema. Pedido do dono em 06/12/2026; os módulos foram abertos no mesmo dia, também a pedido dele.

## O que ela é

- Uma **demonstração só de frontend**, dentro de `apps/site`, com **dados fictícios**.
- Não tem login, backend, banco de dados nem integração. Nada é enviado, salvo ou aprovado de verdade.
- Não define a stack, o layout nem as telas do produto real. Serve para apresentar a ideia e colher reação.

## Painel do Assessor

Baseado no módulo Assessor do [README, seção 8](../README.md#8-funcionalidades-conceituais-por-módulo):

| Área | Conteúdo |
|---|---|
| Menu lateral | Módulos do produto com contadores. Cada um abre a sua tela (ver abaixo). |
| Barra superior | Trilha com o módulo atual, busca que filtra os itens da tela aberta, avisos e botão "Novo caso" (avisa que é demonstração). |
| Resumo do dia | Saudação, o que espera aprovação e o progresso do dia. |
| Filtro por etapa | Todos, Atendimento, Produção, Auditoria, Protocolo, Andamentos. Muda indicadores e quadro. |
| Indicadores | Prazos fatais em 7 dias, aguardando aprovação, mensagens sem resposta, em auditoria. |
| Quadro | Preparado pela IA → Aguardando advogado → Concluído. |
| Lista | Os mesmos casos em tabela, com etapa, responsável e prazo. |
| Prazos | Próximos prazos em ordem, com quantos dias faltam. |
| Lateral direita | Agenda de hoje, atividade recente e casos por etapa. |

## Telas dos módulos

Cada módulo do menu abre uma tela na mesma página, com endereço próprio (`/sistema#atendimento`, `/sistema#producao` e assim por diante), para poder ser compartilhado e para o botão voltar do navegador funcionar. O conteúdo de cada tela vem das funcionalidades conceituais do [README, seção 8](../README.md#8-funcionalidades-conceituais-por-módulo). Nenhuma tela inventa função que não esteja lá.

| Módulo | O que a tela mostra | Interação na demonstração |
|---|---|---|
| Atendimento | Fila de conversas por urgência, com canal e etiqueta de área; conversa no estilo de aplicativo de mensagens, com fundo de rabiscos próprios em traço claro (`src/assets/fundo-conversa.svg`); faixa de próximo passo; mensagens prontas; modo da assistente (desligada, sugerir, automática); documentos-base do cliente; pausa geral da assistente, no canto superior direito da tela e na caixa da assistente do menu lateral. | Trocar de conversa, mudar o modo da assistente, assumir a conversa (a assistente para), inserir mensagem pronta e "enviar", que só aparece como não enviada. Pausar a assistente em todas as conversas de uma vez: nenhuma resposta automática sai, os modos ficam travados, uma faixa avisa a pausa na conversa e o menu lateral mostra "Assistente pausada". Retomar devolve cada conversa ao modo que tinha antes. As duas ações entram no log de auditoria. |
| Clientes | Lista com busca por nome, CPF mascarado, telefone e caso; ficha com dados, casos, documentos e histórico. | Escolher um cliente abre a ficha. |
| Produção | Checklist de documentos do caso, pastas por estágio com cópias PDF, aviso de originais preservados, minuta com marcadores no lugar de dados que faltam. | Aprovar a checklist libera o botão manual "Iniciar produção", que escreve a minuta como rascunho. Exportar DOCX ou PDF só avisa que é simulação. |
| Aprovações | Fila de minutas, checklists e respostas processuais por advogado, com prazo, responsável e versão; pendências por advogado. | Aprovar (com selo animado), pedir correção ou recusar. A decisão fica presa à versão mostrada. |
| Auditoria | Relatório da IA com as 16 categorias, classificação de aptidão e mudanças propostas com o texto atual e o proposto. | Aceitar ou rejeitar cada mudança. A validação humana só libera depois que todas forem decididas. |
| Protocolo | Peças aprovadas prontas para protocolo e as etapas: conferência final, dados de autuação, registro e confirmação do advogado. | Avançar as etapas com confirmação em dois passos. No fim, a tela mostra "aguardando recibo do tribunal": sem recibo real, não há sucesso. |
| Andamentos | Linha do tempo de movimentações com número CNJ fictício, eventos em destaque, prazos e aviso ao cliente em linguagem simples preparado pela IA. | Marcar como lido, concluir e aprovar o aviso para envio (simulado). |
| Treinamento de IA | Agentes (atendimento, organização documental, produção, auditoria, andamentos), instruções versionadas, temas proibidos, exemplos e teste de resposta. | Testar uma pergunta de exemplo e ver a resposta; a regra de aprovação humana aparece travada. Publicar versão é simulado. |
| Integrações | Categorias de integração com estado (conectada, pendente, com erro, futura). Os provedores aparecem como "a definir", porque essa escolha está pendente (CLAUDE.md, seção 12). | "Verificar conexão" simula uma checagem somente leitura, sem disparar operação. |
| Configurações | Dados do escritório usados em documentos (com marcadores), usuários fictícios com os papéis padrão, preferências por escritório (agenda, documentos-base, fuso) e log de auditoria. | As ações feitas nos outros módulos entram no log de auditoria desta tela durante a visita. |

Os papéis mostrados em Configurações seguem os papéis padrão decididos em [0004](decisoes/0004-papeis-e-permissoes.md); as pessoas e as permissões detalhadas são fictícias. O nome da assistente aparece só como "Assistente", porque o nome "Ana" também está pendente.

## Regras do produto que a demonstração respeita

- **A IA prepara, o advogado decide.** No quadro, a IA só coloca itens em "Preparado pela IA". Mover para "Concluído" exige o clique em **Aprovar**, que representa a decisão humana.
- **Honestidade operacional.** Toda ação mostra um aviso dizendo que é simulada. Nada aparece como enviado ou protocolado de verdade.
- **Aprovação presa à versão.** Cada aprovação mostra a versão e o hash do material. Aprovar a checklist em Produção ou em Aprovações dá no mesmo, e as duas telas ficam em sincronia.
- **Produção começa pela mão de alguém.** "Iniciar produção" só libera depois da checklist aprovada, e a minuta sai como rascunho, com marcadores onde falta dado.
- **Protocolo sem recibo não é sucesso.** A confirmação do advogado é em dois passos e termina em "Aguardando o recibo do tribunal".
- **Originais nunca alterados.** As pastas trabalham sobre cópias, e o contrato com o cliente fica fora do pacote do juízo.
- **Parar a assistente é sempre possível.** A equipe pode pausar a assistente numa conversa (assumir) ou em todas de uma vez (pausa geral). Pausar é imediato e não pede confirmação, porque parar é o lado seguro; enquanto durar a pausa, nada é respondido automaticamente.
- **Campos obrigatórios bloqueiam o envio.** Mensagem pronta com campo a preencher (por exemplo, `{data_e_hora}`) não pode ser enviada até ele ser completado.
- **Log de auditoria.** As ações feitas nas telas entram no log de Configurações durante a visita, com quem, ação e resultado.
- **Estado nunca só por cor:** selos sempre com texto.
- **Movimento reduzido:** com `prefers-reduced-motion`, a simulação ao vivo para e tudo aparece no estado final.

## Fora do escopo

Administração da plataforma (fora do menu do escritório), login, permissões reais, persistência e qualquer integração. Ao recarregar a página, tudo volta ao estado inicial.
