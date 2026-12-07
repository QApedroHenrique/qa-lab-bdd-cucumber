---
name: revisar
description: Revisa a implementação de uma tarefa de cenários BDD contra o task.md, o plano e as regras do projeto. Último passo do fluxo.
argument-hint: <slug da task>
disable-model-invocation: true
---

# /revisar — revisão final

Revise o que foi implementado para `.claude/tasks/$ARGUMENTS/` (sem argumento: pasta mais recente).
Base: `git diff`, `task.md` e `plano.md`.

Papel: revisor exigente. Só aponte problemas reais, com arquivo:linha e um cenário concreto.
Não corrija nada sem o usuário pedir.

## Checklist
1. **Critérios de aceite:** cada um tem cenário que **falharia** se o comportamento quebrasse?
2. **Gherkin:** fala de negócio, sem detalhe de tela; um analista entenderia; `Esquema` no lugar de cópias.
3. **Oráculo:** saldo e extrato pela API, em centavos; esperado vindo do Gherkin, nunca da tela.
4. **Isolamento:** cliente próprio por cenário; nada depende de outro cenário nem da massa padrão.
5. **Defeitos:** cada `@defeito` tem BUG-NN no relatório e falha no `Então` pelo motivo certo (mensagem lida).
6. **Sincronização:** ação por `Pagina.enviar()`; lista de contas esperada; nenhuma espera fixa.
7. **Estabilidade:** `npm test` 3 vezes sem diferença.
8. **Rastreabilidade:** CT sem repetir, `docs/casos-de-teste.md` atualizado, `npm run docs:verificar` passa.
9. **Escopo:** nada além do pedido; nenhum `console.log`, passo sem uso ou código morto.

## Saída
Grave `.claude/tasks/<slug>/revisao.md` e mostre:
```markdown
**Veredito:** aprovado | aprovado com ressalvas | reprovado

| Severidade | Arquivo:linha | Problema | Cenário | Correção sugerida |
```
Se rodou os testes, informe o resultado real. Se não rodou, diga que não rodou.
