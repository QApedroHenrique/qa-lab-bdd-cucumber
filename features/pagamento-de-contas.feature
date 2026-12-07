# language: pt
@pagamento
Funcionalidade: Pagamento de contas
  Para pagar as minhas contas sem sair de casa
  Como cliente do ParaBank
  Quero mandar o pagamento a um beneficiário, tirando o valor de uma das minhas contas

  Contexto:
    Dado que sou cliente com US$ 515,50 na conta corrente

  Regra: o pagamento sai da conta escolhida e aparece no extrato

    @CT-PAG-01 @smoke
    Cenário: Pagamento da conta de luz
      Quando pago US$ 50,00 para "Companhia de Luz" com a conta corrente
      Então vejo a confirmação do pagamento
      E a conta corrente fica com US$ 465,50
      E o extrato da conta corrente tem um débito de US$ 50,00

  Regra: os dados do beneficiário são conferidos antes de pagar

    @CT-PAG-02
    Cenário: Confirmação da conta do beneficiário diferente
      Quando tento pagar US$ 50,00 para "Companhia de Luz" confirmando a conta do beneficiário com outro número
      Então vejo a mensagem "The account numbers do not match."
      E os saldos das contas não mudam

    Esquema do Cenário: Campo obrigatório em branco
      Quando tento pagar uma conta deixando em branco o campo "<campo>"
      Então vejo a mensagem "<mensagem>"
      E os saldos das contas não mudam

      @CT-PAG-03
      Exemplos:
        | campo                  | mensagem                     |
        | beneficiário           | Payee name is required.      |
        | endereço               | Address is required.         |
        | cidade                 | City is required.            |
        | estado                 | State is required.           |
        | CEP                    | Zip Code is required.        |
        | telefone               | Phone number is required.    |
        | conta do beneficiário  | Account number is required.  |
        | confirmação da conta   | Account number is required.  |
        | valor                  | The amount cannot be empty.  |

  Regra: só se paga um valor positivo que a conta tem

    Esquema do Cenário: Valor que não pode ser pago
      Quando tento pagar <valor> para "Companhia de Luz" com a conta corrente
      Então o pagamento é recusado
      E os saldos das contas não mudam

      @defeito @BUG-07 @CT-PAG-04
      Exemplos: valor negativo, que creditaria a conta
        | valor      |
        | US$ -50,00 |

      @defeito @BUG-08 @CT-PAG-05
      Exemplos: um centavo acima do saldo
        | valor      |
        | US$ 515,51 |
