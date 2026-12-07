import { Given, Then, When } from '@cucumber/cucumber';
import { abrirConta, ajustarSaldo, cadastrarCliente, conta, contasDoCliente, extrato, pedirEmprestimo, URL_BASE } from '../api/parabank';
import { emReais, exigirCentavos, type Valor } from '../dinheiro';
import { expect } from '../suporte/expect';
import type { Mundo } from '../suporte/mundo';

// ---------- Preparação: o cliente do cenário e as contas dele ----------

/** Cadastra o cliente (pelo formulário, por fora da tela) e entra no navegador com a sessão aberta pelo cadastro. */
async function novoClienteLogado(mundo: Mundo): Promise<number> {
  mundo.cliente = await cadastrarCliente();
  await mundo.contexto.addCookies([{ name: 'JSESSIONID', value: mundo.cliente.sessao, url: `${URL_BASE}/` }]);
  const [corrente] = await contasDoCliente(mundo.cliente.id);
  expect(corrente?.tipo, 'o cadastro deveria criar uma conta corrente').toBe('CHECKING');
  mundo.contas.set('conta corrente', corrente!.id);
  return corrente!.id;
}

Given('que sou cliente com {dinheiro} na conta corrente', async function (this: Mundo, valor: Valor) {
  const corrente = await novoClienteLogado(this);
  await ajustarSaldo(corrente, exigirCentavos(valor));
});

Given('que acabei de me cadastrar no ParaBank', async function (this: Mundo) {
  await novoClienteLogado(this);
});

Given('que tenho uma conta poupança com {dinheiro}', async function (this: Mundo, valor: Valor) {
  // Abrir conta tira US$ 100 da corrente: a corrente volta ao saldo que o cenário pediu.
  const corrente = this.conta('conta corrente');
  const saldoDaCorrente = (await conta(corrente)).saldo;
  const poupanca = await abrirConta(this.clienteAtual.id, 'SAVINGS', corrente);
  this.contas.set('conta poupança', poupanca);
  await ajustarSaldo(poupanca, exigirCentavos(valor));
  await ajustarSaldo(corrente, saldoDaCorrente);
});

Given('que a {conta} tem {dinheiro}', async function (this: Mundo, apelido: string, valor: Valor) {
  await ajustarSaldo(this.conta(apelido), exigirCentavos(valor));
});

Given('que recebi um empréstimo de {dinheiro} com entrada de {dinheiro}', async function (this: Mundo, valor: Valor, entrada: Valor) {
  const id = await pedirEmprestimo(this.clienteAtual.id, exigirCentavos(valor), exigirCentavos(entrada), this.conta('conta corrente'));
  this.contas.set('conta de empréstimo', id);
});

// ---------- Oráculo: saldos e extrato pela API, em centavos ----------

Then('a {conta} fica com {dinheiro}', async function (this: Mundo, apelido: string, valor: Valor) {
  const { saldo } = await conta(this.conta(apelido));
  expect(saldo, `saldo da ${apelido}: esperado ${emReais(exigirCentavos(valor))}, obtido ${emReais(saldo)}`).toBe(exigirCentavos(valor));
});

Then('os saldos das contas não mudam', async function (this: Mundo) {
  for (const [apelido, id] of this.contas) {
    const antes = this.saldosAntes.get(id);
    expect(antes, `o saldo da ${apelido} não foi fotografado antes da ação`).toBeDefined();
    const { saldo } = await conta(id);
    expect(saldo, `saldo da ${apelido}: era ${emReais(antes!)}, ficou ${emReais(saldo)}`).toBe(antes);
  }
});

Then('o saldo da {conta} é igual à soma do seu extrato', async function (this: Mundo, apelido: string) {
  const id = this.conta(apelido);
  const { saldo } = await conta(id);
  const lancamentos = await extrato(id);
  const soma = lancamentos.reduce((total, l) => total + (l.tipo === 'Credit' ? l.valor : -l.valor), 0);
  const resumo = lancamentos.map((l) => `${l.tipo} ${emReais(l.valor)} (${l.descricao})`).join('; ') || 'nenhum lançamento';
  expect(soma, `saldo ${emReais(saldo)}, mas o extrato soma ${emReais(soma)}: ${resumo}`).toBe(saldo);
});

Then('o extrato da {conta} tem um débito de {dinheiro}', async function (this: Mundo, apelido: string, valor: Valor) {
  const lancamentos = await extrato(this.conta(apelido));
  expect(lancamentos).toContainEqual(expect.objectContaining({ tipo: 'Debit', valor: exigirCentavos(valor) }));
});

// ---------- Tela ----------

Then('vejo a mensagem {string}', async function (this: Mundo, texto: string) {
  await expect(this.page.getByText(texto, { exact: true }).filter({ visible: true })).toBeVisible();
});

When('abro o extrato da {conta}', async function (this: Mundo, apelido: string) {
  await this.extrato.abrirDaConta(this.conta(apelido));
});

Then('a visão geral das minhas contas continua abrindo', async function (this: Mundo) {
  await this.visaoGeral.abrir();
  await expect(this.page.getByRole('link', { name: String(this.conta('conta corrente')), exact: true })).toBeVisible();
});
