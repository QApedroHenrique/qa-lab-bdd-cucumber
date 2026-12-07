/**
 * `npm test`: base zerada → Cucumber → verificador de resultado. Os argumentos vão para o Cucumber
 * (ex.: `npm test -- --tags @CT-TRF-01`).
 *
 * O código de saída do Cucumber é ignorado de propósito: cenário `@defeito` falha por definição. Quem decide se a
 * execução está verde é o verificador, que separa "defeito conhecido reproduzido" de "falha nova".
 */
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { join } from 'node:path';

const raiz = join(import.meta.dirname, '..');
const rodar = (args) => spawnSync(process.execPath, args, { cwd: raiz, stdio: 'inherit' }).status;

if (rodar(['scripts/inicializar-base.mjs']) !== 0) process.exit(1);

rmSync(join(raiz, 'relatorio'), { recursive: true, force: true });
const cucumber = join('node_modules', '@cucumber', 'cucumber', 'bin', 'cucumber.js');
const status = rodar(['--import', 'tsx', cucumber, ...process.argv.slice(2)]);
// 0 = tudo passou; 1 = algum cenário falhou (esperado com @defeito). Outro código é erro do próprio Cucumber.
if (status !== 0 && status !== 1) process.exit(status ?? 1);

process.exit(rodar(['scripts/verificar-resultado.mjs']) ?? 1);
