/** Valor de uma tabela de tradução do Gherkin; falha com a lista do que existe, em vez de seguir com undefined. */
export function exigir<T>(tabela: Record<string, T>, chave: string, oQue: string): T {
  const valor = tabela[chave];
  if (valor === undefined) throw new Error(`${oQue} desconhecido: "${chave}" (conhecidos: ${Object.keys(tabela).join(', ')})`);
  return valor;
}
