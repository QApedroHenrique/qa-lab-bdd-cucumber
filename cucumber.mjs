// Configuração do Cucumber. Rode pelo `npm test` (base → Cucumber → verificador) ou `npm run cucumber`.
export default {
  paths: ['features/**/*.feature'],
  import: ['src/**/*.ts'],
  // Em série: com workers em paralelo, cadastros e aberturas simultâneos colidem no número da conta (BUG-15) e
  // cenários falhariam por causa de OUTRO cenário. Quando o BUG-15 for corrigido, volta para 4.
  parallel: 1,
  strict: true, // passo indefinido ou pendente reprova
  format: [
    'progress',
    'html:relatorio/index.html', // documentação viva, publicada no GitHub Pages
    'message:relatorio/mensagens.ndjson', // lido por scripts/verificar-resultado.mjs
  ],
  formatOptions: { snippetInterface: 'async-await' },
};
