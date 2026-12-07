# language: pt
@acesso
Funcionalidade: Cadastro e acesso ao banco
  Para usar o banco pela internet
  Como uma pessoa que quer ser cliente do ParaBank
  Quero me cadastrar e entrar com o meu usuário e a minha senha

  Regra: o cadastro completo abre a conta corrente e já entra no banco

    @CT-ACS-01 @smoke
    Cenário: Cadastro com todos os dados
      Dado que estou na página de cadastro
      Quando me cadastro com todos os dados preenchidos
      Então vejo a mensagem "Your account was created successfully. You are now logged in."
      E tenho uma única conta, corrente, com US$ 515,50

    Esquema do Cenário: Campo obrigatório em branco
      Dado que estou na página de cadastro
      Quando me cadastro deixando em branco o campo "<campo>"
      Então vejo a mensagem "<mensagem>"
      E o cadastro não é concluído

      @CT-ACS-02
      Exemplos:
        | campo                | mensagem                            |
        | nome                 | First name is required.             |
        | sobrenome            | Last name is required.              |
        | endereço             | Address is required.                |
        | cidade               | City is required.                   |
        | estado               | State is required.                  |
        | CEP                  | Zip Code is required.               |
        | SSN                  | Social Security Number is required. |
        | usuário              | Username is required.               |
        | senha                | Password is required.               |
        | confirmação da senha | Password confirmation is required.  |

    @CT-ACS-03
    Cenário: Senha e confirmação diferentes
      Dado que estou na página de cadastro
      Quando me cadastro com a confirmação de senha "OutraSenha#1"
      Então vejo a mensagem "Passwords did not match."
      E o cadastro não é concluído

    @CT-ACS-04
    Cenário: Usuário que já pertence a outro cliente
      Dado que já existe um cliente cadastrado
      E que estou na página de cadastro
      Quando me cadastro com o mesmo usuário desse cliente
      Então vejo a mensagem "This username already exists."
      E o cadastro não é concluído

  Regra: só entra quem informa usuário e senha válidos

    @CT-ACS-05 @smoke
    Cenário: Entrar e sair
      Dado que tenho cadastro no ParaBank
      Quando entro com o meu usuário e a minha senha
      Então vejo a visão geral das minhas contas
      Quando saio do banco
      Então volto para a tela de login

    Esquema do Cenário: Login recusado
      Dado que estou na página inicial
      Quando entro com o usuário "<usuário>" e a senha "<senha>"
      Então vejo a mensagem "<mensagem>"

      @CT-ACS-06
      Exemplos:
        | usuário       | senha      | mensagem                                          |
        | nao_existe_qa | qualquer#1 | The username and password could not be verified. |
        |               |            | Please enter a username and password.             |
