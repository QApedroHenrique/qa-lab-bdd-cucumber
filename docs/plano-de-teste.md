# Plano de teste — ParaBank (BDD)

## 1. Objetivo
Especificar as regras de negócio de um banco em cenários Gherkin, legíveis por quem não programa, e executá-los contra
o sistema real. O cenário é ao mesmo tempo **requisito**, **teste** e **documentação** (o relatório HTML do Cucumber
publicado no GitHub Pages é a documentação viva).

## 2. Sistema sob teste
ParaBank, banco de demonstração de código aberto da Parasoft (Apache 2.0): cadastro, login, contas, transferência,
pagamento de contas, empréstimo e extrato. Tela em JSP + jQuery, serviços REST e SOAP, banco HSQLDB embutido.

**Ambiente próprio, não o público.** O ParaBank público tem a página de admin aberta a qualquer visitante, e a
configuração estava alterada por terceiros quando foi conferida. Este projeto roda a imagem oficial
`parasoft/parabank` com digest fixo: no CI como contêiner, na máquina local extraída sem Docker. Os dois em `en-US` e
UTC, com a base zerada e a configuração conferida antes de cada execução (`scripts/inicializar-base.mjs`).

## 3. Escopo
| Dentro | Fora |
|---|---|
| Cadastro e login · transferência · pagamento de contas · empréstimo · abertura de conta · extrato (conciliação) · concorrência na abertura de contas | Segurança e autorização da API REST (observação O-1) · SOAP, JMS, livraria e ações · atualização de cadastro e busca de transações · desempenho |

## 4. Abordagem
- **Gherkin em português** (`# language: pt`), com `Regra:` para agrupar os cenários pela regra que eles provam,
  `Contexto` para a preparação comum, e `Esquema do Cenário` + `Exemplos` para valor-limite e tabela de decisão.
- **Passo descreve o negócio**, não a tela: "transfiro US$ 50,00 da conta corrente para a conta poupança". Seletor,
  URL e API ficam nos Page Objects e no cliente da API.
- **Oráculo independente da tela:** saldo e extrato lidos pela API REST, em centavos inteiros. O valor esperado vem do
  Gherkin (a regra) e não do que a tela mostrou.
- **Isolamento:** cada cenário cadastra o próprio cliente e ajusta os saldos pela API. Nenhum cenário depende de outro.
- **Defeito vira cenário do comportamento correto** com `@defeito @BUG-NN`. O verificador exige que ele falhe num
  passo `Então` (falhar na preparação é falso positivo) e avisa quando ele passar (defeito corrigido).
- **Técnicas (ISTQB):** partição de equivalência, valor-limite (0,01 · saldo inteiro · saldo + 0,01 · 99,99/100,00 ·
  limite de 20%), tabela de decisão (empréstimo, campos obrigatórios), transição de estado (entrar/sair), caso de uso
  e concorrência.

## 5. Critérios
- **Entrada:** ParaBank no ar, base zerada, configuração igual à esperada (senão a execução aborta).
- **Saída:** todo cenário sem `@defeito` passa; todo `@defeito` falha num `Então`; rastreabilidade ok; lint e
  typecheck ok.

## 6. Riscos e tratamento
| Risco | Tratamento |
|---|---|
| Configuração do ParaBank alterada | Ambiente próprio + conferência dos 5 parâmetros antes de rodar |
| Diferença entre a máquina local e o CI | Mesma imagem (digest), mesmo idioma e fuso |
| Telas que carregam por AJAX | Ação espera o jQuery terminar (`jQuery.active === 0`); listas de contas esperam a opção existir |
| Asserção negativa passando antes da resposta | Mesma espera: "a confirmação não aparece" só é afirmado depois de a tela reagir |
| Concorrência no ParaBank (BUG-15) | Suíte em série; o defeito tem um cenário próprio com 20 pedidos simultâneos |
| `@defeito` falhando pelo motivo errado | Verificador exige a falha num passo `Então` |

## 7. Entregáveis
Features (`features/`), relatório HTML do Cucumber (GitHub Pages), resumo da execução no job,
`docs/casos-de-teste.md` e `docs/relatorio-de-defeitos.md`.
