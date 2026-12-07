import type { Locator } from '@playwright/test';
import { expect } from '../suporte/expect';
import { Pagina } from './Pagina';

export class TransferenciaPage extends Pagina {
  protected readonly caminho = 'transfer.htm';
  protected readonly titulo = 'Transfer Funds';

  async transferir(valor: string, origem: number, destino: number): Promise<void> {
    await this.escolherConta(this.page.locator('#fromAccountId'), origem);
    await this.escolherConta(this.page.locator('#toAccountId'), destino);
    await this.page.locator('#amount').fill(valor);
    await this.enviar(this.page.getByRole('button', { name: 'Transfer' }));
  }

  get concluida(): Locator {
    return this.page.getByRole('heading', { name: 'Transfer Complete!' });
  }
}

export interface Beneficiario {
  nome: string;
  endereco: string;
  cidade: string;
  estado: string;
  cep: string;
  telefone: string;
  conta: string;
  confirmacao: string;
}

export class PagamentoPage extends Pagina {
  protected readonly caminho = 'billpay.htm';
  protected readonly titulo = 'Bill Payment Service';

  async pagar(beneficiario: Beneficiario, valor: string, origem: number): Promise<void> {
    const campos: Record<string, string> = {
      'payee.name': beneficiario.nome,
      'payee.address.street': beneficiario.endereco,
      'payee.address.city': beneficiario.cidade,
      'payee.address.state': beneficiario.estado,
      'payee.address.zipCode': beneficiario.cep,
      'payee.phoneNumber': beneficiario.telefone,
      'payee.accountNumber': beneficiario.conta,
      verifyAccount: beneficiario.confirmacao,
      amount: valor,
    };
    for (const [nome, texto] of Object.entries(campos)) {
      await this.page.locator(`[name="${nome}"]`).fill(texto);
    }
    await this.escolherConta(this.page.locator('[name="fromAccountId"]'), origem);
    await this.enviar(this.page.getByRole('button', { name: 'Send Payment' }));
  }

  get concluido(): Locator {
    return this.page.getByRole('heading', { name: 'Bill Payment Complete' });
  }
}

export class EmprestimoPage extends Pagina {
  protected readonly caminho = 'requestloan.htm';
  protected readonly titulo = 'Apply for a Loan';

  async pedir(valor: string, entrada: string, origem: number): Promise<void> {
    await this.escolherConta(this.page.locator('#fromAccountId'), origem);
    await this.page.locator('#amount').fill(valor);
    await this.page.locator('#downPayment').fill(entrada);
    await this.enviar(this.page.getByRole('button', { name: 'Apply Now' }));
  }

  get processado(): Locator {
    return this.page.getByRole('heading', { name: 'Loan Request Processed' });
  }

  get situacao(): Locator {
    return this.page.locator('#loanStatus');
  }

  get novaConta(): Locator {
    return this.page.locator('#newAccountId');
  }

  get formulario(): Locator {
    return this.page.getByRole('button', { name: 'Apply Now' });
  }
}

export class AberturaDeContaPage extends Pagina {
  protected readonly caminho = 'openaccount.htm';
  protected readonly titulo = 'Open New Account';

  async abrirConta(tipo: 'CHECKING' | 'SAVINGS', origem: number): Promise<void> {
    await this.page.locator('#type').selectOption(tipo);
    await this.escolherConta(this.page.locator('#fromAccountId'), origem);
    await this.enviar(this.page.getByRole('button', { name: 'Open New Account' }));
  }

  get aberta(): Locator {
    return this.page.getByRole('heading', { name: 'Account Opened!' });
  }

  get novaConta(): Locator {
    return this.page.locator('#newAccountId');
  }
}

export class ExtratoPage extends Pagina {
  protected readonly caminho = 'activity.htm';
  protected readonly titulo = 'Account Details';

  async abrirDaConta(contaId: number): Promise<void> {
    await this.page.goto(`${this.urlDaPagina}?id=${contaId}`);
    await expect(this.page.getByRole('heading', { name: 'Account Activity' })).toBeVisible();
  }
}
