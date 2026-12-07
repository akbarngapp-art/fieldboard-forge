const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../src/core');

test('parseCSV handles quotes and empty fields', () => {
  const { headers, records } = core.parseCSV('id,name,score\n1,"a, b",5\n2,c,\n');
  assert.deepStrictEqual(headers, ['id', 'name', 'score']);
  assert.strictEqual(records[0].name, 'a, b');
  assert.strictEqual(records[1].score, '');
});

test('spearman of identical rankings is exactly 1', () => {
  const pairs = [[1, 10], [2, 20], [3, 30], [4, 40], [5, 50], [6, 60]];
  const r = core.spearman(pairs);
  assert.strictEqual(r.rho, 1);
  assert.strictEqual(r.band, 'very strong');
});

test('spearman of reversed rankings is exactly -1', () => {
  const pairs = [[1, 60], [2, 50], [3, 40], [4, 30], [5, 20], [6, 10]];
  assert.strictEqual(core.spearman(pairs).rho, -1);
});

test('spearman handles ties with average ranks', () => {
  // x ranks: 1, 2.5, 2.5, 4, 5 against y ranks 1..5 -> rho = sqrt(0.95) ~ 0.9747
  const pairs = [[1, 1], [2, 2], [2, 3], [3, 4], [4, 5]];
  const r = core.spearman(pairs);
  assert.ok(Math.abs(r.rho - Math.sqrt(0.95)) < 1e-9, 'rho was ' + r.rho);
});

test('sample dataset: audit flags R07 incomplete and R11 straight-lining', () => {
  const csv = fs.readFileSync(path.join(__dirname, '..', '..', 'sample-data', 'field-survey-SYNTHETIC.csv'), 'utf8');
  const { records } = core.parseCSV(csv);
  const measures = ['access_score', 'experience_years', 'cost_score', 'outreach_contact', 'resource_access', 'support_availability', 'knowledge_score', 'satisfaction_score'];
  const a = core.analyzeSurvey(records, {
    idColumn: 'respondent_id',
    measureColumns: measures,
    factorColumns: measures.slice(0, -1),
    outcomeColumn: 'satisfaction_score'
  });
  assert.strictEqual(a.respondentCount, 20);
  const r07 = a.quality.find(q => q.id === 'R07');
  const r11 = a.quality.find(q => q.id === 'R11');
  assert.ok(r07.flags.some(f => f.startsWith('incomplete')), JSON.stringify(r07));
  assert.ok(r11.flags.some(f => f.includes('straight-lining')), JSON.stringify(r11));
  // cost and resources were the planted drivers: both must outrank noise factors on |rho|
  const rho = Object.fromEntries(a.correlations.map(c => [c.factor, c.rho]));
  assert.ok(Math.abs(rho.cost_score) > 0.4, 'price rho ' + rho.cost_score);
  const report = core.buildReport(a, { title: 'Test report', outcomeLabel: 'satisfaction_score' });
  assert.ok(report.includes('## Data quality audit'));
  assert.ok(report.includes('## Key findings'));
  const tasks = core.planFollowUps(a);
  assert.ok(tasks.length >= 3);
  assert.ok(tasks.some(t => t.summary.includes('R07')));
});
