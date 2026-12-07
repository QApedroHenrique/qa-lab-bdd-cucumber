# Questões — bdd-parabank

| # | Ponto | Impacto | Severidade | Resolução |
|---|---|---|---|---|
| 1 | **Saldo negativo pode ser cheque especial de propósito?** Se for, BUG-03, 08 e 12 seriam falsos | Oráculo | 🟡 | O próprio ParaBank recusa gastar mais do que tem: o empréstimo responde "You do not have sufficient funds for the given down payment", e a abertura de conta avisa "A minimum of $100.00 must be deposited". A visão geral mostra "Available Amount" igual ao saldo, sem limite. O oráculo vem do próprio sistema e fica citado em cada defeito |
| 2 | **Limite do empréstimo (BUG-10): o arredondamento pode ser tolerância intencional?** | Oráculo | 🟡 | O parâmetro é um percentual inteiro ("20"), comparado com `>=`. Arredondar a razão para 3 casas antes de comparar aprova até 2.583,95 (19,95%). Nenhum texto do sistema fala em tolerância. Fica como defeito de severidade média, com a conta no relatório. O controle é o limite exato (2.577,50 aprovado) |
| 3 | **BUG-01 quebra a conta: o cenário pode falhar na preparação de outro cenário?** | Instabilidade | 🟢 | Não: cada cenário cadastra o próprio cliente, e a conta quebrada não é lida por mais ninguém |
| 4 | **A tela de transferência já abre com origem = destino** (é o BUG-05). Um controle que esqueça de escolher o destino passaria "transferindo para si mesmo" e o saldo não mudaria | Falso negativo | 🟡 | O passo sempre escolhe origem E destino pelo número da conta; o controle confere os DOIS saldos pela API |
| 5 | **Listas de contas por AJAX** (transferência, empréstimo, abertura): escolher antes de carregar pega a conta errada ou falha | Instabilidade | 🟡 | Esperar a `option` da conta pelo `getByRole('option')` antes de `selectOption` |
| 6 | **`@defeito` falhando na preparação** (ex.: cadastro do cliente falhou) seria contado como "defeito reproduzido" | Falso positivo | 🔴 | Resolvido no verificador: exige que o primeiro passo não aprovado seja um `Então` (tipo `Outcome` no relatório de mensagens) e que todos os Dado/Quando tenham passado |
| 7 | **Ajustar saldo pela API (saque/depósito) cria transações**: um cenário de extrato com saldo ajustado misturaria a regra com a preparação | Oráculo | 🟢 | Os cenários de extrato usam o cliente sem ajuste (515,50 da criação). Os outros não leem o extrato inteiro, só o lançamento que o cenário gerou |
| 8 | **`initializeDB` zera a base inteira** | Isolamento | 🟢 | Só roda no início do `npm test`, antes dos workers. Nunca dentro de um cenário |
| 9 | **Idioma e fuso** do Java local (pt-BR) mudam textos da tela ("$ 100,00", meses) | Instabilidade local × CI | 🟡 | Já resolvido no `parabank-local.mjs`: `en-US` e UTC, como o contêiner |

O único 🔴 (6) tem resolução técnica e já entrou no plano. Nenhum ponto depende de decisão de negócio do usuário.
