import type { Locator, Page } from '@playwright/test';
import { expect } from '../suporte/expect';
import { URL_BASE } from '../api/parabank';

/**
 * Base dos Page Objects. O ParaBank não tem `data-test`: os seletores são, nesta ordem, papel e nome acessível
 * (getByRole), texto visível (getByText) e o `id`/`name` dos campos do formulário. Nunca classe CSS ou XPath.
 */
export abstract class Pagina {
  constructor(protected readonly page: Page) {}

  /** Caminho relativo a /parabank e o título exclusivo da página, que prova que ela carregou. */
  protected abstract readonly caminho: string;
  protected abstract readonly titulo: string;

  protected get urlDaPagina(): string {
    return `${URL_BASE}/${this.caminho}`;
  }

  async abrir(): Promise<void> {
    await this.page.goto(this.urlDaPagina);
    await expect(this.page.getByRole('heading', { name: this.titulo })).toBeVisible();
  }

  /** "An internal error has occurred and has been logged.": nunca deveria chegar ao cliente. */
  get erroInterno(): Locator {
    return this.page.getByText('An internal error has occurred and has been logged.');
  }

  mensagem(texto: string): Locator {
    return this.page.getByText(texto, { exact: true }).filter({ visible: true });
  }

  /**
   * Clica e espera a página TERMINAR de reagir. As telas de operação do ParaBank enviam por `$.ajax` e só depois
   * mostram o resultado; o jQuery só zera `jQuery.active` depois de rodar os callbacks. Sem isso, uma asserção
   * negativa ("a confirmação NÃO aparece") passaria antes da resposta chegar: falso negativo.
   * Vale também quando a tela recusa sem chamar o servidor (validação local): o contador já está em zero.
   */
  protected async enviar(botao: Locator): Promise<void> {
    await botao.click();
    await this.page.waitForFunction(() => (window as unknown as { jQuery: { active: number } }).jQuery.active === 0);
  }

  /** Listas de contas chegam por AJAX: escolher antes de carregar pega a conta errada. */
  protected async escolherConta(lista: Locator, contaId: number): Promise<void> {
    await expect(lista.getByRole('option', { name: String(contaId), exact: true })).toBeAttached();
    await lista.selectOption(String(contaId));
  }
}
