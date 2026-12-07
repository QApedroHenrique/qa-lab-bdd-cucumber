<div align="center">

# 🥒 QA Lab — BDD com Cucumber e Gherkin

**Regras de um banco escritas em português, legíveis por quem não programa, e executadas contra o sistema real.
15 defeitos encontrados no ParaBank, entre eles três que criam dinheiro do nada e um que tranca o cliente fora da
própria conta.**

[![BDD](https://github.com/QApedroHenrique/qa-lab-bdd-cucumber/actions/workflows/bdd.yml/badge.svg)](https://github.com/QApedroHenrique/qa-lab-bdd-cucumber/actions/workflows/bdd.yml)
![Cucumber](https://img.shields.io/badge/Cucumber-13-23D96C?logo=cucumber&logoColor=white)
![Gherkin](https://img.shields.io/badge/Gherkin-pt--BR-5B2C6F)
![Playwright](https://img.shields.io/badge/Playwright-1.65-2EAD33?logo=playwright&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Licença](https://img.shields.io/badge/licen%C3%A7a-MIT-blue)

[**👋 Apresentação**](#-apresentação-sem-termos-técnicos) ·
[**📖 Documentação viva**](https://QApedroHenrique.github.io/qa-lab-bdd-cucumber/) ·
[**🥒 Features**](features) ·
[**🐞 Defeitos**](docs/relatorio-de-defeitos.md) ·
[**▶️ Como rodar**](#️-como-rodar)

</div>

---

## 👋 Apresentação (sem termos técnicos)

> Num banco, quem decide a regra (o gerente, o analista de negócio) e quem a testa precisam ler **o mesmo documento**.
> Se a regra está num documento e o teste em outro, um dia os dois discordam, e ninguém percebe.

Aqui a regra **é** o teste. Cada comportamento do banco foi escrito em frases como esta:

```gherkin
Regra: só se transfere um valor positivo, em centavos, que a origem tem

  Cenário: Um centavo acima do saldo
    Dado que sou cliente com US$ 515,50 na conta corrente
    Quando tento transferir US$ 515,51 da conta corrente para a conta poupança
    Então a transferência é recusada
    E os saldos das contas não mudam
```

O computador lê essas frases, abre o banco no navegador, faz exatamente o que está escrito e confere o saldo
**por fora da tela**. O banco testado é o **ParaBank**, um banco de demonstração usado no mundo todo para treinar
automação de testes. Ele não foi feito por mim, como num trabalho real.

**O que foi encontrado:** 15 defeitos. Os mais graves:
- 💸 **Dinheiro criado do nada, de dois jeitos:** "pagar" uma conta de **−50** faz o saldo **subir** 50. Pedir um
  empréstimo com entrada de **−50** também.
- 🔒 **Uma digitação tranca o cliente fora da conta:** transferir **0,001** é aceito, e a partir daí a conta não abre
  mais, nem na tela, nem no sistema.
- 🏦 **Gastar o que não tem:** transferência, pagamento e abertura de conta deixam o saldo negativo, num banco que não
  tem cheque especial.
- 👥 **Muita gente ao mesmo tempo quebra o cadastro:** dois pedidos simultâneos recebem o mesmo número de conta, e um
  deles falha. Em 40 de 40 rodadas com 20 pedidos, a maioria falhou.

---

## 👀 Em 30 segundos

| | |
|---|---|
| **Sistema sob teste** | ParaBank (Parasoft), imagem oficial com **digest fixo** · rodando num ambiente só nosso |
| **Especificação** | **6 features em português**, 30 casos → **57 cenários** (os esquemas rodam uma vez por exemplo) |
| **Resultado** | **40 controles passam** e **17 cenários de defeito** reproduzem os 15 bugs, todos falhando no `Então` |
| **Oráculo** | Saldo e extrato conferidos **pela API REST**, em centavos inteiros, nunca pelo que a tela mostrou |
| **Documentação viva** | Relatório HTML do Cucumber no GitHub Pages, com a tela anexada a cada falha |
| **CI** | ParaBank em contêiner → base zerada e configuração conferida → cenários → verificador → Pages |

---

## 🐞 Defeitos encontrados

| Severidade | Quantos | Exemplos |
|---|---|---|
| 🔴 Crítica | 3 | Pagamento negativo credita a conta · entrada negativa no empréstimo credita a conta · 0,001 inutiliza a conta |
| 🔴 Alta | 5 | Transferência negativa e acima do saldo · pagamento acima do saldo · conta aberta sem o mínimo · corrida na numeração das contas |
| 🟡 Média | 3 | Limite de crédito de 20% aplicado com arredondamento (aprova até 19,95%) · depósito inicial e crédito do empréstimo fora do extrato |
| 🟢 Baixa | 4 | Erro interno no lugar da mensagem de validação · transferência de zero e para a própria conta |

Mais **5 observações**, entre elas a API REST sem autenticação. Detalhes, passos, causa no código e correção sugerida:
[relatório de defeitos](docs/relatorio-de-defeitos.md).

---

## 🔧 Como funciona

```
features/*.feature          a regra, em português (o que o banco deve fazer)
   │
src/passos/*.ts             cada frase vira uma ação: "transfiro {dinheiro} da {conta} para a {conta}"
   ├─ src/paginas/          Page Objects: como fazer isso na tela
   └─ src/api/parabank.ts   oráculo: o saldo de verdade, lido por fora da tela
   │
scripts/verificar-resultado.mjs
                            controles têm de passar; @defeito tem de falhar NUM PASSO "Então"
```

- **Defeito = cenário do comportamento correto** com `@defeito @BUG-NN`. Ele falha enquanto o defeito existir.
  O verificador lê o relatório de mensagens do Cucumber e exige que a falha seja **no `Então`**: um cenário de
  defeito que quebra no cadastro do cliente (`Dado`) não prova nada e reprova a execução. Se um defeito for corrigido,
  o cenário passa, o CI avisa, e ele vira controle.
- **Cada cenário tem o próprio cliente**, cadastrado no formulário do banco, com os saldos ajustados pela API. O
  navegador entra com a sessão desse cadastro: nada é compartilhado entre cenários.
- **Sem espera fixa.** As telas do ParaBank enviam por jQuery e mostram o resultado depois. A ação espera o jQuery
  terminar (`jQuery.active === 0`), e só então "a confirmação não aparece" vira uma afirmação definitiva.
- **Dinheiro em centavos.** "US$ 1.234,56" no Gherkin vira 123456; a API é lida como texto, nunca como `float`.

---

## 🧠 Decisões que fazem diferença

- **Um ParaBank só nosso.** O ParaBank público tem a página de administração aberta: quando conferi, alguém já tinha
  mudado o saldo mínimo e o processador de empréstimo. Testar regra de dinheiro ali daria defeito falso. Este projeto
  roda a **mesma imagem oficial** (digest fixo) no CI e na máquina local, em inglês e UTC, e **confere a configuração**
  antes de cada execução.
- **Ler o código para achar a regra exata.** O limite do empréstimo veio do código-fonte do ParaBank: "saldo ÷ valor,
  arredondado para 3 casas, ≥ 20%". O arredondamento antes da comparação é o BUG-10. O valor-limite (2.583,95 aprovado,
  2.583,96 recusado) foi confirmado no sistema.
- **Instabilidade se investiga.** Na primeira execução paralela, dois cadastros falharam "por acaso". O log mostrou
  `DuplicateKeyException`, e o código, um `SELECT` seguido de `UPDATE` sem trava: era um defeito do ParaBank (BUG-15),
  não do teste. Medido (40 de 40 rodadas), virou cenário próprio; a suíte passou a rodar em série.
- **Oráculo do próprio sistema.** "Não se gasta o que não se tem" não é opinião: o próprio ParaBank recusa a entrada do
  empréstimo maior que o saldo e avisa o depósito mínimo na abertura de conta.

---

## 📚 Documentação

| Documento | Conteúdo |
|---|---|
| [Features](features) | A especificação executável: 6 funcionalidades, regras e exemplos |
| [Documentação viva (Pages)](https://QApedroHenrique.github.io/qa-lab-bdd-cucumber/) | Relatório do Cucumber da última execução, com evidências |
| [Plano de teste](docs/plano-de-teste.md) | Objetivo, escopo, abordagem BDD, ambiente, riscos e critérios |
| [Casos de teste](docs/casos-de-teste.md) | 30 casos com técnica ISTQB, prioridade e defeito |
| [Relatório de defeitos](docs/relatorio-de-defeitos.md) | 15 defeitos com passos, esperado × obtido, causa, impacto e correção; 5 observações |

---

## ▶️ Como rodar

**No CI**, o ParaBank roda em contêiner. **Localmente**, sem Docker: o script baixa do Docker Hub só o Tomcat e o
ParaBank da mesma imagem (SHA-256 conferido) e um JRE 21 portátil, tudo em `.ferramentas/` (ignorada pelo git).

```bash
npm ci
npx playwright install chromium
npm run parabank:preparar          # uma vez: baixa e confere (~120 MB)

# num terminal separado (fica rodando; Ctrl+C encerra):
npm run parabank:subir             # Windows/PowerShell: node scripts/parabank-local.mjs subir

npm test                           # base zerada → 57 cenários (~3 min) → verificador
npm test -- --tags @transferencia  # uma funcionalidade
npm test -- --tags @CT-EMP-01      # um caso
npm test -- --tags "not @defeito"  # só os controles

npm run lint && npm run typecheck && npm run docs:verificar
```

O relatório fica em `relatorio/index.html` e o resumo em `relatorio/resumo.md`. O ParaBank local escuta só em
`127.0.0.1` (Tomcat, banco e fila de mensagens).

---

## 🤖 Desenvolvimento assistido por IA (Claude Code)

Mesmo fluxo dos outros projetos do laboratório: `/task` → `/plano` → `/questionar` → `/feature` → `/revisar`, com os
artefatos em [`.claude/tasks/`](.claude/tasks/bdd-parabank/). A etapa `/questionar` levantou, por exemplo:
- que um cenário de defeito poderia "passar como defeito" falhando na preparação (resolvido no verificador);
- que a tela de transferência já abre com origem = destino, e um controle desatento "transferiria para si mesmo";
- que asserção negativa ("a confirmação não aparece") passaria antes de a resposta chegar.

---

<div align="center">

**Outros projetos do QA Lab:**
[E2E com Playwright + QA manual](https://github.com/QApedroHenrique/qa-lab-e2e-playwright) ·
[Testes de API com Playwright](https://github.com/QApedroHenrique/qa-lab-api-playwright) ·
[Banco de dados e SQL](https://github.com/QApedroHenrique/qa-lab-sql-postgres) ·
[Segurança com OWASP ZAP](https://github.com/QApedroHenrique/qa-lab-seguranca-zap) ·
[Performance com k6](https://github.com/QApedroHenrique/qa-lab-performance-k6) ·
[API de pagamentos (Jest + Postman)](https://github.com/QApedroHenrique/qa-lab-api-pagamentos)

Feito por **Pedro Henrique Barbosa dos Santos** · Licença MIT

</div>
