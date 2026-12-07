import { Given, Then, When } from '@cucumber/cucumber';
import { cadastrarCliente, contasDoCliente, dadosDeCadastro, idDoCliente, type DadosDeCadastro } from '../api/parabank';
import { emReais, exigirCentavos, type Valor } from '../dinheiro';
import { exigir } from '../suporte/exigir';
import { expect } from '../suporte/expect';
import type { Mundo } from '../suporte/mundo';

const CAMPO_DO_CADASTRO: Record<string, keyof DadosDeCadastro> = {
  nome: 'nome',
  sobrenome: 'sobrenome',
  endereço: 'endereco',
  cidade: 'cidade',
  estado: 'estado',
  CEP: 'cep',
  SSN: 'ssn',
  usuário: 'usuario',
  senha: 'senha',
  'confirmação da senha': 'confirmacao',
};

Given('que estou na página de cadastro', async function (this: Mundo) {
  await this.cadastro.abrir();
});

When('me cadastro com todos os dados preenchidos', async function (this: Mundo) {
  this.dadosDoCadastro = dadosDeCadastro();
  await this.cadastro.cadastrar(this.dadosDoCadastro);
});

When('me cadastro deixando em branco o campo {string}', async function (this: Mundo, campo: string) {
  this.dadosDoCadastro = { ...dadosDeCadastro(), [exigir(CAMPO_DO_CADASTRO, campo, 'campo do cadastro')]: '' };
  await this.cadastro.cadastrar(this.dadosDoCadastro);
});

When('me cadastro com a confirmação de senha {string}', async function (this: Mundo, confirmacao: string) {
  this.dadosDoCadastro = { ...dadosDeCadastro(), confirmacao };
  await this.cadastro.cadastrar(this.dadosDoCadastro);
});

Given('que já existe um cliente cadastrado', async function (this: Mundo) {
  this.outroCliente = await cadastrarCliente();
});

When('me cadastro com o mesmo usuário desse cliente', async function (this: Mundo) {
  this.dadosDoCadastro = dadosDeCadastro(this.outroCliente!.usuario);
  await this.cadastro.cadastrar(this.dadosDoCadastro);
});

Then('tenho uma única conta, corrente, com {dinheiro}', async function (this: Mundo, valor: Valor) {
  // Oráculo pela API: o cliente que acabou de ser criado, procurado pelo usuário digitado na tela.
  const { usuario, senha } = this.dadosDoCadastro!;
  const contas = await contasDoCliente(await idDoCliente(usuario, senha));
  expect(contas.map((c) => `${c.tipo} ${emReais(c.saldo)}`)).toEqual([`CHECKING ${emReais(exigirCentavos(valor))}`]);
});

Then('o cadastro não é concluído', async function (this: Mundo) {
  await expect(this.page.getByRole('heading', { name: 'Signing up is easy!' })).toBeVisible();
  await expect(this.cadastro.boasVindas).toBeHidden();
});

Given('que tenho cadastro no ParaBank', async function (this: Mundo) {
  this.cliente = await cadastrarCliente();
});

Given('que estou na página inicial', async function (this: Mundo) {
  await this.login.abrir();
});

When('entro com o meu usuário e a minha senha', async function (this: Mundo) {
  await this.login.abrir();
  await this.login.entrar(this.clienteAtual.usuario, this.clienteAtual.senha);
});

When('entro com o usuário {string} e a senha {string}', async function (this: Mundo, usuario: string, senha: string) {
  await this.login.entrar(usuario, senha);
});

Then('vejo a visão geral das minhas contas', async function (this: Mundo) {
  await this.visaoGeral.esperarCarregar();
  const [corrente] = await contasDoCliente(this.clienteAtual.id);
  await expect(this.page.getByRole('link', { name: String(corrente!.id), exact: true })).toBeVisible();
});

When('saio do banco', async function (this: Mundo) {
  await this.visaoGeral.sair();
});

Then('volto para a tela de login', async function (this: Mundo) {
  await expect(this.login.formulario).toBeVisible();
  await expect(this.page.getByRole('link', { name: 'Log Out' })).toBeHidden();
});
