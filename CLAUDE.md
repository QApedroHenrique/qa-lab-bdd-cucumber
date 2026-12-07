# QA Lab — BDD com Cucumber e Gherkin

Regras de negócio do **ParaBank** (banco de demonstração da Parasoft) escritas em Gherkin em português e executadas
com Cucumber + Playwright. O ParaBank não é nosso: testamos e relatamos, não corrigimos. Tudo em português (código,
features, docs, commits).

## Stack
Node 22+ · @cucumber/cucumber 13 · Playwright 1.65 (como biblioteca: `chromium` e `expect` de `@playwright/test`) ·
TypeScript (strict, via `tsx`) · ESLint · GitHub Actions + Pages. ParaBank: imagem `parasoft/parabank` com digest fixo.

## Comandos
| Comando | Uso |
|---|---|
| `npm run parabank:preparar` | Uma vez: baixa Tomcat + ParaBank (camadas da imagem) e JRE 21, confere SHA-256 |
| `npm run parabank:subir` | Sobe o ParaBank local em primeiro plano (no PowerShell: `node scripts/parabank-local.mjs subir`, porque o `npm.ps1` é bloqueado pela política de scripts). Log em `.ferramentas/parabank.log` |
| `npm test` | Base zerada + configuração conferida → Cucumber → verificador (~3 min) |
| `npm test -- --tags @CT-TRF-01` | Um caso (ou `@transferencia`, `"not @defeito"`) |
| `npm run lint` · `npm run typecheck` | Qualidade do código |
| `npm run docs:verificar` | Rastreabilidade features × casos × defeitos |
| `node scripts/reproduzir-bug-15.mjs 20 5` | Reprodução manual da corrida na numeração (fora da suíte) |

## Onde fica cada coisa
- `features/*.feature`: a especificação. Uma por funcionalidade, `# language: pt`, `Regra:` agrupando cenários.
- `src/passos/`: `comuns.ts` (cliente, saldos, extrato, mensagem), `acesso.ts`, `operacoes.ts`.
- `src/paginas/`: Page Objects. `Pagina.enviar()` espera o jQuery terminar; `escolherConta()` espera a opção da lista.
- `src/api/parabank.ts`: oráculo (saldo e extrato pela API, valor como texto) e preparação (cadastro, ajuste de saldo).
- `src/suporte/`: `mundo.ts` (World), `ganchos.ts` (navegador, contexto por cenário, evidência), `parametros.ts`
  (`{dinheiro}` = "US$ 1.234,56", `{conta}`), `expect.ts`, `exigir.ts`.
- `scripts/`: ParaBank local, inicialização da base, execução, verificador de resultado, rastreabilidade.
- `docs/casos-de-teste.md` (CT-XXX-NN), `docs/relatorio-de-defeitos.md` (BUG-NN), `docs/plano-de-teste.md`.

## Regras que não podem ser quebradas
- **Gherkin fala de negócio.** Nada de seletor, URL, clique ou nome de campo técnico nas features. O "como" fica nos
  passos e Page Objects.
- **Oráculo fora da tela:** saldo e extrato pela API REST, em centavos inteiros. O esperado vem do Gherkin.
- **Cada cenário cria o próprio cliente.** Nenhum cenário depende de outro nem de dado da massa padrão.
- **Seletores:** `getByRole`/`getByText` ou `id`/`name` do formulário (o ParaBank não tem `data-test`). Nunca classe
  CSS ou XPath. Nada de `waitForTimeout` ou `force: true` (o ESLint barra). Sem `if` em passo: crie outro passo.
- **Defeito = cenário do comportamento CORRETO** com `@defeito @BUG-NN` + linha no relatório de defeitos. O verificador
  exige que ele falhe num passo `Então`. Nunca ajustar o cenário para o defeito passar.
- **Asserção negativa só depois de a tela reagir:** a ação passa por `Pagina.enviar()`.
- **ParaBank só local ou contêiner do CI.** O público tem admin aberto e configuração alterada por terceiros.
- **Suíte em série** (`parallel: 1`) enquanto existir o BUG-15. Instabilidade se investiga pelo log
  (`.ferramentas/parabank.log`), não com retry.

## Convenções
- Tag `@CT-XXX-NN` em cada `Cenário` ou bloco de `Exemplos`. Prefixos: ACS (cadastro e acesso), TRF (transferência),
  PAG (pagamento), EMP (empréstimo), ABR (abertura de conta), EXT (extrato). `@smoke` no caminho crítico.
- Caso novo ⇒ linha nova em `docs/casos-de-teste.md` (ID, cenário, técnica, prioridade 🔴🟡🟢, defeito).
- Defeito novo ⇒ linha na tabela de `docs/relatorio-de-defeitos.md` (com o CT) + seção com passos, esperado, obtido,
  impacto e correção.

## Fluxo de trabalho com skills
Para qualquer mudança não trivial, usar em ordem: `/task` → `/plano` → `/questionar` → `/feature` → `/revisar`.
Os artefatos ficam em `.claude/tasks/<slug>/` (`task.md`, `plano.md`, `questoes.md`, `revisao.md`).
