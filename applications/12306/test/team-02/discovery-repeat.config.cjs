const path = require('node:path');
const config = require('./discovery.config.cjs');
module.exports = {
  ...config,
  grep: /D01 |D02 /,
  outputDir: path.resolve(__dirname, '../../../../.local-runtime/discovery/repeat'),
  reporter: [['list'], ['json', { outputFile: path.resolve(__dirname, '../../../../.local-runtime/discovery/repeat-results.json') }]],
};
