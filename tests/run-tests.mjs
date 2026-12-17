import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { contrastRatio, findClosestPassingHex } from '../bin/contrast-fix.mjs';
import { csvEscape, mapAxeReport, toJiraCsv, toRemediationCsv } from '../bin/wcag-eaa-mapper.mjs';
import { assessEaaScope } from '../bin/eaa-scope-check.mjs';

// 1. W3C Contrast ratio accuracy
const blackWhite = contrastRatio('#000000', '#FFFFFF');
assert.ok(Math.abs(blackWhite - 21) < 0.01, `Expected 21:1, got ${blackWhite}`);

const lowContrast = contrastRatio('#94a3b8', '#ffffff');
assert.ok(lowContrast < 4.5, `Expected #94a3b8 on #ffffff to fail AA, got ${lowContrast}`);

const fixed = findClosestPassingHex('#94a3b8', '#ffffff', 4.5);
assert.equal(fixed.changed, true);
assert.ok(fixed.ratio >= 4.5, `Expected fixed ratio >= 4.5, got ${fixed.ratio}`);

// 2. axe-core WCAG 2.2 + EN 301 549 mapper
const sample = JSON.parse(fs.readFileSync(new URL('../samples/sample-axe-results.json', import.meta.url), 'utf8'));
const mapped = mapAxeReport(sample);
assert.equal(mapped.totalFindings, 4);
assert.ok(mapped.score < 100 && mapped.score >= 0);
assert.equal(mapped.findings[0].en301549, '9.1.4.3');
assert.equal(mapped.findings[1].adaHighRisk, 'YES');

// 3. CSV formula injection neutralization
assert.equal(csvEscape('=SUM(A1:A2)'), "'=SUM(A1:A2)");
const remCsv = toRemediationCsv(mapped);
assert.ok(remCsv.includes('EN 301 549 (EAA) Clause'));
const jiraCsv = toJiraCsv(mapped);
assert.ok(jiraCsv.includes('wcag-2.2 eaa-en301549'));

// 4. End-to-end CLI runs (Node + Python)
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wcag-eaa-kit-'));
const csvOut = path.join(tmpDir, 'rem.csv');
const jiraOut = path.join(tmpDir, 'jira.csv');

const nodeOut = execFileSync('node', [
  'bin/wcag-eaa-mapper.mjs',
  'samples/sample-axe-results.json',
  '--csv', csvOut,
  '--jira', jiraOut,
], { encoding: 'utf8' });
assert.ok(nodeOut.includes('Accessibility Health Score'));
assert.ok(fs.existsSync(csvOut) && fs.existsSync(jiraOut));

const pyOut = execFileSync('python3', [
  'python/contrast_checker.py',
  '--fg', '#1e293b',
  '--bg', '#ffffff',
  '--fail-on-error',
], { encoding: 'utf8' });
assert.ok(pyOut.includes('[PASS]'));

// 5. EU EAA / BFSG scope & risk CLI
const deHigh = assessEaaScope({
  market: 'eu_de',
  sector: 'ecommerce',
  size: 'smb_enterprise',
  posture: 'overlay_only',
  statement: 'no',
});
assert.equal(deHigh.riskLevel, 'HIGH');
assert.ok(deHigh.fineRef.includes('€100,000'));
assert.ok(deHigh.flags.some((f) => f.includes('Overlay Widget Warning')));

const frMicro = assessEaaScope({
  market: 'eu_fr',
  sector: 'ecommerce',
  size: 'micro',
  posture: 'full_qa',
  statement: 'yes',
});
assert.equal(frMicro.riskLevel, 'LOW_BASELINE');
assert.ok(frMicro.scopeHeadline.includes('Microenterprise'));

const scopeCliOut = execFileSync('node', [
  'bin/eaa-scope-check.mjs',
  '--market', 'eu_de',
  '--sector', 'ecommerce',
  '--size', 'smb_enterprise',
  '--posture', 'none',
  '--statement', 'no',
  '--markdown',
], { encoding: 'utf8' });
assert.ok(scopeCliOut.includes('EU EAA & WCAG 2.2 AA Scope Brief'));
assert.ok(scopeCliOut.includes('not legal advice'));

fs.rmSync(tmpDir, { recursive: true, force: true });
console.log('ALL TESTS PASSED (wcag-eaa-accessibility-audit-kit)');
