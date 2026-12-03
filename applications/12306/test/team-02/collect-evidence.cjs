const fs = require('node:fs');
const path = require('node:path');
const report = JSON.parse(fs.readFileSync(path.join(__dirname, 'test-results/team-02-results.json'), 'utf8'));
const output = path.join(__dirname, 'assets');
fs.mkdirSync(output, { recursive: true });
const summary = [];
function visit(suites) {
  for (const suite of suites || []) {
    for (const spec of suite.specs || []) {
      const id = spec.title.match(/^(WB\d+|C\d+)/)?.[1];
      if (!id) continue;
      const result = spec.tests[0].results.at(-1);
      const apiAttachment = result.attachments.find(a => a.name === 'api');
      const coverageAttachment = result.attachments.find(a => a.name === 'backend-lines');
      const directory = apiAttachment ? path.dirname(apiAttachment.path) : null;
      const resultDirectory = directory ? path.dirname(directory) : null;
      const record = { id, title: spec.title, status: result.status, durationMs: result.duration,
        error: (result.error?.message || '').replace(/\x1b\[[0-9;]*m/g, '') };
      if (apiAttachment) fs.copyFileSync(apiAttachment.path, path.join(output, `${id}-api.json`));
      if (coverageAttachment) {
        fs.copyFileSync(coverageAttachment.path, path.join(output, `${id}-backend-lines.json`));
        const coverage = JSON.parse(fs.readFileSync(coverageAttachment.path, 'utf8'));
        record.backendLinesExecuted = Object.keys(coverage).map(Number).sort((a, b) => a - b);
      }
      if (resultDirectory && fs.existsSync(path.join(resultDirectory, 'final-state.png')))
        fs.copyFileSync(path.join(resultDirectory, 'final-state.png'), path.join(output, `${id}.png`));
      if (record.error) fs.writeFileSync(path.join(output, `${id}-error.txt`), record.error + '\n');
      summary.push(record);
    }
    visit(suite.suites);
  }
}
visit(report.suites);
const result = { revision: 'cfacdb1322043bbd3b34b90ac74ad65fef9595c7',
  stats: report.stats, cases: summary };
fs.writeFileSync(path.join(output, 'run-summary.json'), JSON.stringify(result, null, 2) + '\n');
console.log(`Saved ${summary.length} cases to ${output}`);
