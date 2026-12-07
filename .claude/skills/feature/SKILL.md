---
name: feature
description: Implementa uma tarefa de cenários BDD seguindo o plano.md aprovado, com features, passos, Page Objects e documentação. Quarto passo do fluxo.
argument-hint: <slug da task>
disable-model-invocation: true
---

# /feature — implementação

Siga `.claude/tasks/$ARGUMENTS/plano.md` (com `task.md` e `questoes.md` como referência).
Sem argumento: pasta mais recente em `.claude/tasks/`. Se não existir plano, pare e sugira `/task` e `/plano`.

## Regras
- Siga o plano. Se precisar desviar, diga o motivo e atualize o `plano.md`. Nada fora do escopo.
- Respeite as "Regras que não podem ser quebradas" do `CLAUDE.md`: Gherkin de negócio, oráculo pela API, cliente
  próprio por cenário, seletores permitidos, `@defeito @BUG-NN`, ação por `Pagina.enviar()`, sem `if` em passo.

## Ordem
1. Gherkin primeiro (controles, depois os `@defeito`), com `@CT-XXX-NN` em cada cenário ou bloco de `Exemplos`.
2. Passos (reaproveitando frases), Page Objects e API.
3. Docs: `docs/casos-de-teste.md`; `docs/relatorio-de-defeitos.md` (linha na tabela + seção com passos, esperado,
   obtido, impacto e correção); README se mudou contagem.

## Validação (obrigatória)
1. `npm test -- --tags @CT-XXX-NN` para cada caso novo, depois `npm test` **3 vezes**.
2. Confira no resumo do verificador que cada `@defeito` falhou **no `Então` certo** e leia a mensagem: ela tem de
   descrever o defeito, não um problema de preparação.
3. `npm run lint`, `npm run typecheck`, `npm run docs:verificar`.

Ao final, informe: arquivos alterados, CTs criados, resultado real dos comandos (cole a falha, se houver).
Sugira `/revisar <slug>`. Não faça commit sem o usuário pedir.
