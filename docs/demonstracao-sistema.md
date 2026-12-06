# Demonstração do sistema (página `/sistema`)

Página da landing que mostra como o Valtrio ADV vai funcionar por dentro, a partir do painel do **Assessor**. A landing apresenta o produto; esta página deixa a pessoa explorar o painel. Pedido do dono em 06/12/2026.

## O que ela é

- Uma **demonstração só de frontend**, dentro de `apps/site`, com **dados fictícios**.
- Não tem login, backend, banco de dados nem integração. Nada é enviado, salvo ou aprovado de verdade.
- Não define a stack, o layout nem as telas do produto real. Serve para apresentar a ideia e colher reação.

## O que ela mostra

Baseado no módulo Assessor do [README, seção 8](../README.md#8-funcionalidades-conceituais-por-módulo):

| Área | Conteúdo |
|---|---|
| Menu lateral | Módulos do produto com contadores. Só o Assessor está aberto na demonstração; os outros avisam isso ao clicar. |
| Barra superior | Busca que filtra os casos do quadro, avisos e botão "Novo caso" (avisa que é demonstração). |
| Resumo do dia | Saudação, o que espera aprovação e o progresso do dia. |
| Filtro por etapa | Todos, Atendimento, Produção, Auditoria, Protocolo, Andamentos. Muda indicadores e quadro. |
| Indicadores | Prazos fatais em 7 dias, aguardando aprovação, mensagens sem resposta, em auditoria. |
| Quadro | Preparado pela IA → Aguardando advogado → Concluído. |
| Lista | Os mesmos casos em tabela, com etapa, responsável e prazo. |
| Prazos | Próximos prazos em ordem, com quantos dias faltam. |
| Lateral direita | Agenda de hoje, atividade recente e casos por etapa. |

## Regras do produto que a demonstração respeita

- **A IA prepara, o advogado decide.** No quadro, a IA só coloca itens em "Preparado pela IA". Mover para "Concluído" exige o clique em **Aprovar**, que representa a decisão humana.
- **Honestidade operacional.** Toda ação mostra um aviso dizendo que é simulada. Nada aparece como enviado ou protocolado de verdade.
- **Estado nunca só por cor:** selos sempre com texto.
- **Movimento reduzido:** com `prefers-reduced-motion`, a simulação ao vivo para e tudo aparece no estado final.

## Fora do escopo

Outros módulos, login, permissões reais, persistência e qualquer integração.
