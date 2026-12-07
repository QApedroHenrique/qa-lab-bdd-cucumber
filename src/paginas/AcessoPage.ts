import type { Locator } from '@playwright/test';
import { expect } from '../suporte/expect';
import type { DadosDeCadastro } from '../api/parabank';
import { Pagina } from './Pagina';

/** Cadastro ("Register") e login, que ficam na coluna da esquerda de qualquer página sem sessão. */
export class CadastroPage extends Pagina {
  protected readonly caminho = 'register.htm';
  protected readonly titulo = 'Signing up is easy!';

  async cadastrar(dados: DadosDeCadastro): Promise<void> {
    const campos: Record<string, string> = {
      'customer.firstName': dados.nome,
      'customer.lastName': dados.sobrenome,
      'customer.address.street': dados.endereco,
      'customer.address.city': dados.cidade,
      'customer.address.state': dados.estado,
      'customer.address.zipCode': dados.cep,
      'customer.phoneNumber': dados.telefone,
      'customer.ssn': dados.ssn,
      'customer.username': dados.usuario,
      'customer.password': dados.senha,
      repeatedPassword: dados.confirmacao,
    };
    for (const [nome, valor] of Object.entries(campos)) {
      await this.page.locator(`[name="${nome}"]`).fill(valor);
    }
    await this.page.getByRole('button', { name: 'Register' }).click();
  }

  get boasVindas(): Locator {
    return this.page.getByText('Your account was created successfully. You are now logged in.');
  }
}

export class LoginPage extends Pagina {
  protected readonly caminho = 'index.htm';
  protected readonly titulo = 'Customer Login';

  async entrar(usuario: string, senha: string): Promise<void> {
    await this.page.locator('[name="username"]').fill(usuario);
    await this.page.locator('[name="password"]').fill(senha);
    await this.page.getByRole('button', { name: 'Log In' }).click();
  }

  get formulario(): Locator {
    return this.page.getByRole('button', { name: 'Log In' });
  }
}

export class VisaoGeralPage extends Pagina {
  protected readonly caminho = 'overview.htm';
  protected readonly titulo = 'Accounts Overview';

  async esperarCarregar(): Promise<void> {
    await expect(this.page.getByRole('heading', { name: this.titulo })).toBeVisible();
  }

  async sair(): Promise<void> {
    await this.page.getByRole('link', { name: 'Log Out' }).click();
  }
}
