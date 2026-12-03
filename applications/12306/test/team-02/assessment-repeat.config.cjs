const path = require('node:path');
const config = require('./assessment.config.cjs');
module.exports = {
  ...config,
  grep: /WB01 |WB02 |WB04 |WB06 |WB07 |WB11 /,
  outputDir: path.resolve(__dirname, '../../../../.local-runtime/assessment/repeat'),
  reporter: [['list'], ['json', { outputFile: path.resolve(__dirname, '../../../../.local-runtime/assessment/repeat-results.json') }]],
};
