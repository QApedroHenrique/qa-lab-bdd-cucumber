# Relatório de defeitos — ParaBank

Sistema: ParaBank (Parasoft), imagem `parasoft/parabank` linux/amd64 `sha256:672b4a11…` (2026-11-19), configuração
padrão (saldo inicial 515,50 · saldo mínimo 100,00 · empréstimo por Web Service, processador "Available Funds",
limite 20%). Encontrados entre 2026-12-05 e 2026-12-07, pela tela e conferidos pela API REST.

Cada defeito tem um cenário que descreve o comportamento **correto**, marcado com `@defeito @BUG-NN`. O verificador
(`scripts/verificar-resultado.mjs`) exige que ele falhe num passo `Então`. No dia em que o ParaBank corrigir, o
cenário passa, o CI avisa e ele vira controle.

| BUG | Defeito | Severidade | Funcionalidade | Caso |
|---|---|---|---|---|
| BUG-01 | Transferência de fração de centavo é aceita e **inutiliza a conta** | 🔴 Crítica | Transferência | CT-TRF-02 |
| BUG-02 | Transferência de valor negativo é aceita e inverte o sentido | 🔴 Alta | Transferência | CT-TRF-03 |
| BUG-03 | Transferência acima do saldo é aceita e deixa a conta negativa | 🔴 Alta | Transferência | CT-TRF-04 |
| BUG-04 | Valor em branco ou não numérico mostra erro interno em vez da orientação | 🟡 Baixa | Transferência | CT-TRF-05 |
| BUG-05 | Transferência para a própria conta é aceita (e a tela já abre assim) | 🟢 Baixa | Transferência | CT-TRF-06 |
| BUG-06 | Transferência de zero é aceita e gera lançamentos | 🟢 Baixa | Transferência | CT-TRF-07 |
| BUG-07 | Pagamento de valor negativo é aceito e **credita** a conta | 🔴 Crítica | Pagamento de contas | CT-PAG-04 |
| BUG-08 | Pagamento acima do saldo é aceito e deixa a conta negativa | 🔴 Alta | Pagamento de contas | CT-PAG-05 |
| BUG-09 | Entrada negativa no empréstimo é aprovada e **credita** a conta | 🔴 Crítica | Empréstimo | CT-EMP-04 |
| BUG-10 | Limite de 20% aplicado com arredondamento: aprova até 19,95% | 🟡 Média | Empréstimo | CT-EMP-03 |
| BUG-11 | Pedido de empréstimo sem valor termina em erro interno (divisão por zero) | 🟢 Baixa | Empréstimo | CT-EMP-05 |
| BUG-12 | Conta nova é aberta sem o saldo mínimo, e a origem fica negativa | 🔴 Alta | Abertura de conta | CT-ABR-03 |
| BUG-13 | Depósito inicial do cliente novo não aparece no extrato | 🟡 Média | Extrato | CT-EXT-02 |
| BUG-14 | Crédito do empréstimo não aparece no extrato da conta de empréstimo | 🟡 Média | Extrato | CT-EXT-03 |
| BUG-15 | Condição de corrida na numeração: aberturas e cadastros simultâneos falham | 🔴 Alta | Abertura de conta e cadastro | CT-ABR-04 |

**Oráculo para "não se gasta o que não se tem" (BUG-03, 08, 12):** o ParaBank não oferece cheque especial. O próprio
sistema recusa gastar mais que o saldo em outro ponto: o empréstimo responde "You do not have sufficient funds for the
given down payment". A abertura de conta avisa "A minimum of $100.00 must be deposited". A visão geral mostra
"Available Amount" igual ao saldo, sem limite extra.

---

