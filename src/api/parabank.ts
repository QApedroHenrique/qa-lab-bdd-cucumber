/**
 * Acesso ao ParaBank por fora da tela. Dois papéis:
 * - ORÁCULO: saldo e extrato lidos pela API REST, para conferir o que a tela fez sem confiar na própria tela;
 * - PREPARAÇÃO: cadastrar o cliente do cenário e deixar cada conta com o saldo que o Gherkin pede.
 *
 * Valores monetários chegam da API como número JSON (515.50). JSON.parse viraria 515.5 em ponto flutuante: aqui eles
 * são lidos como TEXTO e convertidos para centavos inteiros.
 */
import { centavosDaApi } from '../dinheiro';

export const URL_BASE = process.env.PARABANK_URL ?? 'http://127.0.0.1:8080/parabank';
const REST = `${URL_BASE}/services/bank`;

export type TipoDeConta = 'CHECKING' | 'SAVINGS' | 'LOAN';
const CODIGO_DO_TIPO: Record<TipoDeConta, number> = { CHECKING: 0, SAVINGS: 1, LOAN: 2 };

export interface Conta {
  id: number;
  tipo: TipoDeConta;
  saldo: number; // centavos
}

export interface Lancamento {
  tipo: 'Credit' | 'Debit';
  valor: number; // centavos
  descricao: string;
}

export interface Cliente {
  usuario: string;
  senha: string;
  id: number;
  /** Cookie da sessão aberta pelo cadastro: o navegador entra logado sem repetir o login pela tela. */
  sessao: string;
}

async function chamar(metodo: 'GET' | 'POST', caminho: string): Promise<string> {
  const resposta = await fetch(`${REST}${caminho}`, { method: metodo, headers: { Accept: 'application/json' } });
  const corpo = await resposta.text();
  if (!resposta.ok) {
    const titulo = /<title>([^<]+)/.exec(corpo)?.[1] ?? corpo.slice(0, 200);
    throw new Error(`API ${metodo} ${caminho} respondeu ${resposta.status}: ${titulo}`);
  }
  return corpo;
}

/** JSON com os campos monetários preservados como texto. */
function lerJson<T>(texto: string): T {
  return JSON.parse(texto.replace(/"(balance|amount)":(-?\d+(?:\.\d+)?)/g, '"$1":"$2"')) as T;
}

interface ContaDaApi { id: number; type: TipoDeConta; balance: string }
interface LancamentoDaApi { type: 'Credit' | 'Debit'; amount: string; description: string }

const paraConta = (c: ContaDaApi): Conta => ({ id: c.id, tipo: c.type, saldo: centavosDaApi(c.balance) });

export async function conta(id: number): Promise<Conta> {
  return paraConta(lerJson<ContaDaApi>(await chamar('GET', `/accounts/${id}`)));
}

export async function contasDoCliente(clienteId: number): Promise<Conta[]> {
  return lerJson<ContaDaApi[]>(await chamar('GET', `/customers/${clienteId}/accounts`)).map(paraConta);
}

export async function extrato(contaId: number): Promise<Lancamento[]> {
  return lerJson<LancamentoDaApi[]>(await chamar('GET', `/accounts/${contaId}/transactions`)).map((t) => ({
    tipo: t.type,
    valor: centavosDaApi(t.amount),
    descricao: t.description,
  }));
}

const reais = (centavos: number) => (centavos / 100).toFixed(2);

/** Deixa a conta com exatamente `centavos` de saldo, por depósito ou saque. */
export async function ajustarSaldo(contaId: number, centavos: number): Promise<void> {
  const diferenca = centavos - (await conta(contaId)).saldo;
  if (diferenca > 0) await chamar('POST', `/deposit?accountId=${contaId}&amount=${reais(diferenca)}`);
  if (diferenca < 0) await chamar('POST', `/withdraw?accountId=${contaId}&amount=${reais(-diferenca)}`);
}

export async function abrirConta(clienteId: number, tipo: TipoDeConta, origemId: number): Promise<number> {
  const corpo = await chamar('POST', `/createAccount?customerId=${clienteId}&newAccountType=${CODIGO_DO_TIPO[tipo]}&fromAccountId=${origemId}`);
  return lerJson<ContaDaApi>(corpo).id;
}

