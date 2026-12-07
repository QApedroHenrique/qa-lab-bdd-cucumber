# Plano — BDD com Cucumber no ParaBank

## Arquivos
| Arquivo | Mudança |
|---|---|
| `package.json`, `tsconfig.json`, `eslint.config.mjs`, `cucumber.mjs`, `.gitignore` | Projeto novo: Cucumber 13 + Playwright 1.65 (biblioteca) + `tsx`, TS strict, ESLint |
| `scripts/parabank-local.mjs` | (já existe) prepara e sobe o ParaBank local, preso ao 127.0.0.1, `en-US`, UTC |
| `scripts/inicializar-base.mjs` | `initializeDB.htm` + confere a configuração do admin (515,50 · 100,00 · ws · funds · 20). Aborta se divergir |
| `scripts/executar.mjs` | `npm test`: inicializa a base → Cucumber (repassa os argumentos) → verificador. Um só comando, igual no Windows e no CI |
| `scripts/verificar-resultado.mjs` | Lê `relatorio/mensagens.ndjson`: sem `@defeito` tem de passar; com `@defeito` tem de falhar **num passo `Então`**. Resumo no terminal e no job |
| `scripts/verificar-rastreabilidade.mjs` | Features × `docs/casos-de-teste.md` × `docs/relatorio-de-defeitos.md` (tags `@CT-*` e `@BUG-*`) |
| `features/*.feature` | `# language: pt`: acesso, transferência, pagamento de contas, empréstimo, abertura de conta, extrato |
| `src/suporte/mundo.ts` | World: contexto do navegador, páginas, cliente da API, cliente do teste e apelidos das contas |
| `src/suporte/ganchos.ts` | Navegador por worker; contexto novo por cenário; captura de tela anexada ao relatório quando falha |
| `src/suporte/parametros.ts` | Tipo `{dinheiro}` ("US$ 1.000,00" → texto para o formulário + centavos) e `{conta}` (corrente, poupança, empréstimo) |
| `src/api/parabank.ts` | Oráculo: saldo e extrato pela API REST (valor lido como **texto**), cadastro do cliente pelo formulário |
| `src/dinheiro.ts` | Texto → centavos inteiros; recusa mais de 2 casas |
| `src/paginas/*.ts` | Page Objects: acesso, visão geral, transferência, pagamento, empréstimo, abertura de conta |
| `src/passos/*.ts` | Passos na linguagem do negócio, um arquivo por funcionalidade + `comuns.ts` |
| `.github/workflows/bdd.yml` | Qualidade → ParaBank em contêiner (digest fixo) → Cucumber → verificador → Pages |
| `docs/`, `README.md`, `CLAUDE.md`, `LICENSE`, `.claude/skills/*` | Plano de teste, casos, defeitos, regras e skills adaptadas para BDD |

## Passos
1. Configuração (Cucumber + tsx + TS + ESLint) e `inicializar-base` (validar: base zerada e configuração conferida).
2. Suporte: dinheiro, API, mundo, ganchos, parâmetros. Validar com um cenário de cadastro.
3. Features com os controles primeiro; depois os `@defeito` de cada uma.
4. Verificador de resultado; rodar a suíte 3 vezes (`--parallel 4`) e conferir que cada defeito falha no `Então`.
5. Rastreabilidade, workflow, docs, README, revisão.

## Casos de teste
Tag `@CT-XXX-NN` em cada `Cenário` ou bloco de `Exemplos`. Técnicas: PE partição de equivalência, AVL valor-limite,
TD tabela de decisão, TE transição de estado, CU caso de uso.

