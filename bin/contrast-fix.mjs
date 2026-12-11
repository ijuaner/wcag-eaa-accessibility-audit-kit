#!/usr/bin/env node
/**
 * WCAG 2.2 Color Contrast Checker & Closest Passing Hex Finder (Zero Dependencies)
 *
 * Implements W3C WCAG 2.1 / 2.2 relative luminance and contrast ratio formulas:
 *   L = 0.2126 * R + 0.7152 * G + 0.0722 * B
 *   CR = (L1 + 0.05) / (L2 + 0.05)
 *
 * Usage:
 *   node bin/contrast-fix.mjs --fg "#767676" --bg "#ffffff"
 *   node bin/contrast-fix.mjs --fg "#94a3b8" --bg "#ffffff" --target 4.5
 *   node bin/contrast-fix.mjs --csv samples/sample-palette.csv
 */

import fs from 'node:fs';
import path from 'node:path';

export function parseHex(hex) {
  const clean = String(hex || '').trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(clean)) {
    throw new Error(`Invalid hex color: ${hex}`);
  }
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

export function toHex({ r, g, b }) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function relativeLuminance({ r, g, b }) {
  const linearize = (channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

export function contrastRatio(fgHex, bgHex) {
  const l1 = relativeLuminance(parseHex(fgHex));
  const l2 = relativeLuminance(parseHex(bgHex));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function rgbToHsl({ r, g, b }) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return { h, s, l };
}

function hslToRgb({ h, s, l }) {
  if (s === 0) {
    const v = Math.round(l * 255);
    return { r: v, g: v, b: v };
  }
  const hue2rgb = (p, q, t) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return {
    r: Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, h) * 255),
    b: Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  };
}

/**
 * Finds the closest foreground hex color along the same hue/saturation
 * that satisfies the target contrast ratio against bgHex.
 */
export function findClosestPassingHex(fgHex, bgHex, targetRatio = 4.5) {
  const current = contrastRatio(fgHex, bgHex);
  if (current >= targetRatio) {
    return { hex: toHex(parseHex(fgHex)), ratio: current, changed: false };
  }

  const fgHsl = rgbToHsl(parseHex(fgHex));
  let best = null;

  for (let step = 0; step <= 200; step += 1) {
    const candL = step / 200;
    const candHex = toHex(hslToRgb({ h: fgHsl.h, s: fgHsl.s, l: candL }));
    const ratio = contrastRatio(candHex, bgHex);
    if (ratio >= targetRatio) {
      const dist = Math.abs(candL - fgHsl.l);
      if (!best || dist < best.dist) {
        best = { hex: candHex, ratio, dist, changed: true };
      }
    }
  }

  if (best) {
    return { hex: best.hex, ratio: best.ratio, changed: true };
  }

  // Fallback to pure black or white if hue cannot reach target
  const blackRatio = contrastRatio('#000000', bgHex);
  const whiteRatio = contrastRatio('#FFFFFF', bgHex);
  return blackRatio >= whiteRatio
    ? { hex: '#000000', ratio: blackRatio, changed: true }
    : { hex: '#FFFFFF', ratio: whiteRatio, changed: true };
}

function evaluatePair(fg, bg, target = 4.5, label = '') {
  const ratio = contrastRatio(fg, bg);
  const passAA = ratio >= 4.5;
  const passAALarge = ratio >= 3.0;
  const passAAA = ratio >= 7.0;
  const suggestion = findClosestPassingHex(fg, bg, target);
  return {
    label,
    fg: toHex(parseHex(fg)),
    bg: toHex(parseHex(bg)),
    ratio: Number(ratio.toFixed(2)),
    pass_aa_normal: passAA,
    pass_aa_large_or_ui: passAALarge,
    pass_aaa_normal: passAAA,
    meets_target: ratio >= target,
    target,
    suggested_fg: suggestion.hex,
    suggested_ratio: Number(suggestion.ratio.toFixed(2)),
  };
}

function parseArgs(argv) {
  const args = { target: 4.5, failOnError: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--fg') args.fg = argv[++i];
    else if (a === '--bg') args.bg = argv[++i];
    else if (a === '--target') args.target = parseFloat(argv[++i]);
    else if (a === '--csv') args.csv = argv[++i];
    else if (a === '--fail-on-error') args.failOnError = true;
    else if (a === '--help' || a === '-h') args.help = true;
  }
  return args;
}

function runCli() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || (!args.csv && (!args.fg || !args.bg))) {
    console.log(`WCAG 2.2 Color Contrast Checker & Closest Passing Hex Finder

Usage:
  node bin/contrast-fix.mjs --fg "#94a3b8" --bg "#ffffff" [--target 4.5]
  node bin/contrast-fix.mjs --csv samples/sample-palette.csv [--fail-on-error]`);
    process.exit(args.help ? 0 : 1);
  }

  let results = [];
  if (args.csv) {
    const lines = fs.readFileSync(path.resolve(args.csv), 'utf8')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    for (let i = 1; i < lines.length; i += 1) {
      const [label, fg, bg, targetStr] = lines[i].split(',').map((s) => s.trim());
      if (!fg || !bg) continue;
      const target = targetStr ? parseFloat(targetStr) : args.target;
      results.push(evaluatePair(fg, bg, target, label || `Row ${i}`));
    }
  } else {
    results.push(evaluatePair(args.fg, args.bg, args.target, 'Pair'));
  }

  let failed = 0;
  for (const r of results) {
    const status = r.meets_target ? 'PASS' : 'FAIL';
    if (!r.meets_target) failed += 1;
    console.log(
      `[${status}] ${r.label}: ${r.fg} on ${r.bg} -> ${r.ratio}:1 (target >= ${r.target}:1 | AA Normal: ${r.pass_aa_normal ? 'PASS' : 'FAIL'} | AA Large/UI: ${r.pass_aa_large_or_ui ? 'PASS' : 'FAIL'})`
    );
    if (!r.meets_target) {
      console.log(`       -> Suggested closest passing foreground: ${r.suggested_fg} (${r.suggested_ratio}:1)`);
    }
  }

  if (args.failOnError && failed > 0) {
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runCli();
}
