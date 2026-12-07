# language: pt
@emprestimo
Funcionalidade: Pedido de empréstimo
  Para conseguir crédito pela internet
  Como cliente do ParaBank
  Quero pedir um empréstimo e saber na hora se foi aprovado

  # Regra configurada no ParaBank (página de admin): processador "Available Funds" com limite de 20%.
  # O saldo da conta de origem tem de ser pelo menos 20% do valor pedido, e a entrada tem de caber nesse saldo.
  # Com saldo de US$ 515,50, o maior empréstimo possível é US$ 2.577,50 (515,50 ÷ 0,20).

  Contexto:
    Dado que sou cliente com US$ 515,50 na conta corrente

  Regra: aprova quando o saldo cobre 20% do valor e a entrada cabe no saldo

    Esquema do Cenário: Decisão do pedido
      Quando peço um empréstimo de <valor> com entrada de <entrada> usando a conta corrente
      Então o pedido fica "<decisão>"
      E vejo a mensagem "<mensagem>"

      @CT-EMP-01
      Exemplos: tabela de decisão
        | valor        | entrada    | decisão  | mensagem                                                           |
        | US$ 1.000,00 | US$ 100,00 | aprovado | Congratulations, your loan has been approved.                      |
        | US$ 2.577,50 | US$ 0,00   | aprovado | Congratulations, your loan has been approved.                      |
        | US$ 1.000,00 | US$ 515,50 | aprovado | Congratulations, your loan has been approved.                      |
        | US$ 5.000,00 | US$ 100,00 | recusado | We cannot grant a loan in that amount with your available funds.   |
        | US$ 1.000,00 | US$ 515,51 | recusado | You do not have sufficient funds for the given down payment.       |

      @defeito @BUG-10 @CT-EMP-03
      Exemplos: acima de 20%, aprovado por arredondamento
        | valor        | entrada  | decisão  | mensagem                                                         |
        | US$ 2.577,51 | US$ 0,00 | recusado | We cannot grant a loan in that amount with your available funds. |
        | US$ 2.583,95 | US$ 0,00 | recusado | We cannot grant a loan in that amount with your available funds. |

    @CT-EMP-02 @smoke
    Cenário: Empréstimo aprovado vira uma conta nova
      Quando peço um empréstimo de US$ 1.000,00 com entrada de US$ 100,00 usando a conta corrente
      Então o pedido fica "aprovado"
      E uma conta de empréstimo é criada com US$ 1.000,00
      E a conta corrente fica com US$ 415,50

  Regra: a entrada é um valor positivo e o pedido incompleto orienta o cliente

    @defeito @BUG-09 @CT-EMP-04
    Cenário: Entrada negativa
      Quando tento pedir um empréstimo de US$ 1.000,00 com entrada de US$ -50,00 usando a conta corrente
      Então o pedido fica "recusado"
      E os saldos das contas não mudam

    @defeito @BUG-11 @CT-EMP-05
    Cenário: Pedido sem valor e sem entrada
      Quando tento pedir um empréstimo sem preencher o valor e a entrada
      Então o pedido não termina em erro interno
