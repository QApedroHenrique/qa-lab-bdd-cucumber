# Revisão — bdd-parabank

**Veredito:** aprovado com ressalvas

## Checklist
1. **Critérios de aceite:** todos cobertos.
   - 6 features em `# language: pt`, com `Regra`, `Contexto`, `Esquema do Cenário`, `Exemplos` nomeados e tabelas
     de decisão.
   - Oráculo pela API.
   - Um cliente por cenário.
   - Verificador de `@defeito`.
   - Relatório HTML para o Pages.
   - CI com a imagem de digest fixo.
2. **Gherkin:** nenhuma feature cita seletor, URL ou clique. As mensagens da tela aparecem em inglês porque são o
   texto que o cliente lê (é o oráculo).
3. **Oráculo:** saldos e extrato pela API REST, lidos como texto e convertidos para centavos. O esperado vem da
   coluna do Gherkin.
4. **Isolamento:** cada cenário cadastra o próprio cliente. A massa padrão (john/demo) só é usada pela inicialização
   e pela reprodução manual do BUG-15.
5. **Defeitos:** as 17 falhas foram lidas uma a uma, e todas são do defeito:
   - "a tela confirmou uma transferência/pagamento que deveria ser recusado";
   - `Denied` × `Approved`;
   - "saldo US$ 515,50, mas o extrato soma US$ 0,00";
   - "17 de 20 aberturas falharam";
   - mensagens de validação ausentes;
   - erro interno visível.

   O BUG-01 foi reordenado para o primeiro `Então` afirmar a consequência grave (a visão geral não abre mais). O passo
   foi conferido como controle numa conta sã (passou).
6. **Sincronização:** toda ação passa por `Pagina.enviar()` (`jQuery.active === 0`); as listas de contas esperam a
   opção. Nenhuma espera fixa (o ESLint barra).
7. **Estabilidade:** 3 execuções seguidas com o ParaBank em `en-US`/UTC, idênticas: 40 controles passaram, 17 defeitos
   foram reproduzidos e não houve nenhum problema. Mais 1 execução depois da reordenação do BUG-01, igual.
8. **Rastreabilidade:** `docs:verificar` dá 30 casos e 15 defeitos batendo.
9. **Escopo:** `.ferramentas/`, `relatorio/` e `node_modules/` fora do git; sem `console.log` em `src/`.

## Ressalvas
| Severidade | Arquivo:linha | Problema | Cenário | Decisão |
|---|---|---|---|---|
| 🟡 | `.github/workflows/bdd.yml` (serviço `parabank`) | O contêiner não pôde rodar localmente (sem Docker); a imagem não tem healthcheck | O job começa antes de o Tomcat subir | `inicializar-base.mjs` espera até 120 s pelo `openapi.json`. Validar na 1ª execução do CI |
| 🟢 | `cucumber.mjs` (`parallel: 1`) | Suíte em série, ~3 min | — | Imposto pelo BUG-15 e documentado; volta a 4 quando o ParaBank corrigir |
| 🟢 | `features/acesso.feature` (CT-ACS-02, linha "senha") | Com a senha em branco e a confirmação preenchida, a tela pode mostrar também "Passwords did not match." | O cenário só exige a mensagem do campo obrigatório | Aceito: a regra testada é "campo obrigatório avisa" |

## Execução
- `npm test` ×3 (ParaBank local, `en-US`, UTC): 57 cenários; 40 controles passaram, 17 defeitos foram reproduzidos,
  0 problemas.
- `npm run lint`, `npm run typecheck`, `npm run docs:verificar`: ok.
- `node scripts/reproduzir-bug-15.mjs 20 40`: 40 de 40 rodadas com 13 a 17 falhas.
