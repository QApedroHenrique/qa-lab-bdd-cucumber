---
name: plano
description: Gera o plano de ação (plano.md) a partir do task.md de uma tarefa de cenários BDD no ParaBank. Segundo passo do fluxo.
argument-hint: <slug da task>
disable-model-invocation: true
---

# /plano — plano de ação

Task: `.claude/tasks/$ARGUMENTS/task.md` (sem argumento: pasta mais recente em `.claude/tasks/`).

Objetivo: gerar `.claude/tasks/<slug>/plano.md`. **Não altere código nem feature nesta etapa.**

## Passos
1. Leia o `task.md` e **apenas** os arquivos que serão tocados.
2. Planeje na ordem: Gherkin (features) → passos → Page Objects / API → docs.
3. **Reaproveite frases de passo existentes** (`src/passos/`). Passo novo só se a frase do negócio for outra.
   Prefira `Esquema do Cenário` + `Exemplos` a cenários copiados que só mudam o valor.
4. Para cada critério de aceite, defina o caso: próximo ID livre do prefixo (ACS, TRF, PAG, EMP, ABR, EXT), técnica,
   prioridade e defeito (se houver). Todo defeito tem um controle ao lado.

## Formato do plano.md
```markdown
# Plano — <título>

## Arquivos
| Arquivo | Mudança |

## Passos
1. ... (pequenos e verificáveis)

## Casos de teste
| ID | Cenário | Técnica | Prioridade | Defeito |

## Riscos de automação
Para cada item, "afeta" ou "não afeta" + como será tratado:
cenário dependente de outro · massa compartilhada · lista carregada por AJAX · asserção negativa antes da resposta ·
oráculo (de onde vem o esperado) · @defeito falhando fora do Então · defeito mascarado · configuração do ParaBank ·
local × CI · dinheiro (centavos).

## Como validar
Comandos exatos (`npm test -- --tags @CT-XXX-NN`, `npm test` 3 vezes, `npm run lint`, `npm run typecheck`,
`npm run docs:verificar`).
```

Termine sugerindo `/questionar <slug>`.