## BUG-01 — Fração de centavo inutiliza a conta
- **Passos:** cliente com duas contas → Transfer Funds → valor `0.001` → Transfer.
- **Esperado:** valor recusado (dinheiro tem 2 casas); a conta continua utilizável.
- **Obtido:** "Transfer Complete! $0.00 has been transferred". A partir daí, **toda leitura da conta falha** com
  `ArithmeticException: Rounding necessary`: a visão geral, a própria página de transferência e a API (`GET
  /accounts/{id}` → 500). O cliente perde o acesso à conta.
- **Impacto:** negação de serviço do próprio cliente com uma digitação. Não há caminho na tela para desfazer.
- **Correção sugerida:** recusar valor com `scale() > 2` na entrada (tela e serviço) e gravar com `setScale(2)`.

## BUG-02 — Transferência negativa
- **Passos:** Transfer Funds → `-30` da corrente para a poupança.
- **Esperado:** recusa. **Obtido:** "Transfer Complete! -$30.00"; a corrente **sobe** 30 e a poupança cai 30.
- **Correção sugerida:** `amount > 0` na validação do serviço `/transfer`.

## BUG-03 — Transferência acima do saldo
- **Passos:** corrente com 515,50 → transferir `515.51` (e 1.000,00).
- **Esperado:** recusa por saldo insuficiente. **Obtido:** concluída; a corrente fica com −0,01 (−584,50 com 1.000).
- **Correção sugerida:** comparar com o saldo disponível antes de debitar, na mesma transação do débito.

## BUG-04 — Erro interno no valor em branco ou não numérico
- **Passos:** Transfer Funds → valor vazio (ou `abc`) → Transfer.
- **Esperado:** as mensagens que a própria página já tem, "The amount cannot be empty." e "Please enter a valid amount.".
- **Obtido:** "An internal error has occurred and has been logged.". As mensagens existem no HTML e nunca aparecem.
- **Correção sugerida:** validar no `submit` antes do `$.ajax`, como já faz a página de pagamento de contas.

## BUG-05 — Transferência para a mesma conta
- **Passos:** escolher a mesma conta na origem e no destino (a página já abre assim) → `10`.
- **Esperado:** recusa. **Obtido:** concluída, com um débito e um crédito de 10 na mesma conta: extrato poluído com
  movimento que não existiu.

## BUG-06 — Transferência de zero
- **Esperado:** recusa. **Obtido:** "Transfer Complete! $0.00" e dois lançamentos de 0,00.

## BUG-07 — Pagamento negativo credita a conta
- **Passos:** Bill Pay → beneficiário completo, valor `-50` → Send Payment.
- **Esperado:** recusa. **Obtido:** "Bill Payment ... in the amount of $-50.00 ... was successful"; o saldo vai de
  515,50 para **565,50** e o extrato registra um débito de −50,00. **Dinheiro criado do nada.**
- **Correção sugerida:** `amount > 0` no serviço `/billpay`.

## BUG-08 — Pagamento acima do saldo
- **Passos:** corrente com 515,50 → pagar `515.51` (e 1.000,00). **Obtido:** concluído; saldo negativo.

## BUG-09 — Entrada negativa no empréstimo credita a conta
- **Passos:** Request Loan → valor 1.000, entrada `-50`.
- **Esperado:** recusa. **Obtido:** "Approved"; a corrente vai de 515,50 para **565,50** (a "entrada" negativa
  vira crédito). **Dinheiro criado do nada.**
- **Correção sugerida:** `downPayment >= 0` no `AbstractLoanProcessor`, antes de qualquer regra.

## BUG-10 — Limite de 20% com arredondamento
- **Regra (código do ParaBank):** aprova se `saldo ÷ valor`, **arredondado para 3 casas** (`HALF_UP`), for ≥ 20%.
- **Passos:** corrente com 515,50 → pedir 2.577,51 (e 2.583,95) com entrada 0.
- **Esperado:** recusa: 515,50 ÷ 0,20 = 2.577,50 é o máximo. **Obtido:** aprovado até **2.583,95** (515,50 ÷ 2.583,95 =
  0,19950 → arredonda para 0,200). 2.583,96 é recusado.
