#!/usr/bin/env node
/**
 * WCAG 2.2 AA & EU EAA (EN 301 549) axe-core Audit Mapper (Zero Dependencies)
 *
 * Maps standard axe-core violation JSON reports to:
 *  - WCAG 2.2 Success Criteria
 *  - EU European Accessibility Act (EN 301 549 v3.2.1) Clause IDs
 *  - POUR Principles (Perceivable / Operable / Understandable / Robust)
 *  - ADA Title III High-Frequency Lawsuit Trigger Flags
 *  - 0-100 Accessibility Health Score & A-F Grade
 *  - Excel-safe Remediation CSV & Jira Bulk Import CSV (formula-injection protected)
 *
 * Usage:
 *   node bin/wcag-eaa-mapper.mjs samples/sample-axe-results.json
 *   node bin/wcag-eaa-mapper.mjs samples/sample-axe-results.json --csv out/remediation.csv
 *   node bin/wcag-eaa-mapper.mjs samples/sample-axe-results.json --jira out/jira-import.csv
 */

import fs from 'node:fs';
import path from 'node:path';

export const WCAG_EAA_RULES = {
  'color-contrast': {
    wcag: '1.4.3 Contrast (Minimum) (AA)',
    en301549: '9.1.4.3',
    pour: 'Perceivable',
    adaHighRisk: true,
    fixHint: 'Increase text/background contrast to at least 4.5:1 (3.0:1 for >= 18pt or 14pt bold text).',
  },
  'image-alt': {
    wcag: '1.1.1 Non-text Content (A)',
    en301549: '9.1.1.1',
    pour: 'Perceivable',
    adaHighRisk: true,
    fixHint: 'Provide a concise alt attribute describing the image purpose, or alt="" if purely decorative.',
  },
  'label': {
    wcag: '1.3.1 Info and Relationships / 3.3.2 Labels (A)',
    en301549: '9.1.3.1 / 9.3.3.2',
    pour: 'Understandable',
    adaHighRisk: true,
    fixHint: 'Associate every form control with a visible <label for="..."> or explicit aria-label.',
  },
  'button-name': {
    wcag: '4.1.2 Name, Role, Value (A)',
    en301549: '9.4.1.2',
    pour: 'Robust',
    adaHighRisk: true,
    fixHint: 'Ensure icon-only buttons expose a clear accessible name via visible text or aria-label.',
  },
  'link-name': {
    wcag: '2.4.4 Link Purpose (In Context) (A)',
    en301549: '9.2.4.4',
    pour: 'Operable',
    adaHighRisk: true,
    fixHint: 'Add descriptive link text or aria-label so screen reader users understand the destination.',
  },
  'target-size': {
    wcag: '2.5.8 Target Size (Minimum) (WCAG 2.2 AA)',
    en301549: '9.2.5.8 (WCAG 2.2 alignment)',
    pour: 'Operable',
    adaHighRisk: false,
    fixHint: 'Ensure interactive pointer targets are at least 24x24 CSS px or maintain adequate spacing.',
  },
  'document-title': {
    wcag: '2.4.2 Page Titled (A)',
    en301549: '9.2.4.2',
    pour: 'Operable',
    adaHighRisk: false,
    fixHint: 'Add a unique, descriptive <title> element for every page view.',
  },
  'html-has-lang': {
    wcag: '3.1.1 Language of Page (A)',
    en301549: '9.3.1.1',
    pour: 'Understandable',
    adaHighRisk: false,
    fixHint: 'Declare the primary document language on the root element, e.g. <html lang="en">.',
  },
  'heading-order': {
    wcag: '1.3.1 Info and Relationships (A)',
    en301549: '9.1.3.1',
    pour: 'Perceivable',
    adaHighRisk: false,
    fixHint: 'Use sequential heading levels (h1 -> h2 -> h3) without skipping hierarchy levels.',
  },
  'focus-order-semantics': {
    wcag: '2.4.3 Focus Order (A)',
    en301549: '9.2.4.3',
    pour: 'Operable',
    adaHighRisk: true,
    fixHint: 'Use native interactive elements (<button>, <a href>) and preserve logical keyboard tab order.',
  },
  'aria-required-attr': {
    wcag: '4.1.2 Name, Role, Value (A)',
    en301549: '9.4.1.2',
    pour: 'Robust',
    adaHighRisk: true,
    fixHint: 'Include all required ARIA attributes for custom widget roles or switch to native HTML elements.',
  },
};

const IMPACT_WEIGHTS = {
  critical: 12,
  serious: 7,
  moderate: 3,
  minor: 1,
};

