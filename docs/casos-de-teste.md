# Casos de teste

Cada caso é uma tag `@CT-XXX-NN` num `Cenário` ou num bloco de `Exemplos` das features (a feature é a especificação;
esta tabela é o índice). `npm run docs:verificar` confere que as duas listas são iguais.

**Técnicas:** PE partição de equivalência · AVL análise de valor-limite · TD tabela de decisão · TE transição de
estado · CU caso de uso · CC concorrência. **Prioridade:** 🔴 alta · 🟡 média · 🟢 baixa.

| ID | Cenário | Técnica | Prioridade | Defeito |
|---|---|---|---|---|
| CT-ACS-01 | Cadastro completo entra logado com uma conta corrente de US$ 515,50 | CU | 🔴 | — |
| CT-ACS-02 | Cada um dos 10 campos obrigatórios em branco mostra a própria mensagem | TD | 🟡 | — |
| CT-ACS-03 | Senha e confirmação diferentes são recusadas | PE | 🟡 | — |
| CT-ACS-04 | Usuário de outro cliente é recusado | PE | 🟡 | — |
| CT-ACS-05 | Entrar mostra a visão geral; sair volta ao login | TE | 🔴 | — |
| CT-ACS-06 | Login com usuário inexistente e login em branco | PE | 🟡 | — |
| CT-TRF-01 | Transferência de 0,01, de 50,00 e do saldo inteiro move o valor | AVL | 🔴 | — |
| CT-TRF-02 | Valor com fração de centavo (0,001) não inutiliza a conta | AVL | 🔴 | BUG-01 |
| CT-TRF-03 | Valor negativo é recusado | PE | 🔴 | BUG-02 |
| CT-TRF-04 | Um centavo acima do saldo é recusado | AVL | 🔴 | BUG-03 |
| CT-TRF-05 | Valor em branco ou não numérico mostra a orientação, não erro interno | PE | 🟡 | BUG-04 |
| CT-TRF-06 | Origem e destino na mesma conta é recusado | PE | 🟢 | BUG-05 |
| CT-TRF-07 | Valor zero é recusado | AVL | 🟢 | BUG-06 |
| CT-PAG-01 | Pagamento válido debita a conta e aparece no extrato | CU | 🔴 | — |
| CT-PAG-02 | Conta do beneficiário e confirmação diferentes são recusadas | PE | 🟡 | — |
| CT-PAG-03 | Cada um dos 9 campos obrigatórios em branco mostra a própria mensagem | TD | 🟢 | — |
| CT-PAG-04 | Pagamento negativo é recusado | PE | 🔴 | BUG-07 |
| CT-PAG-05 | Um centavo acima do saldo é recusado | AVL | 🔴 | BUG-08 |
| CT-EMP-01 | Decisão pela tabela valor × entrada × saldo (limite de 20% exato incluído) | TD | 🔴 | — |
| CT-EMP-02 | Empréstimo aprovado cria a conta de empréstimo e debita a entrada | CU | 🔴 | — |
| CT-EMP-03 | Acima de 20% do saldo (2.577,51 e 2.583,95) é recusado | AVL | 🟡 | BUG-10 |
| CT-EMP-04 | Entrada negativa é recusada | PE | 🔴 | BUG-09 |
| CT-EMP-05 | Pedido sem valor e sem entrada não termina em erro interno | PE | 🟢 | BUG-11 |
| CT-ABR-01 | Abrir conta corrente ou poupança transfere US$ 100,00 da origem | PE | 🔴 | — |
| CT-ABR-02 | Origem com exatamente US$ 100,00 abre a conta | AVL | 🟡 | — |
| CT-ABR-03 | Origem com US$ 99,99 não abre a conta | AVL | 🔴 | BUG-12 |
| CT-ABR-04 | 20 aberturas ao mesmo tempo: todas concluídas, cada uma com número próprio | CC | 🟡 | BUG-15 |
| CT-EXT-01 | Conta aberta pela tela: o saldo é a soma do extrato | — | 🟡 | — |
| CT-EXT-02 | Cliente recém-cadastrado: o depósito inicial está no extrato | — | 🟡 | BUG-13 |
| CT-EXT-03 | Conta de empréstimo: o crédito do empréstimo está no extrato | — | 🟡 | BUG-14 |

**Execuções:** 30 casos viram 57 cenários executados (os `Esquema do Cenário` rodam uma vez por linha de exemplo).
