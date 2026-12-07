/**
 * Zera a base do ParaBank (schema + massa padrão) e confere a configuração que as regras dos cenários assumem.
 * Roda UMA vez, antes do Cucumber (scripts/executar.mjs), nunca dentro de um cenário: apaga tudo.
 *
 * A conferência existe porque o ParaBank deixa qualquer um mudar a configuração pela página de admin. Se o saldo
 * inicial ou o limite do empréstimo não forem os esperados, os cenários falhariam por motivo de ambiente, e um
 * defeito "reproduzido" seria falso. Melhor parar aqui, com a diferença na tela.
 */
const URL_BASE = process.env.PARABANK_URL ?? 'http://127.0.0.1:8080/parabank';

const ESPERADO = {
  initialBalance: '515.50',
  minimumBalance: '100.00',
  loanProvider: 'ws',
  loanProcessor: 'funds',
  loanProcessorThreshold: '20',
};

function falhar(mensagem) {
  console.error(`✖ ${mensagem}`);
  if (process.env.GITHUB_ACTIONS) console.log(`::error title=ParaBank::${mensagem}`);
  process.exit(1);
}

async function noAr() {
  for (let tentativa = 1; tentativa <= 60; tentativa++) {
    try {
      const r = await fetch(`${URL_BASE}/services/bank/openapi.json`);
      if (r.ok) return;
    } catch {
      // ainda subindo
    }
    await new Promise((ok) => setTimeout(ok, 2000));
  }
  falhar(`ParaBank fora do ar em ${URL_BASE}. Localmente: node scripts/parabank-local.mjs subir`);
}

await noAr();

const init = await fetch(`${URL_BASE}/services/bank/initializeDB`, { method: 'POST' });
if (!init.ok) falhar(`initializeDB respondeu ${init.status}`);

const html = await (await fetch(`${URL_BASE}/admin.htm`)).text();
const valorDoCampo = (id) => html.match(new RegExp(`id="${id}"[^>]*value="([^"]*)"`))?.[1];
const opcaoEscolhida = (id) =>
  html.match(new RegExp(`id="${id}"[\\s\\S]*?</select>`))?.[0].match(/value="([^"]+)" selected/)?.[1];

const obtido = {
  initialBalance: valorDoCampo('initialBalance'),
  minimumBalance: valorDoCampo('minimumBalance'),
  loanProvider: opcaoEscolhida('loanProvider'),
  loanProcessor: opcaoEscolhida('loanProcessor'),
  loanProcessorThreshold: valorDoCampo('loanProcessorThreshold'),
};
const diferencas = Object.keys(ESPERADO).filter((k) => obtido[k] !== ESPERADO[k]);
if (diferencas.length) {
  falhar(`configuração do ParaBank diferente da esperada: ${diferencas.map((k) => `${k}=${obtido[k]} (esperado ${ESPERADO[k]})`).join(', ')}`);
}

const login = await fetch(`${URL_BASE}/services/bank/login/john/demo`, { headers: { Accept: 'application/json' } });
if (!login.ok) falhar('a massa padrão não foi criada (login john/demo falhou)');

console.log(`✔ Base do ParaBank zerada e configuração conferida (${Object.values(obtido).join(' · ')})`);
