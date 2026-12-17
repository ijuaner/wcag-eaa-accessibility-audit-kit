#!/usr/bin/env node
/**
 * Zero-dependency EU EAA (Directive (EU) 2019/882) & German BFSG Scope / Priority CLI
 * Operational planning helper only (not legal advice). 100% local, zero network calls.
 *
 * Usage:
 *   node bin/eaa-scope-check.mjs --market eu_de --sector ecommerce --size smb_enterprise --posture none --statement no
 *   node bin/eaa-scope-check.mjs --market eu_fr --sector ecommerce --size micro --posture full_qa --statement yes --markdown
 */

const MARKET_META = {
  eu_de: {
    label: 'Germany / DACH (BFSG)',
    authority: 'MLBF (Marktüberwachungsstelle der Länder für die Barrierefreiheit)',
    fineRef: 'Up to €100,000 administrative fine under § 37 BFSG (up to €10,000 for missing accessibility statement/info).',
    standard: 'WCAG 2.2 AA · EN 301 549 · German BFSG / BFSGV',
  },
  eu_fr: {
    label: 'France (EAA & RGAA)',
    authority: 'DGCCRF & Arcom',
    fineRef: 'Administrative sanctions under French transposition of Directive (EU) 2019/882 (up to €7,500 per non-compliant service; RGAA Art. 47 up to €50,000).',
    standard: 'WCAG 2.2 AA · EN 301 549 · RGAA 4.1',
  },
  eu_other: {
    label: 'Other EU Member States (EAA)',
    authority: 'National EU Market Surveillance Authorities (Directive (EU) 2019/882 Art. 30)',
    fineRef: 'Member-state penalties (e.g. Ireland up to €60,000, Italy AGID €5,000–€40,000 / up to 5% turnover, Spain up to €1M).',
    standard: 'WCAG 2.2 AA · EN 301 549 · EU EAA Annex I',
  },
  us_global: {
    label: 'US ADA Title III & Global',
    authority: 'US Federal/State Courts & DOJ (plus EU EAA if serving EU consumers)',
    fineRef: 'Private ADA Title III demand letters/litigation + EU EAA whenever selling B2C into the EU.',
    standard: 'WCAG 2.2 AA · ADA Title III · EN 301 549',
  },
  agency_clients: {
    label: 'Web Agency Auditing EU / US Client Sites',
    authority: 'Client-side EU Market Surveillance (BFSG / DGCCRF) & US ADA Title III',
    fineRef: 'EU client sites (≥10 staff or >€2M turnover) face national EAA fines (up to €100,000 under German BFSG) and increasingly require WCAG 2.2 AA audit evidence.',
    standard: 'WCAG 2.2 AA · EN 301 549 · German BFSG · ADA Title III',
  },
};

const SECTOR_LABELS = {
  ecommerce: 'E-Commerce, Online Checkout & Consumer Subscriptions',
  saas_banking: 'Consumer Banking, Payments, Telecom & E-Books',
  transport_media: 'Passenger Transport Ticketing & Audiovisual Media',
  b2b_other: 'B2B Software, Informational Site or Non-Listed Service',
};

