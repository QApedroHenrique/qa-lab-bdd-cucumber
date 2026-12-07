/**
 * Decide se a execução está verde, lendo relatorio/mensagens.ndjson (formato de mensagens do Cucumber).
 *
 * Regras, por cenário (pickle):
 * - sem @defeito: todos os passos e ganchos passam;
 * - com @defeito: todos os passos de preparação (Dado/Quando) passam, e o PRIMEIRO passo que não passa é um
 *   `Então` que FALHOU. Falhar no cadastro do cliente, num gancho ou num passo indefinido não é "defeito
 *   reproduzido": é falso positivo, e reprova. Passar inteiro também reprova: o defeito pode ter sido corrigido,
 *   e o cenário deve virar controle (tirar o @defeito e a linha do relatório de defeitos).
 */
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const pasta = join(import.meta.dirname, '..', 'relatorio');
const arquivo = join(pasta, 'mensagens.ndjson');
if (!existsSync(arquivo)) {
  console.error('✖ relatorio/mensagens.ndjson não existe: o Cucumber não rodou.');
  process.exit(1);
}

const pickles = new Map();
const casos = new Map(); // testCase.id → { pickleId, passos: Map(testStepId → pickleStepId | null) }
const inicios = new Map(); // testCaseStarted.id → testCase.id
const resultados = new Map(); // testCaseStarted.id → [{ testStepId, status, mensagem }]
let terminou = false;

for (const linha of readFileSync(arquivo, 'utf8').split('\n')) {
  if (!linha.trim()) continue;
  const m = JSON.parse(linha);
  if (m.pickle) pickles.set(m.pickle.id, m.pickle);
  if (m.testCase) {
    casos.set(m.testCase.id, {
      pickleId: m.testCase.pickleId,
      passos: new Map(m.testCase.testSteps.map((s) => [s.id, s.pickleStepId ?? null])),
    });
  }
  if (m.testCaseStarted) inicios.set(m.testCaseStarted.id, m.testCaseStarted.testCaseId);
  if (m.testRunFinished) terminou = true;
  if (m.testStepFinished) {
    const { testCaseStartedId, testStepId, testStepResult } = m.testStepFinished;
    const lista = resultados.get(testCaseStartedId) ?? [];
    lista.push({ testStepId, status: testStepResult.status, mensagem: testStepResult.message ?? '' });
    resultados.set(testCaseStartedId, lista);
  }
}

const TIPO = { Context: 'Dado', Action: 'Quando', Outcome: 'Então' };
const linhas = [];
let reprovados = 0;

// Cenário planejado (tem testCase: passou pelo filtro de tags) que não rodou não pode sumir do resultado.
// O Cucumber emite TODOS os pickles, inclusive os que o --tags tirou: esses não têm testCase e não contam.
const executados = new Set([...inicios.values()].map((casoId) => casos.get(casoId).pickleId));
for (const { pickleId } of casos.values()) {
  if (executados.has(pickleId)) continue;
  const pickle = pickles.get(pickleId);
  reprovados++;
  const ct = pickle.tags.map((t) => t.name).find((t) => t.startsWith('@CT-'))?.slice(1) ?? '(sem CT)';
  linhas.push({ ct, nome: pickle.name, situacao: '❌ NÃO RODOU', ok: false, motivo: '' });
}
if (!terminou) {
  reprovados++;
  linhas.push({ ct: '(execução)', nome: 'Cucumber', situacao: '❌ a execução não terminou (sem testRunFinished)', ok: false, motivo: '' });
}

for (const [inicioId, casoId] of inicios) {
  const caso = casos.get(casoId);
  const pickle = pickles.get(caso.pickleId);
  const tags = pickle.tags.map((t) => t.name);
  const ct = tags.find((t) => t.startsWith('@CT-'))?.slice(1) ?? '(sem CT)';
  const bug = tags.find((t) => t.startsWith('@BUG-'))?.slice(1);
  const defeito = tags.includes('@defeito');

  const passos = resultados.get(inicioId) ?? [];
  const primeiroRuim = passos.find((p) => p.status !== 'PASSED');
  let tipoDoRuim = 'gancho';
  let textoDoRuim = '';
  if (primeiroRuim) {
    const pickleStepId = caso.passos.get(primeiroRuim.testStepId);
    const passo = pickle.steps.find((s) => s.id === pickleStepId);
    tipoDoRuim = passo ? (TIPO[passo.type] ?? passo.type) : 'gancho';
    textoDoRuim = passo?.text ?? '';
  }

  let situacao;
  let ok;
  if (!defeito) {
    ok = !primeiroRuim;
    situacao = ok ? '✅ passou' : `❌ FALHOU (${tipoDoRuim}: ${textoDoRuim || primeiroRuim.status})`;
  } else if (!primeiroRuim) {
    ok = false;
    situacao = `❌ ${bug} NÃO REPRODUZIU: corrigido? Vire controle e tire do relatório de defeitos`;
  } else {
    ok = primeiroRuim.status === 'FAILED' && tipoDoRuim === 'Então';
    situacao = ok
      ? `🐞 ${bug} reproduzido (falhou em "Então ${textoDoRuim}")`
      : `❌ ${bug} falhou no lugar errado (${tipoDoRuim} ${primeiroRuim.status}: ${textoDoRuim}) — falso positivo`;
  }
  if (!ok) reprovados++;
  const motivo = !ok && primeiroRuim?.mensagem ? primeiroRuim.mensagem.split('\n')[0].slice(0, 300) : '';
  linhas.push({ ct, nome: pickle.name, situacao, ok, motivo });
}

linhas.sort((a, b) => a.ct.localeCompare(b.ct) || a.nome.localeCompare(b.nome));
const controles = linhas.filter((l) => l.situacao.startsWith('✅')).length;
const defeitos = linhas.filter((l) => l.situacao.startsWith('🐞')).length;

for (const l of linhas) {
  console.log(`${l.ok ? ' ' : '!'} ${l.ct.padEnd(10)} ${l.situacao}  — ${l.nome}`);
  if (l.motivo) console.log(`             ${l.motivo}`);
}
const resumo = `${linhas.length} cenários: ${controles} controles passaram, ${defeitos} defeitos conhecidos reproduzidos, ${reprovados} problema(s)`;
console.log(`\n${reprovados ? '✖' : '✔'} ${resumo}`);

const md = [
  `## ${reprovados ? '❌' : '✅'} BDD no ParaBank`,
  '',
  resumo,
  '',
  '| Caso | Cenário | Situação |',
  '|---|---|---|',
  ...linhas.map((l) => `| ${l.ct} | ${l.nome} | ${l.situacao}${l.motivo ? `<br><sub>${l.motivo.replace(/\|/g, '\\|')}</sub>` : ''} |`),
].join('\n');
writeFileSync(join(pasta, 'resumo.md'), `${md}\n`);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${md}\n`);
for (const l of linhas.filter((x) => !x.ok)) {
  if (process.env.GITHUB_ACTIONS) console.log(`::error title=${l.ct}::${l.situacao} — ${l.nome}`);
}

process.exit(reprovados ? 1 : 0);