- **Impacto:** crédito concedido acima da política, até 0,25% além do limite.
- **Correção sugerida:** comparar sem arredondar: `saldo.compareTo(valor.multiply(limite)) >= 0`.

## BUG-11 — Empréstimo sem valor: erro interno
- **Passos:** Request Loan → valor e entrada em branco → Apply Now.
- **Obtido:** "An internal error has occurred". O log mostra `SOAPFaultException: / by zero`: valor 0 chega à divisão
  do processador. **Esperado:** pedir o preenchimento.

## BUG-12 — Abertura de conta sem o saldo mínimo
- **Passos:** corrente com 99,99 (testado também com 65,50) → Open New Account → Savings.
- **Esperado:** recusa ("A minimum of $100.00 must be deposited"). **Obtido:** "Account Opened!"; a nova conta nasce
  com 100,00 e a corrente fica com **−0,01** (−34,50 no caso de 65,50).

## BUG-13 — Depósito inicial fora do extrato
- **Passos:** cadastrar → Accounts Overview → abrir a conta corrente.
- **Esperado:** saldo = soma do extrato. **Obtido:** saldo 515,50 e "No transactions found".
- **Impacto:** o cliente não consegue explicar o próprio saldo; conciliação impossível.

## BUG-14 — Crédito do empréstimo fora do extrato
- **Passos:** empréstimo de 1.000 aprovado → abrir a conta de empréstimo.
- **Obtido:** saldo 1.000,00 e extrato vazio. (A entrada aparece no extrato da origem: "Down Payment for Loan #".)

## BUG-15 — Condição de corrida na numeração das contas
- **Passos:** `node scripts/reproduzir-bug-15.mjs 20 40` (20 aberturas simultâneas, 40 rodadas).
- **Esperado:** todas abertas, cada uma com número próprio.
- **Obtido:** em 40 de 40 rodadas, de 13 a 17 dos 20 pedidos falharam com `DuplicateKeyException ... INSERT INTO
  Account`. Com só 2 pedidos simultâneos, 9 de 10 rodadas tiveram uma falha. O cadastro de cliente também cria conta
  e falha igual.
- **Causa (código):** `JdbcSequenceDao.getNextId` faz `SELECT next_id` e depois `UPDATE next_id = next_id + 111`,
  sem trava nem transação: dois pedidos leem o mesmo número.
- **Impacto:** em horário de pico, cadastros e aberturas falham com erro interno.
- **Correção sugerida:** sequência do banco (`CREATE SEQUENCE` / identity) ou `UPDATE ... RETURNING` atômico.
- **Efeito na suíte:** a suíte roda em série (`parallel: 1` em `cucumber.mjs`). Com 4 workers, cenários diferentes
  colidiam e falhavam por causa de outro cenário.

---

## Observações (sem oráculo de regra, ou fora do escopo)
| # | Observação |
|---|---|
| O-1 | A API REST (`/services/bank`) não tem autenticação: abre conta para um cliente com o dinheiro de outro, consulta qualquer conta. Fora do escopo (o projeto testa a regra de negócio pela tela); vale um teste de segurança próprio |
| O-2 | Empréstimo com entrada maior que o valor (100 com entrada de 200) é aprovado. Nenhum texto do sistema define a regra |
| O-3 | A resposta de `POST /createAccount` diz `balance: 0`, mas a conta nasce com 100,00 (a leitura seguinte mostra 100,00) |
| O-4 | Um ParaBank novo responde 500 em todas as páginas até alguém chamar `initializeDB` (não cria o schema na partida) |
| O-5 | O ParaBank público (parabank.parasoft.com) tem a página de admin aberta: em 2026-12-05 a configuração estava alterada por terceiros (saldo mínimo 90, endpoint "Halo 12050657"). Por isso este projeto roda o seu próprio |