/** Pede abertura de conta e devolve a resposta crua (status e número), sem falhar: para o cenário de concorrência. */
export async function pedirAberturaDeConta(clienteId: number, tipo: TipoDeConta, origemId: number): Promise<{ status: number; id?: number }> {
  const resposta = await fetch(`${REST}/createAccount?customerId=${clienteId}&newAccountType=${CODIGO_DO_TIPO[tipo]}&fromAccountId=${origemId}`, {
    method: 'POST',
    headers: { Accept: 'application/json' },
  });
  const corpo = await resposta.text();
  return resposta.ok ? { status: resposta.status, id: lerJson<ContaDaApi>(corpo).id } : { status: resposta.status };
}

/** Pede um empréstimo pela API (preparação). Devolve a conta de empréstimo criada; falha se não for aprovado. */
export async function pedirEmprestimo(clienteId: number, centavos: number, entrada: number, origemId: number): Promise<number> {
  const corpo = await chamar('POST', `/requestLoan?customerId=${clienteId}&amount=${reais(centavos)}&downPayment=${reais(entrada)}&fromAccountId=${origemId}`);
  const resposta = JSON.parse(corpo) as { approved: boolean; accountId: number; message?: string };
  if (!resposta.approved) throw new Error(`empréstimo da preparação recusado: ${resposta.message}`);
  return resposta.accountId;
}

let sequencia = 0;
/** Usuário único entre workers e execuções: worker + horário + contador. */
export function novoUsuario(): string {
  const worker = process.env.CUCUMBER_WORKER_ID ?? '0';
  return `qa${worker}${Date.now().toString(36)}${(sequencia++).toString(36)}`;
}

export interface DadosDeCadastro {
  nome: string;
  sobrenome: string;
  endereco: string;
  cidade: string;
  estado: string;
  cep: string;
  telefone: string;
  ssn: string;
  usuario: string;
  senha: string;
  confirmacao: string;
}

export function dadosDeCadastro(usuario = novoUsuario()): DadosDeCadastro {
  return {
    nome: 'Ana', sobrenome: 'Souza', endereco: 'Rua das Flores, 10', cidade: 'Campinas', estado: 'SP', cep: '13010-000',
    telefone: '19 99999-0000', ssn: '123-45-6789', usuario, senha: 'Senha#123', confirmacao: 'Senha#123',
  };
}

/** Cadastra pelo mesmo formulário da tela (o ParaBank não tem cadastro pela API) e devolve a sessão aberta. */
export async function cadastrarCliente(): Promise<Cliente> {
  const dados = dadosDeCadastro();
  const pagina = await fetch(`${URL_BASE}/register.htm`);
  const sessao = /JSESSIONID=[^;]+/.exec(pagina.headers.get('set-cookie') ?? '')?.[0];
  if (!sessao) throw new Error('o ParaBank não abriu sessão no cadastro');
  const formulario = new URLSearchParams({
    'customer.firstName': dados.nome, 'customer.lastName': dados.sobrenome,
    'customer.address.street': dados.endereco, 'customer.address.city': dados.cidade,
    'customer.address.state': dados.estado, 'customer.address.zipCode': dados.cep,
    'customer.phoneNumber': dados.telefone, 'customer.ssn': dados.ssn,
    'customer.username': dados.usuario, 'customer.password': dados.senha, repeatedPassword: dados.confirmacao,
  });
  const resposta = await fetch(`${URL_BASE}/register.htm`, { method: 'POST', body: formulario, headers: { cookie: sessao } });
  if (!(await resposta.text()).includes('Your account was created successfully')) {
    throw new Error(`o cadastro do cliente ${dados.usuario} falhou`);
  }
  const id = await idDoCliente(dados.usuario, dados.senha);
  return { usuario: dados.usuario, senha: dados.senha, id, sessao: sessao.split('=')[1] ?? '' };
}

/** Id do cliente dono do usuário e senha (falha se o login não existir). */
export async function idDoCliente(usuario: string, senha: string): Promise<number> {
  return lerJson<{ id: number }>(await chamar('GET', `/login/${encodeURIComponent(usuario)}/${encodeURIComponent(senha)}`)).id;
}
