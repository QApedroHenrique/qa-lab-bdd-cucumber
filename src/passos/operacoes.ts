import { Then, When } from '@cucumber/cucumber';
import { conta, pedirAberturaDeConta } from '../api/parabank';
import { exigirCentavos, type Valor } from '../dinheiro';
import type { Beneficiario } from '../paginas/OperacoesPage';
import { exigir } from '../suporte/exigir';
import { expect } from '../suporte/expect';
import type { Mundo } from '../suporte/mundo';

// "Quando tento ..." fotografa os saldos antes: a regra que vem depois é "os saldos das contas não mudam".
// "Quando faço ..." (o caminho válido) não precisa: o cenário afirma o saldo final exato.

// ---------- Transferência ----------

When('transfiro {dinheiro} da {conta} para a {conta}', async function (this: Mundo, valor: Valor, origem: string, destino: string) {
  await this.transferencia.abrir();
  await this.transferencia.transferir(valor.formulario, this.conta(origem), this.conta(destino));
});

When('tento transferir {dinheiro} da {conta} para a {conta}', async function (this: Mundo, valor: Valor, origem: string, destino: string) {
  await this.fotografarSaldos();
  await this.transferencia.abrir();
  await this.transferencia.transferir(valor.formulario, this.conta(origem), this.conta(destino));
});

When('tento transferir o valor digitado {string} da {conta} para a {conta}', async function (this: Mundo, digitado: string, origem: string, destino: string) {
  await this.fotografarSaldos();
  await this.transferencia.abrir();
  await this.transferencia.transferir(digitado, this.conta(origem), this.conta(destino));
});

Then('vejo a confirmação da transferência', async function (this: Mundo) {
  await expect(this.transferencia.concluida).toBeVisible();
});

Then('a transferência é recusada', async function (this: Mundo) {
  // A ação já esperou a tela terminar de reagir (Pagina.enviar): aqui "não aparece" é definitivo.
  await expect(this.transferencia.concluida, 'a tela confirmou uma transferência que deveria ser recusada').toBeHidden();
  await expect(this.transferencia.erroInterno, 'recusar com erro interno não é recusar').toBeHidden();
});

// ---------- Pagamento de contas ----------

function beneficiario(nome: string): Beneficiario {
  return { nome, endereco: 'Av. Brasil, 500', cidade: 'Campinas', estado: 'SP', cep: '13010-000', telefone: '19 3333-0000', conta: '98765', confirmacao: '98765' };
}

const CAMPO_DO_PAGAMENTO: Record<string, keyof Beneficiario | 'valor'> = {
  beneficiário: 'nome',
  endereço: 'endereco',
  cidade: 'cidade',
  estado: 'estado',
  CEP: 'cep',
  telefone: 'telefone',
  'conta do beneficiário': 'conta',
  'confirmação da conta': 'confirmacao',
  valor: 'valor',
};

When('pago {dinheiro} para {string} com a {conta}', async function (this: Mundo, valor: Valor, nome: string, origem: string) {
  await this.pagamento.abrir();
  await this.pagamento.pagar(beneficiario(nome), valor.formulario, this.conta(origem));
});

When('tento pagar {dinheiro} para {string} com a {conta}', async function (this: Mundo, valor: Valor, nome: string, origem: string) {
  await this.fotografarSaldos();
  await this.pagamento.abrir();
  await this.pagamento.pagar(beneficiario(nome), valor.formulario, this.conta(origem));
});

When('tento pagar {dinheiro} para {string} confirmando a conta do beneficiário com outro número', async function (this: Mundo, valor: Valor, nome: string) {
  await this.fotografarSaldos();
  await this.pagamento.abrir();
  await this.pagamento.pagar({ ...beneficiario(nome), confirmacao: '11111' }, valor.formulario, this.conta('conta corrente'));
});

When('tento pagar uma conta deixando em branco o campo {string}', async function (this: Mundo, campo: string) {
  await this.fotografarSaldos();
  const dados: Beneficiario & { valor: string } = { ...beneficiario('Companhia de Luz'), valor: '50.00' };
  const preenchido = { ...dados, [exigir(CAMPO_DO_PAGAMENTO, campo, 'campo do pagamento')]: '' };
  await this.pagamento.abrir();
  await this.pagamento.pagar(preenchido, preenchido.valor, this.conta('conta corrente'));
});

Then('vejo a confirmação do pagamento', async function (this: Mundo) {
  await expect(this.pagamento.concluido).toBeVisible();
});

Then('o pagamento é recusado', async function (this: Mundo) {
  await expect(this.pagamento.concluido, 'a tela confirmou um pagamento que deveria ser recusado').toBeHidden();
  await expect(this.pagamento.erroInterno, 'recusar com erro interno não é recusar').toBeHidden();
});

// ---------- Empréstimo ----------

const SITUACAO_DO_EMPRESTIMO: Record<string, string> = { aprovado: 'Approved', recusado: 'Denied' };

