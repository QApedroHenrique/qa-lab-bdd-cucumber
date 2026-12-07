import js from '@eslint/js';
import tseslint from 'typescript-eslint';

const nodeGlobais = { process: 'readonly', console: 'readonly', URL: 'readonly', URLSearchParams: 'readonly', fetch: 'readonly', Buffer: 'readonly', setTimeout: 'readonly' };

export default tseslint.config(
  { ignores: ['node_modules', '.ferramentas', 'relatorio'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['scripts/**/*.mjs', 'cucumber.mjs'],
    languageOptions: { globals: nodeGlobais },
  },
  {
    files: ['src/**/*.ts'],
    rules: {
      // Espera fixa e clique forçado escondem problema de sincronização: asserção web-first no lugar.
      'no-restricted-syntax': [
        'error',
        { selector: "CallExpression[callee.property.name='waitForTimeout']", message: 'Use asserção web-first (expect(...).toBe...), não espera fixa.' },
        { selector: "Property[key.name='force'][value.value=true]", message: 'force: true esconde o motivo de o elemento não estar clicável.' },
        { selector: "CallExpression[callee.property.name='locator'] > Literal[value=/^(\\.|\\/\\/|xpath=)/]", message: 'Nada de classe CSS ou XPath: getByRole/getByText ou o id/name do formulário.' },
      ],
    },
  },
  {
    // Passo de Gherkin não decide caminho: o cenário é que diz o que acontece. Sem if dentro de passo.
    files: ['src/passos/**/*.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        { selector: 'IfStatement', message: 'Sem if em passo: crie outro passo com a frase do caso.' },
        { selector: "CallExpression[callee.property.name='waitForTimeout']", message: 'Use asserção web-first, não espera fixa.' },
      ],
    },
  },
);
