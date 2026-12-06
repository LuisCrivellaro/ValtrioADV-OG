# 0006 — Provedor de IA e custo do consumo

- **Data:** 06/12/2026
- **Status:** confirmada pelo dono

## Contexto

A IA atua na assistente de atendimento e nos agentes jurídicos (organização documental, minutas, auditoria, avisos ao cliente). Precisava-se escolher o provedor principal e quem paga o consumo.

## Opções avaliadas

- **Provedor:** Anthropic (Claude), OpenAI, ou dois provedores desde o início.
- **Custo:** incluído no plano pela plataforma, com limite; chave própria de cada escritório; híbrido.

## Escolha

- **Provedor principal: Anthropic (Claude)**, atrás de um adaptador de IA, de modo que trocar ou somar outro provedor não exija reescrever o produto.
- **Custo: a plataforma paga**, com o consumo incluído no plano, uma cota mensal por escritório e pacotes extras.

## Por que

Os textos do produto são longos e jurídicos, com leitura de muitos documentos e redação cuidadosa em português. Incluir o consumo no plano simplifica a venda e dá controle de margem à plataforma.

## Consequências

- Chamadas de IA só no servidor ou no worker; a chave nunca chega ao navegador.
- O consumo é medido por escritório (e por funcionalidade), para aplicar a cota e calcular custo.
- O valor das cotas e dos pacotes depende da decisão de preços e planos (CLAUDE.md, seção 12).
- **LGPD:** os dados enviados ao provedor saem do Brasil. Isso precisa constar nos termos de uso, na política de privacidade e no contrato de operador com os escritórios (transferência internacional), e o envio deve se limitar ao necessário para cada tarefa.
- Modelos específicos e parâmetros são escolhidos por tarefa na Fase 6, com testes de qualidade em pt-BR.