When('peço um empréstimo de {dinheiro} com entrada de {dinheiro} usando a {conta}', async function (this: Mundo, valor: Valor, entrada: Valor, origem: string) {
  await this.emprestimo.abrir();
  await this.emprestimo.pedir(valor.formulario, entrada.formulario, this.conta(origem));
});

When('tento pedir um empréstimo de {dinheiro} com entrada de {dinheiro} usando a {conta}', async function (this: Mundo, valor: Valor, entrada: Valor, origem: string) {
  await this.fotografarSaldos();
  await this.emprestimo.abrir();
  await this.emprestimo.pedir(valor.formulario, entrada.formulario, this.conta(origem));
});

When('tento pedir um empréstimo sem preencher o valor e a entrada', async function (this: Mundo) {
  await this.emprestimo.abrir();
  await this.emprestimo.pedir('', '', this.conta('conta corrente'));
});

Then('o pedido fica {string}', async function (this: Mundo, decisao: string) {
  await expect(this.emprestimo.processado).toBeVisible();
  await expect(this.emprestimo.situacao).toHaveText(exigir(SITUACAO_DO_EMPRESTIMO, decisao, 'decisão'));
});

Then('uma conta de empréstimo é criada com {dinheiro}', async function (this: Mundo, valor: Valor) {
  await expect(this.emprestimo.novaConta).toHaveText(/^\d+$/);
  const id = Number(await this.emprestimo.novaConta.textContent());
  this.contas.set('conta de empréstimo', id);
  const nova = await conta(id);
  expect([nova.tipo, nova.saldo]).toEqual(['LOAN', exigirCentavos(valor)]);
});

Then('o pedido não termina em erro interno', async function (this: Mundo) {
  await expect(this.emprestimo.erroInterno).toBeHidden();
  await expect(this.emprestimo.formulario, 'o formulário deveria continuar na tela para o cliente corrigir').toBeVisible();
});

// ---------- Abertura de conta ----------

const TIPO_DE_CONTA: Record<string, 'CHECKING' | 'SAVINGS'> = { corrente: 'CHECKING', poupança: 'SAVINGS' };

When('abro uma conta do tipo {string} usando a {conta}', async function (this: Mundo, tipo: string, origem: string) {
  await this.aberturaDeConta.abrir();
  await this.aberturaDeConta.abrirConta(exigir(TIPO_DE_CONTA, tipo, 'tipo de conta'), this.conta(origem));
  // O caminho válido termina com a conta aberta: guarda o número para os passos seguintes ("nova conta").
  await expect(this.aberturaDeConta.novaConta).toHaveText(/^\d+$/);
  this.contas.set('nova conta', Number(await this.aberturaDeConta.novaConta.textContent()));
});

When('tento abrir uma conta do tipo {string} usando a {conta}', async function (this: Mundo, tipo: string, origem: string) {
  await this.fotografarSaldos();
  await this.aberturaDeConta.abrir();
  await this.aberturaDeConta.abrirConta(exigir(TIPO_DE_CONTA, tipo, 'tipo de conta'), this.conta(origem));
});

Then('vejo a confirmação de conta aberta', async function (this: Mundo) {
  await expect(this.aberturaDeConta.aberta).toBeVisible();
});

// Concorrência: vários pedidos no mesmo instante, pela API (uma pessoa na tela não consegue fazer isso).
When('{int} aberturas de conta são pedidas ao mesmo tempo usando a {conta}', async function (this: Mundo, quantidade: number, origem: string) {
  const id = this.conta(origem);
  this.aberturasSimultaneas = await Promise.all(
    Array.from({ length: quantidade }, () => pedirAberturaDeConta(this.clienteAtual.id, 'SAVINGS', id)),
  );
});

Then('todas as aberturas são concluídas', async function (this: Mundo) {
  const status = this.aberturasSimultaneas.map((r) => r.status);
  expect(status, `${status.filter((s) => s !== 200).length} de ${status.length} aberturas falharam`).toEqual(status.map(() => 200));
});

Then('cada conta aberta tem um número diferente', async function (this: Mundo) {
  const numeros = this.aberturasSimultaneas.map((r) => r.id);
  expect(new Set(numeros).size).toBe(numeros.length);
});

Then('a nova conta é do tipo {string} com {dinheiro}', async function (this: Mundo, tipo: string, valor: Valor) {
  const nova = await conta(this.conta('nova conta'));
  expect([nova.tipo, nova.saldo]).toEqual([exigir(TIPO_DE_CONTA, tipo, 'tipo de conta'), exigirCentavos(valor)]);
});

Then('a abertura da conta é recusada', async function (this: Mundo) {
  await expect(this.aberturaDeConta.aberta, 'a tela abriu uma conta que deveria ser recusada').toBeHidden();
  await expect(this.aberturaDeConta.erroInterno, 'recusar com erro interno não é recusar').toBeHidden();
});
