/**
 * Dinheiro em centavos inteiros. Nada de somar `number` com casas decimais (0,1 + 0,2 ≠ 0,3).
 *
 * Dois formatos de entrada:
 * - o do Gherkin, em português: "US$ 1.234,56" (milhar com ponto, decimal com vírgula);
 * - o da API do ParaBank, em inglês: "1234.56".
 */

/** Valor escrito no cenário. `formulario` é o texto exato digitado na tela (en-US, sem milhar). */
export interface Valor {
  formulario: string;
  /** undefined quando o valor tem fração de centavo (ex.: 0,001): não existe em centavos. */
  centavos: number | undefined;
}

export function valorDoCenario(texto: string): Valor {
  const limpo = texto.replace(/^US\$\s*/, '').replace(/\./g, '');
  const [inteiro = '0', decimal = ''] = limpo.split(',');
  const formulario = decimal ? `${inteiro}.${decimal}` : inteiro;
  return { formulario, centavos: decimal.length <= 2 ? centavosDaApi(formulario) : undefined };
}

/** "515.5" / "-34.50" / "100" → centavos. Recusa mais de 2 casas: a API não deveria devolver isso. */
export function centavosDaApi(texto: string): number {
  const m = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(texto.trim());
  if (!m) throw new Error(`valor monetário inválido: "${texto}"`);
  const [, sinal, inteiro, decimal = ''] = m;
  const centavos = Number(inteiro) * 100 + Number(decimal.padEnd(2, '0'));
  return sinal ? -centavos : centavos;
}

/** Centavos → "US$ 1.234,56", para mensagens de erro legíveis no relatório. */
export function emReais(centavos: number): string {
  const sinal = centavos < 0 ? '-' : '';
  const abs = Math.abs(centavos);
  const inteiro = Math.floor(abs / 100).toLocaleString('pt-BR');
  return `US$ ${sinal}${inteiro},${String(abs % 100).padStart(2, '0')}`;
}

/** O valor do cenário em centavos; falha se ele tiver fração de centavo. */
export function exigirCentavos(valor: Valor): number {
  if (valor.centavos === undefined) throw new Error(`o valor ${valor.formulario} não tem representação em centavos`);
  return valor.centavos;
}
