import { After, AfterAll, Before, BeforeAll, Status, setDefaultTimeout } from '@cucumber/cucumber';
import { chromium, type Browser } from '@playwright/test';
import type { Mundo } from './mundo';

setDefaultTimeout(30_000);

// Um navegador por worker (o Cucumber roda cada worker num processo); um contexto novo por cenário: cookies, sessão
// e armazenamento nunca vazam de um cenário para outro.
let navegador: Browser;

BeforeAll(async function () {
  navegador = await chromium.launch();
});

AfterAll(async function () {
  await navegador?.close();
});

Before(async function (this: Mundo) {
  this.contexto = await navegador.newContext({ locale: 'en-US', timezoneId: 'UTC' });
  this.page = await this.contexto.newPage();
});

After(async function (this: Mundo, { result, pickle }) {
  const tags = pickle.tags.map((t) => t.name);
  // Evidência no relatório: a tela no momento da falha. Num @defeito, é a prova do defeito.
  if (result?.status === Status.FAILED && this.page) {
    this.attach(await this.page.screenshot({ fullPage: true }), 'image/png');
  }
  if (tags.includes('@defeito')) {
    const bug = tags.find((t) => t.startsWith('@BUG-'))?.slice(1);
    this.attach(`Defeito conhecido ${bug}: este cenário descreve o comportamento CORRETO e falha enquanto o defeito existir. Ver docs/relatorio-de-defeitos.md.`, 'text/plain');
  }
  if (this.cliente) this.attach(`Cliente do cenário: ${this.cliente.usuario} (id ${this.cliente.id})`, 'text/plain');
  await this.contexto?.close();
});