| ID | Cenário | Técnica | Prioridade | Defeito |
|---|---|---|---|---|
| CT-ACS-01 | Cadastro completo entra logado com conta corrente de US$ 515,50 | CU | 🔴 | — |
| CT-ACS-02 | Cada campo obrigatório vazio mostra a própria mensagem (10 campos) | TD | 🟡 | — |
| CT-ACS-03 | Senha e confirmação diferentes são recusadas | PE | 🟡 | — |
| CT-ACS-04 | Usuário já existente é recusado | PE | 🟡 | — |
| CT-ACS-05 | Login válido abre a visão geral; sair volta ao login | TE | 🔴 | — |
| CT-ACS-06 | Login inválido e login vazio mostram a mensagem certa | PE | 🟡 | — |
| CT-TRF-01 | Transferência válida (0,01 · 50,00 · saldo inteiro) move o valor | AVL | 🔴 | — |
| CT-TRF-02 | Valor com fração de centavo não inutiliza a conta | AVL | 🔴 | BUG-01 |
| CT-TRF-03 | Valor negativo é recusado | PE | 🔴 | BUG-02 |
| CT-TRF-04 | Valor acima do saldo (saldo + 0,01) é recusado | AVL | 🔴 | BUG-03 |
| CT-TRF-05 | Valor vazio ou não numérico mostra a mensagem de validação | PE | 🟡 | BUG-04 |
| CT-TRF-06 | Origem e destino iguais é recusado | PE | 🟢 | BUG-05 |
| CT-TRF-07 | Valor zero é recusado | AVL | 🟢 | BUG-06 |
| CT-PAG-01 | Pagamento válido debita e aparece no extrato | CU | 🔴 | — |
| CT-PAG-02 | Conta do beneficiário e confirmação diferentes são recusadas | PE | 🟡 | — |
| CT-PAG-03 | Cada campo obrigatório vazio mostra a própria mensagem | TD | 🟢 | — |
| CT-PAG-04 | Pagamento negativo é recusado | PE | 🔴 | BUG-07 |
| CT-PAG-05 | Pagamento acima do saldo é recusado | AVL | 🔴 | BUG-08 |
| CT-EMP-01 | Aprovação e recusa pela tabela de decisão (valor × entrada × saldo) | TD | 🔴 | — |
| CT-EMP-02 | Empréstimo aprovado cria a conta e debita a entrada | CU | 🔴 | — |
| CT-EMP-03 | Limite de 20%: acima de 2.577,50 com saldo de 515,50 é recusado | AVL | 🟡 | BUG-10 |
| CT-EMP-04 | Entrada negativa é recusada e não credita a conta | PE | 🔴 | BUG-09 |
| CT-EMP-05 | Pedido com campos vazios pede o preenchimento, sem erro interno | PE | 🟢 | BUG-11 |
| CT-ABR-01 | Abrir corrente ou poupança transfere US$ 100,00 da origem | PE | 🔴 | — |
| CT-ABR-02 | Origem com exatamente US$ 100,00 pode abrir conta | AVL | 🟡 | — |
| CT-ABR-03 | Origem com US$ 99,99 não abre conta | AVL | 🔴 | BUG-12 |
| CT-ABR-04 | 20 aberturas ao mesmo tempo: todas concluídas, números diferentes (acrescentado na implementação) | CC | 🟡 | BUG-15 |
| CT-EXT-01 | Conta aberta pela tela: saldo = soma do extrato | — | 🟡 | — |
| CT-EXT-02 | Cliente novo: o depósito inicial está no extrato | — | 🟡 | BUG-13 |
| CT-EXT-03 | Conta de empréstimo: o crédito do empréstimo está no extrato | — | 🟡 | BUG-14 |

## Riscos de automação
| Risco | Afeta? | Tratamento |
|---|---|---|
| Cenário dependente de outro / massa compartilhada | **Afeta** | Cada cenário cadastra o próprio cliente (usuário único) e ajusta os saldos pela API |
| Paralelismo | Afeta | 4 workers; nada é global além da configuração do admin, que nenhum cenário altera |
| Configuração do ParaBank diferente da esperada | **Afeta** | `inicializar-base` reseta e confere os 5 parâmetros antes de rodar; aborta se divergir |
| Local × CI | Afeta | Mesma imagem (digest), `en-US` e UTC nos dois lados |
| Oráculo | **Afeta** | Saldo e extrato pela API REST, valor como texto → centavos; o esperado vem do Gherkin (regra) e não da tela |
| `@defeito` falhando pelo motivo errado | **Afeta** | O verificador exige a falha num passo `Então`; preparação (Dado/Quando) tem de passar |
| Defeito mascarado | Afeta (BUG-01 quebra a leitura da conta) | O primeiro `Então` já falha no defeito; documentado |
| Página que carrega as contas por AJAX | Afeta (transferência, empréstimo, abertura) | Esperar a opção da conta existir antes de escolher; asserções web-first |
| Navegação sem elemento próprio | Afeta | Page Object espera o título exclusivo da página de destino |
| Seletores sem `data-test` | Afeta | `getByRole`/`getByText` ou atributos `id`/`name` do formulário. Nunca classe CSS ou XPath |
| Dinheiro | Afeta | Centavos inteiros; `{dinheiro}` guarda o texto exato para o formulário (necessário para 0,001) |

## Desvios durante a implementação
1. **Paralelismo 4 → 1.** Na primeira execução paralela, 2 cadastros e 1 abertura de conta falharam. O log mostrou
   `DuplicateKeyException` no `INSERT INTO Account`; o código do ParaBank (`JdbcSequenceDao.getNextId`) faz `SELECT` e
   depois `UPDATE` sem trava. É defeito do sistema (BUG-15), não do teste. Medido com
   `scripts/reproduzir-bug-15.mjs`: 40 de 40 rodadas de 20 pedidos falharam (13 a 17 falhas cada). Com essa taxa, virou
   cenário próprio (CT-ABR-04) em vez de "intermitente sem teste"; a suíte roda em série até a correção.
2. **Espera da tela:** `Pagina.enviar()` espera `jQuery.active === 0` (o jQuery só decrementa depois dos callbacks),
   em vez de esperar a resposta de uma URL. Cobre também a validação local, que não chama o servidor.
3. **Verificador:** além do "falha no Então", reprova cenário planejado que não rodou e execução sem `testRunFinished`.

## Como validar
```bash
npm run parabank:subir            # outro terminal (Windows: node scripts/parabank-local.mjs subir)
npm test                          # base → Cucumber → verificador
npm test -- --tags @CT-TRF-01     # um caso
npm run lint && npm run typecheck && npm run docs:verificar
```
