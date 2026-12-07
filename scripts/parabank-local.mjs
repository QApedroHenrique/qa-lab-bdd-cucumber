/**
 * ParaBank LOCAL, sem Docker: `preparar` (baixa e confere) e `subir` (roda em primeiro plano; Ctrl+C encerra).
 *
 * Usa a MESMA imagem oficial que o CI roda como contêiner (parasoft/parabank, digest fixo abaixo): o script baixa só
 * as duas camadas que interessam (Tomcat 11 e parabank.war) direto do registro do Docker Hub. Cada camada é endereçada
 * pelo próprio SHA-256, que o script confere antes de extrair. O JRE 21 vem do Adoptium, também com SHA-256 fixo.
 *
 * Tudo fica preso ao 127.0.0.1: o Tomcat (8080), o HSQLDB embutido (9001) e o ActiveMQ (61616). O ParaBank original
 * escuta em todas as interfaces, e um banco de demonstração sem autenticação não deve ficar visível na rede local.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createWriteStream, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Imagem parasoft/parabank:latest de 2026-11-19, manifesto linux/amd64.
const IMAGEM = 'parasoft/parabank';
const MANIFESTO = 'sha256:672b4a11ae50adc072a151993da977a32330a6eaf5d10816b7612bf5b81743e0';
const CAMADA_TOMCAT = 'sha256:1150f83b349a16f38822c01e774ddea612ba64dd1e999650a73ed2b958d212e5';
const CAMADA_WAR = 'sha256:8b839eda7d1e53f925b40521373daf42983df3d72268452ab69f30907a3e69ca';

const JRE = {
  win32: {
    url: 'https://github.com/adoptium/temurin21-binaries/releases/download/jdk-21.0.13.1%2B2/OpenJDK21U-jre_x64_windows_hotspot_21.0.13.1_2.zip',
    sha256: 'e15ee1e54a5a3b38027a09cedfa87bc3348d7dd3ce50866dd3d9671d7fffc6c1',
  },
  linux: {
    url: 'https://github.com/adoptium/temurin21-binaries/releases/download/jdk-21.0.13.1%2B2/OpenJDK21U-jre_x64_linux_hotspot_21.0.13.1_2.tar.gz',
    sha256: '18f44fab9065217f3ba61d0eef8a7b5f3c3713aa7293001b0d4ac10ede3850f0',
  },
};

const ferramentas = join(import.meta.dirname, '..', '.ferramentas');
const tomcat = join(ferramentas, 'tomcat');
const webapp = join(tomcat, 'webapps', 'parabank');
const acao = process.argv[2];

const sha256 = (buffer) => createHash('sha256').update(buffer).digest('hex');

async function baixar(url, esperado, headers = {}) {
  const resposta = await fetch(url, { headers, redirect: 'follow' });
  if (!resposta.ok) throw new Error(`download falhou (${resposta.status}): ${url}`);
  const dados = Buffer.from(await resposta.arrayBuffer());
  const obtido = sha256(dados);
  if (obtido !== esperado) throw new Error(`SHA-256 diferente em ${url}\n  esperado ${esperado}\n  obtido   ${obtido}`);
  return dados;
}

// tar do sistema: no Windows é o bsdtar, que também abre .zip (o .war e o JRE). No Linux, .zip vai pelo unzip.
// Caminho explícito no Windows: no Git Bash o "tar" do PATH é o GNU, que lê "C:" como host remoto.
const tar = process.platform === 'win32' ? join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe') : 'tar';
function extrair(arquivo, destino, caminhos = []) {
  mkdirSync(destino, { recursive: true });
  const zip = /\.(zip|war)$/.test(arquivo);
  const [exe, args] = zip && process.platform !== 'win32'
    ? ['unzip', ['-oq', arquivo, '-d', destino]]
    : [tar, ['-xf', arquivo, '-C', destino, ...caminhos]];
  const r = spawnSync(exe, args, { stdio: 'inherit' });
  if (r.status !== 0) throw new Error(`falha ao extrair ${arquivo}`);
}

function trocar(arquivo, de, para) {
  const texto = readFileSync(arquivo, 'utf8');
  if (texto.includes(para)) return;
  if (!texto.includes(de)) throw new Error(`trecho não encontrado em ${arquivo}: ${de}`);
  writeFileSync(arquivo, texto.replace(de, para));
}

function pastaDoJre() {
  if (!existsSync(ferramentas)) return undefined;
  const nome = readdirSync(ferramentas).find((n) => n.startsWith('jdk-21'));
  return nome && join(ferramentas, nome);
}

async function preparar() {
  mkdirSync(ferramentas, { recursive: true });
  const downloads = join(ferramentas, 'downloads');
  mkdirSync(downloads, { recursive: true });

  if (!pastaDoJre()) {
    const jre = JRE[process.platform];
    if (!jre) throw new Error(`plataforma sem JRE configurado: ${process.platform}`);
    console.log('▶ Baixando o JRE 21 (Temurin) e conferindo o SHA-256');
    const arquivo = join(downloads, jre.url.split('/').pop());
    writeFileSync(arquivo, await baixar(jre.url, jre.sha256));
    extrair(arquivo, ferramentas);
  }

  if (!existsSync(join(webapp, 'WEB-INF'))) {
    console.log(`▶ Baixando as camadas da imagem ${IMAGEM}@${MANIFESTO.slice(0, 19)}… e conferindo o SHA-256`);
    const escopo = `repository:${IMAGEM}:pull`;
    const auth = await fetch(`https://auth.docker.io/token?service=registry.docker.io&scope=${escopo}`);
    const { token } = await auth.json();
    const blob = async (digest) => {
      const arquivo = join(downloads, `${digest.slice(7, 19)}.tgz`);
      const url = `https://registry-1.docker.io/v2/${IMAGEM}/blobs/${digest}`;
      writeFileSync(arquivo, await baixar(url, digest.slice(7), { Authorization: `Bearer ${token}` }));
      return arquivo;
    };

    const temporaria = join(ferramentas, 'camadas');
    rmSync(temporaria, { recursive: true, force: true });
    // Só bin/conf/lib do Tomcat: a camada tem bibliotecas nativas do Linux (symlinks) que não servem aqui.
    extrair(await blob(CAMADA_TOMCAT), temporaria, ['usr/local/tomcat/bin', 'usr/local/tomcat/conf', 'usr/local/tomcat/lib']);
    extrair(await blob(CAMADA_WAR), temporaria, ['usr/local/tomcat/webapps/parabank.war']);
    rmSync(tomcat, { recursive: true, force: true });
    mkdirSync(join(tomcat, 'webapps'), { recursive: true });
    for (const pasta of ['bin', 'conf', 'lib']) {
      spawnSync(process.platform === 'win32' ? 'robocopy' : 'cp',
        process.platform === 'win32'
          ? [join(temporaria, 'usr/local/tomcat', pasta), join(tomcat, pasta), '/E', '/NFL', '/NDL', '/NJH', '/NJS', '/NP']
          : ['-r', join(temporaria, 'usr/local/tomcat', pasta), join(tomcat, pasta)],
        { stdio: 'ignore' });
    }
    // Como o Dockerfile oficial: o .war é aberto em webapps/parabank (assim dá para ajustar a configuração).
    extrair(join(temporaria, 'usr/local/tomcat/webapps/parabank.war'), webapp);
    rmSync(temporaria, { recursive: true, force: true });
  }

  console.log('▶ Prendendo Tomcat, HSQLDB e ActiveMQ ao 127.0.0.1');
  trocar(join(tomcat, 'conf', 'server.xml'),
    '<Connector port="8080" protocol="HTTP/1.1"',
    '<Connector address="127.0.0.1" port="8080" protocol="HTTP/1.1"');
  trocar(join(webapp, 'WEB-INF', 'classes', 'applicationContext-hsqldb.xml'),
    '<prop key="server.silent">true</prop>',
    '<prop key="server.silent">true</prop>\n\t\t\t\t<prop key="server.address">127.0.0.1</prop>');
  trocar(join(webapp, 'WEB-INF', 'classes', 'applicationContext-jms.xml'),
    'tcp://0.0.0.0:61616', 'tcp://127.0.0.1:61616');
  // Os clientes também: no Windows, "localhost" resolve primeiro para ::1 (IPv6), onde nada mais escuta. Sem isto o
  // ParaBank não alcança o próprio HSQLDB na partida, não cria o schema e toda página responde 500.
  const classes = join(webapp, 'WEB-INF', 'classes');
  trocar(join(classes, 'jdbc.properties'), 'jdbc.url=jdbc:hsqldb:hsql://localhost/', 'jdbc.url=jdbc:hsqldb:hsql://127.0.0.1/');
  trocar(join(classes, 'jdbcBookstore.properties'), 'hsql://localhost/bookstore', 'hsql://127.0.0.1/bookstore');
  trocar(join(classes, 'jdbcBookstore.properties'), 'jdbc.bookstoreHost=localhost', 'jdbc.bookstoreHost=127.0.0.1');
  trocar(join(classes, 'applicationContext-base.xml'), 'http://localhost:8080/parabank/', 'http://127.0.0.1:8080/parabank/');
  console.log('✔ Pronto. Suba com: npm run parabank:subir');
}

function subir() {
  const jre = pastaDoJre();
  if (!jre || !existsSync(join(webapp, 'WEB-INF'))) {
    console.error('✖ ParaBank não preparado. Rode antes: npm run parabank:preparar');
    process.exit(1);
  }
  for (const pasta of ['logs', 'temp', 'work']) mkdirSync(join(tomcat, pasta), { recursive: true });
  const java = join(jre, 'bin', process.platform === 'win32' ? 'java.exe' : 'java');
  const sep = process.platform === 'win32' ? ';' : ':';
  console.log('▶ ParaBank subindo em http://127.0.0.1:8080/parabank (Ctrl+C encerra)');
  // Primeiro plano e stdio herdado: ao fechar este terminal ou dar Ctrl+C, o Tomcat encerra junto.
  const filho = spawn(java, [
    '-Xmx1g',
    // Mesmo idioma e fuso do contêiner do CI. Sem isto o Java herda o pt-BR do Windows: meses em português e
    // "$ 100,00" na tela, e os testes veriam um ParaBank diferente do CI.
    '-Duser.language=en', '-Duser.country=US', '-Duser.timezone=UTC',
    `-Dcatalina.home=${tomcat}`, `-Dcatalina.base=${tomcat}`, `-Djava.io.tmpdir=${join(tomcat, 'temp')}`,
    '-cp', [join(tomcat, 'bin', 'bootstrap.jar'), join(tomcat, 'bin', 'tomcat-juli.jar')].join(sep),
    'org.apache.catalina.startup.Bootstrap', 'start',
  ], { stdio: ['inherit', 'pipe', 'pipe'] });
  // O ParaBank só registra erros no console: a saída vai para o terminal E para .ferramentas/parabank.log.
  const log = createWriteStream(join(ferramentas, 'parabank.log'));
  filho.stdout.on('data', (d) => { process.stdout.write(d); log.write(d); });
  filho.stderr.on('data', (d) => { process.stderr.write(d); log.write(d); });
  const encerrar = () => filho.kill();
  process.on('SIGINT', encerrar);
  process.on('SIGTERM', encerrar);
  filho.on('exit', (codigo) => process.exit(codigo ?? 0));
}

if (acao === 'preparar') {
  preparar().catch((erro) => {
    console.error(`✖ ${erro.message}`);
    process.exit(1);
  });
} else if (acao === 'subir') {
  subir();
} else {
  console.error('Uso: node scripts/parabank-local.mjs preparar|subir');
  process.exit(1);
}
