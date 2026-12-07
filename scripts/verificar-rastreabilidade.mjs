/**
 * Rastreabilidade: features × docs/casos-de-teste.md × docs/relatorio-de-defeitos.md. Quebra o CI se divergir.
 *
 * - Cada `Cenário` tem exatamente uma tag @CT-XXX-NN; num `Esquema do Cenário`, cada bloco de `Exemplos` tem a sua.
 * - Um CT não se repete entre cenários e blocos de exemplos.
 * - Os CTs das features são exatamente os da tabela de casos de teste.
 * - @defeito sempre vem com @BUG-NN e vice-versa; os BUGs automatizados são exatamente os da tabela de defeitos
 *   marcados como automatizados, e a coluna "Defeito" da tabela de casos bate com a feature.
 */
import { AstBuilder, GherkinClassicTokenMatcher, Parser } from '@cucumber/gherkin';
import { IdGenerator } from '@cucumber/messages';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const raiz = join(import.meta.dirname, '..');
const erros = [];
const casosNasFeatures = new Map(); // CT → { bug, onde }

const parser = new Parser(new AstBuilder(IdGenerator.uuid()), new GherkinClassicTokenMatcher());
const nomes = (tags) => tags.map((t) => t.name);

function registrar(tags, onde) {
  const cts = tags.filter((t) => t.startsWith('@CT-'));
  const bugs = tags.filter((t) => t.startsWith('@BUG-'));
  const defeito = tags.includes('@defeito');
  if (cts.length !== 1) erros.push(`${onde}: precisa de exatamente uma tag @CT- (tem ${cts.length})`);
  if (defeito !== (bugs.length === 1)) erros.push(`${onde}: @defeito e uma @BUG-NN andam juntas (tem ${tags.join(' ')})`);
  for (const ct of cts) {
    const id = ct.slice(1);
    if (casosNasFeatures.has(id)) erros.push(`${onde}: ${id} repetido (também em ${casosNasFeatures.get(id).onde})`);
    casosNasFeatures.set(id, { bug: bugs[0]?.slice(1), onde });
  }
}

for (const arquivo of readdirSync(join(raiz, 'features')).filter((f) => f.endsWith('.feature'))) {
  const doc = parser.parse(readFileSync(join(raiz, 'features', arquivo), 'utf8'));
  const tagsDaFeature = nomes(doc.feature.tags);
  const cenarios = doc.feature.children.flatMap((c) => (c.rule ? c.rule.children : [c])).filter((c) => c.scenario);
  for (const { scenario } of cenarios) {
    const onde = `${arquivo}:${scenario.location.line} "${scenario.name}"`;
    const tags = [...tagsDaFeature, ...nomes(scenario.tags)];
    if (scenario.examples.length === 0) {
      registrar(tags, onde);
      continue;
    }
    if (tags.some((t) => t.startsWith('@CT-'))) erros.push(`${onde}: no Esquema do Cenário, a tag @CT- vai em cada bloco de Exemplos`);
    for (const exemplos of scenario.examples) {
      registrar([...tags, ...nomes(exemplos.tags)], `${onde} / Exemplos da linha ${exemplos.location.line}`);
    }
  }
}

// Tabela de casos: | CT-XXX-NN | cenário | técnica | prioridade | defeito |
const casosDoc = new Map();
for (const linha of readFileSync(join(raiz, 'docs', 'casos-de-teste.md'), 'utf8').split('\n')) {
  const m = /^\|\s*(CT-[A-Z]{3}-\d{2})\s*\|(?:[^|]*\|){3}\s*([^|]*)\|/.exec(linha);
  if (m) casosDoc.set(m[1], m[2].trim().replace(/^—$/, '') || undefined);
}
for (const [ct, { bug, onde }] of casosNasFeatures) {
  if (!casosDoc.has(ct)) erros.push(`${ct} (${onde}) não está em docs/casos-de-teste.md`);
  else if (casosDoc.get(ct) !== bug) erros.push(`${ct}: a feature diz defeito "${bug ?? '—'}", a tabela de casos diz "${casosDoc.get(ct) ?? '—'}"`);
}
for (const ct of casosDoc.keys()) {
  if (!casosNasFeatures.has(ct)) erros.push(`${ct} está em docs/casos-de-teste.md mas em nenhuma feature`);
}

// Tabela de defeitos: | BUG-NN | ... | automatizado (CT-...) ou "—" |
const bugsAutomatizadosDoc = new Set();
for (const linha of readFileSync(join(raiz, 'docs', 'relatorio-de-defeitos.md'), 'utf8').split('\n')) {
  const m = /^\|\s*\[?(BUG-\d{2})\]?(?:\([^)]*\))?\s*\|.*\|\s*(CT-[A-Z]{3}-\d{2}[^|]*)\|\s*$/.exec(linha);
  if (m) bugsAutomatizadosDoc.add(m[1]);
}
const bugsNasFeatures = new Set([...casosNasFeatures.values()].map((c) => c.bug).filter(Boolean));
for (const bug of bugsNasFeatures) {
  if (!bugsAutomatizadosDoc.has(bug)) erros.push(`${bug} tem cenário, mas não está na tabela de docs/relatorio-de-defeitos.md com o CT`);
}
for (const bug of bugsAutomatizadosDoc) {
  if (!bugsNasFeatures.has(bug)) erros.push(`${bug} aparece como automatizado no relatório, mas nenhuma feature tem @${bug}`);
}

if (erros.length) {
  for (const e of erros) console.error(`✖ ${e}`);
  process.exit(1);
}
console.log(`✔ Rastreabilidade ok: ${casosNasFeatures.size} casos e ${bugsNasFeatures.size} defeitos batendo entre features e docs`);
