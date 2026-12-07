# language: pt
@transferencia
Funcionalidade: Transferência entre contas
  Para mover dinheiro entre as minhas contas
  Como cliente do ParaBank
  Quero transferir um valor da conta de origem para a conta de destino

  Contexto:
    Dado que sou cliente com US$ 515,50 na conta corrente
    E que tenho uma conta poupança com US$ 100,00

  Regra: a transferência tira o valor da origem e põe o mesmo valor no destino

    Esquema do Cenário: Transferência de um valor que a origem tem
      Quando transfiro <valor> da conta corrente para a conta poupança
      Então vejo a confirmação da transferência
      E a conta corrente fica com <corrente>
      E a conta poupança fica com <poupança>

      @CT-TRF-01 @smoke
      Exemplos: menor valor, valor comum e o saldo inteiro
        | valor      | corrente   | poupança   |
        | US$ 0,01   | US$ 515,49 | US$ 100,01 |
        | US$ 50,00  | US$ 465,50 | US$ 150,00 |
        | US$ 515,50 | US$ 0,00   | US$ 615,50 |

  Regra: só se transfere um valor positivo, em centavos, que a origem tem, para outra conta

    Esquema do Cenário: Valor que não pode ser transferido
      Quando tento transferir <valor> da conta corrente para a conta poupança
      Então a transferência é recusada
      E os saldos das contas não mudam

      @defeito @BUG-02 @CT-TRF-03
      Exemplos: valor negativo, que inverteria o sentido da transferência
        | valor      |
        | US$ -30,00 |

      @defeito @BUG-03 @CT-TRF-04
      Exemplos: um centavo acima do saldo
        | valor      |
        | US$ 515,51 |

      @defeito @BUG-06 @CT-TRF-07
      Exemplos: zero
        | valor    |
        | US$ 0,00 |

    @defeito @BUG-01 @CT-TRF-02
    Cenário: Valor com fração de centavo não inutiliza a conta
      Quando tento transferir US$ 0,001 da conta corrente para a conta poupança
      Então a visão geral das minhas contas continua abrindo
      E os saldos das contas não mudam

    @defeito @BUG-05 @CT-TRF-06
    Cenário: Origem e destino na mesma conta
      Quando tento transferir US$ 10,00 da conta corrente para a conta corrente
      Então a transferência é recusada

  Regra: o valor digitado errado mostra a orientação ao cliente, nunca um erro interno

    @defeito @BUG-04
    Esquema do Cenário: Valor em branco ou que não é número
      Quando tento transferir o valor digitado "<digitado>" da conta corrente para a conta poupança
      Então vejo a mensagem "<mensagem>"
      E os saldos das contas não mudam

      @CT-TRF-05
      Exemplos:
        | digitado | mensagem                     |
        |          | The amount cannot be empty.  |
        | abc      | Please enter a valid amount. |
