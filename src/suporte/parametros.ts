import { defineParameterType } from '@cucumber/cucumber';
import { valorDoCenario } from '../dinheiro';

// "US$ 1.234,56", "US$ -30,00", "US$ 0,001": valor como o leitor brasileiro escreve dólar.
defineParameterType({
  name: 'dinheiro',
  regexp: /US\$ -?\d{1,3}(?:\.\d{3})*(?:,\d+)?/,
  transformer: valorDoCenario,
});

// As contas que um cenário pode citar pelo nome.
defineParameterType({
  name: 'conta',
  regexp: /conta corrente|conta poupança|conta de empréstimo|nova conta/,
  transformer: (texto: string) => texto,
});
