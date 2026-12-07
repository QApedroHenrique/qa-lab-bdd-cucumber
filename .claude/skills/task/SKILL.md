---
name: task
description: Transforma um pedido solto em uma especificação fechada (task.md) de cenários BDD no ParaBank. Primeiro passo do fluxo task → plano → questionar → feature → revisar.
argument-hint: <descrição do que você quer especificar>
disable-model-invocation: true
---

# /task — especificar a tarefa

Pedido do usuário: **$ARGUMENTS**

Objetivo: gerar `.claude/tasks/<slug>/task.md`, curto e sem ambiguidade. **Não escreva feature nem passo nesta etapa.**

## Passos
1. Escolha um `<slug>` curto em kebab-case (ex.: `limite-de-pagamento`).
2. Leia só o necessário: as features da funcionalidade, `docs/casos-de-teste.md`, `docs/relatorio-de-defeitos.md`.
3. **Sonde o ParaBank local** (`npm run parabank:subir`) pela tela e pela API REST (`/services/bank/openapi.json`) antes
   de afirmar qualquer comportamento. Use um cliente novo por sondagem. Erro do servidor: leia `.ferramentas/parabank.log`.
   Se não conferiu, registre como suposição.
4. Para cada regra, ache o **oráculo**: texto da própria tela, outra regra do próprio sistema, configuração do admin,
   código-fonte do ParaBank (github.com/parasoft/parabank) ou regra física do negócio (dinheiro não se cria).
   Sem oráculo, é observação, não defeito.
5. Se faltar informação que **muda o resultado** (regra de negócio, escopo), pergunte ao usuário.

## Formato do task.md
```markdown
# <título>

## Objetivo
1–3 frases: a regra de negócio coberta e o risco (dinheiro errado, conta inutilizada, crédito fora da política).

## Comportamento observado
Tabela: área → observado (passos e resultado, tela e API) → oráculo.

## Critérios de aceite
- [ ] Dado / quando / então, na linguagem do cliente. Controle ao lado de cada defeito.

## Defeitos suspeitos
Viram cenário `@defeito @BUG-NN` se confirmados.

## Fora de escopo
## Suposições
```

Termine dizendo o caminho do arquivo e sugerindo `/plano <slug>`.