export function csvEscape(value) {
  let str = String(value ?? '');
  // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function mapAxeReport(report) {
  const url = report.url || 'unknown';
  const violations = Array.isArray(report.violations) ? report.violations : [];
  const findings = [];
  let penalty = 0;

  for (const v of violations) {
    const impact = (v.impact || 'moderate').toLowerCase();
    const meta = WCAG_EAA_RULES[v.id] || {
      wcag: (v.tags || []).filter((t) => t.startsWith('wcag')).join(', ') || 'WCAG 2.2 AA',
      en301549: 'EN 301 549 Clause 9 (Web)',
      pour: 'Robust',
      adaHighRisk: impact === 'critical' || impact === 'serious',
      fixHint: v.help || 'Review element semantics and WCAG 2.2 success criterion.',
    };
    const nodes = Array.isArray(v.nodes) && v.nodes.length > 0 ? v.nodes : [{ target: ['document'], html: '' }];
    penalty += (IMPACT_WEIGHTS[impact] || 3) * Math.min(nodes.length, 5);

    for (const node of nodes) {
      findings.push({
        url,
        ruleId: v.id,
        impact,
        wcag: meta.wcag,
        en301549: meta.en301549,
        pour: meta.pour,
        adaHighRisk: meta.adaHighRisk ? 'YES' : 'NO',
        selector: Array.isArray(node.target) ? node.target.join(' ') : String(node.target || ''),
        summary: v.help || v.description || v.id,
        fixHint: meta.fixHint,
        htmlSnippet: String(node.html || '').slice(0, 180),
        helpUrl: v.helpUrl || '',
      });
    }
  }

  const score = Math.max(0, Math.min(100, 100 - penalty));
  const grade = score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : score >= 60 ? 'D' : 'F';

  return { url, score, grade, totalFindings: findings.length, findings };
}

export function toRemediationCsv(mapped) {
  const headers = [
    'Page URL',
    'Rule ID',
    'Impact',
    'WCAG 2.2 Criterion',
    'EN 301 549 (EAA) Clause',
    'POUR Principle',
    'ADA High-Risk Trigger',
    'CSS Selector',
    'Issue Summary',
    'Recommended Fix',
    'HTML Snippet',
    'Reference URL',
  ];
  const rows = [headers.map(csvEscape).join(',')];
  for (const f of mapped.findings) {
    rows.push(
      [
        f.url,
        f.ruleId,
        f.impact,
        f.wcag,
        f.en301549,
        f.pour,
        f.adaHighRisk,
        f.selector,
        f.summary,
        f.fixHint,
        f.htmlSnippet,
        f.helpUrl,
      ].map(csvEscape).join(',')
    );
  }
  return '\uFEFF' + rows.join('\n') + '\n';
}

export function toJiraCsv(mapped) {
  const headers = ['Summary', 'Issue Type', 'Priority', 'Labels', 'Description'];
  const priorityMap = { critical: 'Highest', serious: 'High', moderate: 'Medium', minor: 'Low' };
  const rows = [headers.map(csvEscape).join(',')];
  for (const f of mapped.findings) {
    const title = `[A11y][${f.impact.toUpperCase()}] ${f.summary} (${f.ruleId})`;
    const labels = `accessibility wcag-2.2 eaa-en301549 ${f.pour.toLowerCase()}`;
    const desc = [
      `Page: ${f.url}`,
      `Selector: ${f.selector}`,
      `WCAG 2.2: ${f.wcag}`,
      `EU EAA / EN 301 549: ${f.en301549}`,
      `ADA High-Risk Trigger: ${f.adaHighRisk}`,
      `Recommended Fix: ${f.fixHint}`,
      f.htmlSnippet ? `Snippet: ${f.htmlSnippet}` : '',
      f.helpUrl ? `Reference: ${f.helpUrl}` : '',
    ].filter(Boolean).join('\n');
    rows.push([title, 'Bug', priorityMap[f.impact] || 'Medium', labels, desc].map(csvEscape).join(','));
  }
  return '\uFEFF' + rows.join('\n') + '\n';
}

function runCli() {
  const argv = process.argv.slice(2);
  if (argv.length === 0 || argv.includes('--help') || argv.includes('-h')) {
    console.log(`WCAG 2.2 AA & EU EAA (EN 301 549) axe-core Mapper

Usage:
  node bin/wcag-eaa-mapper.mjs <axe-results.json> [--csv out.csv] [--jira jira.csv]`);
    process.exit(0);
  }

  const inputPath = argv[0];
  let csvOut = null;
  let jiraOut = null;
  for (let i = 1; i < argv.length; i += 1) {
    if (argv[i] === '--csv') csvOut = argv[++i];
    else if (argv[i] === '--jira') jiraOut = argv[++i];
  }

  const raw = JSON.parse(fs.readFileSync(path.resolve(inputPath), 'utf8'));
  const mapped = mapAxeReport(raw);

  console.log(`URL: ${mapped.url}`);
  console.log(`Accessibility Health Score: ${mapped.score}/100 (Grade ${mapped.grade})`);
  console.log(`Mapped Findings: ${mapped.totalFindings}`);
  for (const f of mapped.findings) {
    console.log(
      ` - [${f.impact.toUpperCase()}] ${f.ruleId} | ${f.wcag} | EN 301 549 ${f.en301549} | ADA Risk: ${f.adaHighRisk} | ${f.selector}`
    );
  }

  if (csvOut) {
    fs.mkdirSync(path.dirname(path.resolve(csvOut)), { recursive: true });
    fs.writeFileSync(path.resolve(csvOut), toRemediationCsv(mapped), 'utf8');
    console.log(`Wrote Remediation CSV -> ${csvOut}`);
  }
  if (jiraOut) {
    fs.mkdirSync(path.dirname(path.resolve(jiraOut)), { recursive: true });
    fs.writeFileSync(path.resolve(jiraOut), toJiraCsv(mapped), 'utf8');
    console.log(`Wrote Jira Bulk Import CSV -> ${jiraOut}`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runCli();
}
