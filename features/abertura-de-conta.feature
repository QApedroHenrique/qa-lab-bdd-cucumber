# language: pt
@abertura
Funcionalidade: Abertura de nova conta
  Para separar o meu dinheiro por objetivo
  Como cliente do ParaBank
  Quero abrir uma conta nova com dinheiro de uma conta que já tenho

  # A própria tela avisa: "A minimum of $100.00 must be deposited into this account at time of opening."

  Contexto:
    Dado que sou cliente com US$ 515,50 na conta corrente

  Regra: a conta nova nasce com o depósito mínimo de US$ 100,00, tirado da conta de origem

    Esquema do Cenário: Abrir uma conta
      Quando abro uma conta do tipo "<tipo>" usando a conta corrente
      Então vejo a confirmação de conta aberta
      E a nova conta é do tipo "<tipo>" com US$ 100,00
      E a conta corrente fica com US$ 415,50

      @CT-ABR-01 @smoke
      Exemplos:
        | tipo     |
        | corrente |
        | poupança |

    @CT-ABR-02
    Cenário: Origem com exatamente o mínimo
      Dado que a conta corrente tem US$ 100,00
      Quando abro uma conta do tipo "poupança" usando a conta corrente
      Então vejo a confirmação de conta aberta
      E a conta corrente fica com US$ 0,00

    @defeito @BUG-12 @CT-ABR-03
    Cenário: Origem sem o mínimo
      Dado que a conta corrente tem US$ 99,99
      Quando tento abrir uma conta do tipo "poupança" usando a conta corrente
      Então a abertura da conta é recusada
      E os saldos das contas não mudam

  Regra: cada conta recebe um número só dela, mesmo com pedidos no mesmo instante

    # Pedidos simultâneos pela API: numa agência digital, muitos clientes abrem conta ao mesmo tempo.
    # Medido em 2026-12-07: 40 de 40 rodadas de 20 pedidos tiveram de 13 a 17 falhas.
    @defeito @BUG-15 @CT-ABR-04
    Cenário: Vinte aberturas ao mesmo tempo
      Dado que a conta corrente tem US$ 5.000,00
      Quando 20 aberturas de conta são pedidas ao mesmo tempo usando a conta corrente
      Então todas as aberturas são concluídas
      E cada conta aberta tem um número diferente
