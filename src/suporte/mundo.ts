import { World, setWorldConstructor, type IWorldOptions } from '@cucumber/cucumber';
import type { BrowserContext, Page } from '@playwright/test';
import { conta, type Cliente, type DadosDeCadastro } from '../api/parabank';
import { CadastroPage, LoginPage, VisaoGeralPage } from '../paginas/AcessoPage';
import { AberturaDeContaPage, EmprestimoPage, ExtratoPage, PagamentoPage, TransferenciaPage } from '../paginas/OperacoesPage';

/**
 * Estado de UM cenário. O Cucumber cria um World novo por cenário: nada passa de um cenário para outro.
 */
export class Mundo extends World {
  contexto!: BrowserContext;
  page!: Page;

  /** O cliente criado pelo cenário (cada cenário tem o seu). */
  cliente?: Cliente;
  /** Apelido do Gherkin ("conta corrente", "conta poupança"…) → número da conta no ParaBank. */
  readonly contas = new Map<string, number>();
  /** Saldos (centavos) fotografados antes da ação, para afirmar "os saldos não mudam". */
  readonly saldosAntes = new Map<number, number>();
  /** Dados digitados no cadastro pela tela (cenários de acesso). */
  dadosDoCadastro?: DadosDeCadastro;
  /** Outro cliente que o cenário precisa que exista (ex.: usuário repetido). */
  outroCliente?: Cliente;
  /** Respostas dos pedidos de abertura feitos ao mesmo tempo (cenário de concorrência). */
  aberturasSimultaneas: { status: number; id?: number }[] = [];

  constructor(opcoes: IWorldOptions) {
    super(opcoes);
  }

  get cadastro() { return new CadastroPage(this.page); }
  get login() { return new LoginPage(this.page); }
  get visaoGeral() { return new VisaoGeralPage(this.page); }
  get transferencia() { return new TransferenciaPage(this.page); }
  get pagamento() { return new PagamentoPage(this.page); }
  get emprestimo() { return new EmprestimoPage(this.page); }
  get aberturaDeConta() { return new AberturaDeContaPage(this.page); }
  get extrato() { return new ExtratoPage(this.page); }

  get clienteAtual(): Cliente {
    if (!this.cliente) throw new Error('o cenário não criou um cliente (falta o passo "Dado que sou cliente...")');
    return this.cliente;
  }

  conta(apelido: string): number {
    const id = this.contas.get(apelido);
    if (id === undefined) throw new Error(`o cenário não tem "${apelido}" (tem: ${[...this.contas.keys()].join(', ')})`);
    return id;
  }

  /** Fotografa o saldo de todas as contas do cenário, antes da ação que o cenário testa. */
  async fotografarSaldos(): Promise<void> {
    for (const id of this.contas.values()) this.saldosAntes.set(id, (await conta(id)).saldo);
  }
}

setWorldConstructor(Mundo);
