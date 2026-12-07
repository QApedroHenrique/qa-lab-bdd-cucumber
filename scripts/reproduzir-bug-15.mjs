/**
 * Reprodução MANUAL do BUG-15 (condição de corrida na numeração de contas). Não faz parte da suíte: o resultado
 * depende de tempo, e teste que falha ao acaso destrói a confiança na suíte (ver docs/relatorio-de-defeitos.md).
 *
 * Abre N contas ao mesmo tempo para um cliente e conta quantas falharam. O correto é 0 falhas.
 * Uso: node scripts/reproduzir-bug-15.mjs [N=20] [rodadas=5]
 */
const URL_BASE = process.env.PARABANK_URL ?? 'http://127.0.0.1:8080/parabank';
const REST = `${URL_BASE}/services/bank`;
const n = Number(process.argv[2] ?? 20);
const rodadas = Number(process.argv[3] ?? 5);
const json = { headers: { Accept: 'application/json' } };

// Cliente padrão da massa do ParaBank (john/demo), criado pelo initializeDB.
const cliente = await (await fetch(`${REST}/login/john/demo`, json)).json();
const [origem] = await (await fetch(`${REST}/customers/${cliente.id}/accounts`, json)).json();
await fetch(`${REST}/deposit?accountId=${origem.id}&amount=${n * rodadas * 100}`, { method: 'POST' });

for (let r = 1; r <= rodadas; r++) {
  const respostas = await Promise.all(
    Array.from({ length: n }, () =>
      fetch(`${REST}/createAccount?customerId=${cliente.id}&newAccountType=1&fromAccountId=${origem.id}`, { method: 'POST', ...json }),
    ),
  );
  const falhas = respostas.filter((x) => !x.ok).length;
  console.log(`rodada ${r}: ${n} aberturas simultâneas → ${falhas} falharam (${respostas.map((x) => x.status).join(' ')})`);
}