export function assessEaaScope({
  market = 'eu_de',
  sector = 'ecommerce',
  size = 'smb_enterprise',
  posture = 'none',
  statement = 'no',
} = {}) {
  const meta = MARKET_META[market] || MARKET_META.eu_de;
  const sectorLabel = SECTOR_LABELS[sector] || SECTOR_LABELS.ecommerce;
  const isCoveredSector = sector !== 'b2b_other';
  const isEuScope = market !== 'us_global';
  const isMicro = size === 'micro';

  let score = 0;
  const flags = [];
  let scopeHeadline = '';

  if (market === 'agency_clients') {
    score += isCoveredSector ? 3 : 2;
    scopeHeadline = 'Client-Deliverable & Contract Scope — Audit Evidence Required';
  } else if (isEuScope && isCoveredSector && !isMicro) {
    score += 4;
    scopeHeadline = 'Directly In Scope of EU EAA Enforcement (Active Since June 28, 2025)';
  } else if (isEuScope && isCoveredSector && isMicro) {
    score += 2;
    scopeHeadline = 'Potential Microenterprise Service Exemption (Directive 2019/882 Art. 4(5)) — Verify Nuances';
    flags.push('Microenterprise exemption applies to services (<10 staff AND <=€2M turnover/balance sheet), NOT regulated products or B2B contract clauses.');
  } else if (!isEuScope) {
    score += isCoveredSector ? 3 : 2;
    scopeHeadline = 'US ADA Title III Litigation Exposure (+ EU EAA If Serving EU Consumers)';
  } else {
    score += 1;
    scopeHeadline = 'Indirect / Procurement Scope — Verify Enterprise & Public-Sector RFPs';
  }

  if (posture === 'overlay_only') {
    score += 3;
    flags.push('Overlay Widget Warning: JS accessibility overlays do not remediate source-code DOM, contrast, label, or keyboard defects.');
  } else if (posture === 'none') {
    score += 3;
    flags.push('Zero Baseline Audit Evidence: Run a deterministic WCAG 2.2 AA / EN 301 549 scan across key templates and checkout flows.');
  } else if (posture === 'automated_only') {
    score += 1;
    flags.push('Partial Coverage Gap: Automated checks detect ~40-57% of WCAG 2.2 AA issues; pair with manual keyboard Tab-order & NVDA/VoiceOver QA.');
  } else {
    flags.push('Maintain recurring automated regression scans alongside manual keyboard and screen-reader QA.');
  }

  if (statement === 'no') {
    score += 2;
    flags.push('Missing Accessibility Statement: Required under EU EAA Annex V and German BFSG Annex 3.');
  } else if (statement === 'draft') {
    score += 1;
    flags.push('Publish finalized Accessibility Statement in site footer with active user feedback contact.');
  }

  let riskLevel = 'LOW_BASELINE';
  if (score >= 7) riskLevel = 'HIGH';
  else if (score >= 5) riskLevel = 'ELEVATED';
  else if (score >= 3) riskLevel = 'MODERATE';

  const markdown = [
    `## EU EAA & WCAG 2.2 AA Scope Brief (${meta.label})`,
    `- **Priority**: ${riskLevel}`,
    `- **Scope Verdict**: ${scopeHeadline}`,
    `- **Sector**: ${sectorLabel}`,
    `- **Standard**: ${meta.standard}`,
    `- **Authority**: ${meta.authority}`,
    `- **Statutory Reference**: ${meta.fineRef}`,
    '',
    '### Key Flags',
    ...flags.map((f) => `- ${f}`),
    '',
    '> *Operational planning helper only — not legal advice. Automated scanning covers ~40–57% of WCAG 2.2 AA issues and must be paired with manual keyboard & screen-reader QA.*',
  ].join('\n');

  return {
    riskLevel,
    scopeHeadline,
    sectorLabel,
    standard: meta.standard,
    authority: meta.authority,
    fineRef: meta.fineRef,
    flags,
    markdown,
  };
}

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--markdown' || arg === '--json' || arg === '--help' || arg === '-h') {
      opts[arg.replace(/^-+/, '')] = true;
    } else if (arg.startsWith('--') && i + 1 < argv.length) {
      opts[arg.slice(2)] = argv[i + 1];
      i += 1;
    }
  }
  return opts;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || opts.h) {
    console.log(
      'Usage: node bin/eaa-scope-check.mjs [--market eu_de|eu_fr|eu_other|us_global|agency_clients] ' +
      '[--sector ecommerce|saas_banking|transport_media|b2b_other] ' +
      '[--size smb_enterprise|micro|varies_by_client] ' +
      '[--posture none|overlay_only|automated_only|full_qa] ' +
      '[--statement no|draft|yes] [--markdown|--json]'
    );
    process.exit(0);
  }
  const result = assessEaaScope(opts);
  if (opts.json) {
    console.log(JSON.stringify(result, null, 2));
  } else if (opts.markdown) {
    console.log(result.markdown);
  } else {
    console.log(`[${result.riskLevel}] ${result.scopeHeadline}`);
    console.log(`Standard : ${result.standard}`);
    console.log(`Authority: ${result.authority}`);
    console.log(`Reference: ${result.fineRef}`);
    console.log('Flags:');
    for (const flag of result.flags) console.log(`  - ${flag}`);
  }
}
