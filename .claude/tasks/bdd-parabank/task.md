# BDD com Cucumber no ParaBank

## Objetivo
Mostrar BDD de verdade: regras de negócio de um banco escritas em **Gherkin em português**, legíveis por quem não
programa, e executadas contra o sistema real com Cucumber + Playwright. Risco coberto: dinheiro errado (saldo, débito,
crédito), conta inutilizada e regra de crédito aplicada fora do limite.

## Sistema sob teste
- **ParaBank** (Parasoft), banco de demonstração de código aberto (Apache 2.0). Não é nosso: testamos e relatamos.
- Imagem oficial `parasoft/parabank`, manifesto linux/amd64 `sha256:672b4a11…` (2026-11-19), Tomcat 11 + HSQLDB.
- **Não usamos o ParaBank público**: a configuração dele é compartilhada e qualquer visitante muda (em 2026-12-05 o saldo
  mínimo estava em 90 e o endpoint dizia "Halo 12050657"). Teste de regra de dinheiro contra isso seria instável.
- Local: as duas camadas da mesma imagem, extraídas sem Docker, rodando no JRE 21, tudo preso ao 127.0.0.1,
  `en-US` e UTC (como o contêiner). CI: a mesma imagem como contêiner de serviço.
- Base nova precisa de `GET /initializeDB.htm` (cria schema e massa padrão). Configuração padrão conferida:
  saldo inicial 515,50; saldo mínimo 100,00; empréstimo por Web Service com o processador "Available Funds" e limite 20%.

## Comportamento observado (sondagem em 2026-12-07, pela tela e pela API REST)
| Área | Observado | Oráculo |
|---|---|---|
| Cadastro | Recusa campo obrigatório vazio, senhas diferentes e usuário repetido; cliente novo entra logado com uma conta corrente de 515,50 | Mensagens da própria tela |
| Login | Usuário inválido: "could not be verified"; vazio: "Please enter a username and password" | — |
| Transferência | Válida move o valor das duas contas. **Aceita negativo** (−30 "Transfer Complete! -$30.00", inverte o sentido), **zero**, **acima do saldo** (conta fica em −584,50) e **mesma conta** em origem e destino (a tela já vem com as duas iguais) | Regra física: não se transfere o que não se tem; o sentido é origem → destino |
| Transferência 0,001 | "Transfer Complete! $0.00" e a conta **fica ilegível**: toda leitura dá `ArithmeticException: Rounding necessary`, a própria página de transferência deixa de abrir | Dinheiro tem 2 casas; a conta continua utilizável depois de qualquer operação |
| Transferência inválida | Valor vazio ou "abc": "An internal error has occurred". A página **tem** as mensagens "The amount cannot be empty." e "Please enter a valid amount.", que nunca aparecem | As mensagens previstas na própria tela |
| Pagamento de contas | Válido debita. Conta e confirmação diferentes: recusa. **Aceita negativo** (saldo sobe 50) e **acima do saldo** (−484,50) | Regra física; mensagens da tela |
| Empréstimo | Aprova e cria conta; recusa entrada maior que o saldo ("insufficient funds for the given down payment"). **Entrada negativa aprovada** e o saldo **sobe** 50. Campos vazios: erro interno | Código do processador + regra física |
| Empréstimo (limite) | Regra no código: `saldo ÷ valor`, arredondado para **3 casas**, ≥ 20%. Com saldo 515,50: 2.583,95 aprovado, 2.583,96 recusado. O limite de 20% é 2.577,50 | Parâmetro `loanProcessorThreshold` = 20 (%) |
| Abertura de conta | Debita 100 da origem e cria a conta com 100. **Aceita origem com 65,50** (fica −34,50), apesar de a tela dizer "A minimum of $100.00 must be deposited" | O texto da própria tela + saldo mínimo configurado |
| Extrato | Cliente novo: saldo 515,50 e "No transactions found". Conta de empréstimo: saldo 1.000 e extrato vazio | Saldo = soma do extrato (conciliação bancária) |
| Observações | A API REST não tem autenticação: abre conta para um cliente com o dinheiro de outro. Empréstimo com entrada maior que o valor (100 com entrada de 200) é aprovado | Fora do foco (API) / sem regra que diga o contrário |

## Critérios de aceite
- [ ] Features em Gherkin pt (`# language: pt`) por funcionalidade, com `Contexto`, `Esquema do Cenário` + `Exemplos`
      (valor-limite e tabela de decisão) e tabelas de dados.
- [ ] Passos escritos na linguagem do negócio (o que o cliente faz e vê), sem seletor nem detalhe técnico no Gherkin.
- [ ] Cada cenário cria o próprio cliente; nenhum cenário depende de outro. Execução paralela.
- [ ] **Oráculo independente da tela:** saldos e extrato conferidos pela API REST, em centavos inteiros.
- [ ] Defeito = cenário do comportamento CORRETO com `@defeito @BUG-NN`; a verificação final exige que ele falhe **num
      passo `Então`** (falhar na preparação não conta) e que todo cenário sem `@defeito` passe. Defeito corrigido avisa.
- [ ] Controle ao lado de cada defeito (o caminho válido da mesma funcionalidade passa).
- [ ] Relatório HTML do Cucumber (documentação viva) publicado no GitHub Pages; resumo no job.
- [ ] CI com o ParaBank em contêiner (digest fixo), lint, typecheck e rastreabilidade (features × casos × relatório).

## Defeitos suspeitos (viram `@defeito` + BUG-NN)
1. Transferência de fração de centavo inutiliza a conta. 2. Transferência negativa. 3. Transferência acima do saldo.
4. Transferência vazia/inválida dá erro interno. 5. Transferência para a mesma conta. 6. Transferência de zero.
7. Pagamento negativo. 8. Pagamento acima do saldo. 9. Entrada negativa no empréstimo. 10. Limite do empréstimo com
arredondamento. 11. Empréstimo com campos vazios dá erro interno. 12. Abertura de conta sem o saldo mínimo.
13. Depósito inicial fora do extrato. 14. Crédito do empréstimo fora do extrato.
15. (achado na implementação) Condição de corrida na numeração das contas: pedidos simultâneos falham.

## Fora de escopo
- Segurança e autorização da API REST (vira observação no relatório).
- SOAP, JMS, bookstore, posições de ações.
- Corrigir o ParaBank.

## Suposições
- Sem limite de cheque especial: o ParaBank não oferece esse produto, então saldo negativo por transferência,
  pagamento ou abertura de conta é defeito.
- "Available funds" do empréstimo = saldo da conta de origem (é o que o código usa).
