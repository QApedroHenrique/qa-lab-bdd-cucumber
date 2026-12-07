# language: pt
@extrato
Funcionalidade: Extrato da conta
  Para saber de onde veio e para onde foi o meu dinheiro
  Como cliente do ParaBank
  Quero que o saldo de cada conta seja explicado pelos lançamentos do extrato

  Regra: o saldo de uma conta é a soma dos créditos menos a soma dos débitos do extrato

    @CT-EXT-01
    Cenário: Conta aberta pela tela
      Dado que sou cliente com US$ 515,50 na conta corrente
      Quando abro uma conta do tipo "poupança" usando a conta corrente
      E abro o extrato da nova conta
      Então o saldo da nova conta é igual à soma do seu extrato

    @defeito @BUG-13 @CT-EXT-02
    Cenário: Depósito inicial de quem acabou de se cadastrar
      Dado que acabei de me cadastrar no ParaBank
      Quando abro o extrato da conta corrente
      Então o saldo da conta corrente é igual à soma do seu extrato

    @defeito @BUG-14 @CT-EXT-03
    Cenário: Crédito do empréstimo
      Dado que sou cliente com US$ 515,50 na conta corrente
      E que recebi um empréstimo de US$ 1.000,00 com entrada de US$ 100,00
      Quando abro o extrato da conta de empréstimo
      Então o saldo da conta de empréstimo é igual à soma do seu extrato
