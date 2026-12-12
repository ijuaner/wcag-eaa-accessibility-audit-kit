# WCAG 2.2 AA & EU EAA (EN 301 549) Accessibility Audit Kit

Zero-dependency **Node.js** & **Python** CLI utilities, WCAG 2.2 + European Accessibility Act (EAA / EN 301 549) agency checklists, and an EU Accessibility Statement template — designed for web developers, QA teams, and digital agencies running 100% offline accessibility audits.

> **Need one-click browser audits with automatic cropped violation screenshots & white-label client PDFs?**
> Try **[AuditSeal](https://auditseal.newideas.cc?utm_source=github)** — a 100% local Chrome, Edge & Firefox accessibility extension powered by bundled `axe-core` with zero cloud uploads ([Chrome Web Store](https://chromewebstore.google.com/detail/hhdpahohhhfoikdjkgeegmkpllngcldl) · [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/cabcpinjahjcjkkaechnpoombbnkcmbh) · [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/auditseal-wcag-audit/)).

---

## What's Inside

1. **`bin/contrast-fix.mjs` (Node.js >= 18, zero deps)** — Computes exact W3C WCAG 2.2 relative luminance & contrast ratios for single color pairs or batch CSV palettes, and finds the **closest passing WCAG AA replacement hex color** along the same hue.
2. **`bin/wcag-eaa-mapper.mjs` (Node.js >= 18, zero deps)** — Maps standard `axe-core` JSON audit reports into **WCAG 2.2 criteria**, **EU EAA (`EN 301 549`) clause IDs**, **POUR principles**, **ADA Title III high-risk triggers**, a **0–100 Health Score**, and exports formula-safe **Remediation CSV** and **Jira Bulk Import CSV** files.
3. **`python/contrast_checker.py` (Python >= 3.9, stdlib only)** — Offline CI/CD contrast checker with `--fail-on-error` exit status for design token pipelines.
4. **`checklists/wcag-22-aa-eaa-en301549-checklist.md`** — Practical agency QA checklist covering automated baseline checks, all new WCAG 2.2 criteria (`2.4.11`, `2.5.7`, `2.5.8`, `3.2.6`, `3.3.7`, `3.3.8`), and manual keyboard/zoom verification.
5. **`templates/eu-eaa-accessibility-statement-template.md`** — Copy-paste EU EAA / EN 301 549 / German BFSG accessibility statement template for client handoff.
6. **`samples/`** — Ready-to-run `sample-axe-results.json` and `sample-palette.csv` so you can test every command in 5 seconds.

---

## Quick Start

### 1. Check contrast & compute closest passing WCAG AA hex

```bash
node bin/contrast-fix.mjs --fg "#94a3b8" --bg "#ffffff" --target 4.5
```

Example output:

```text
[FAIL] Pair: #94A3B8 on #FFFFFF -> 2.56:1 (target >= 4.5:1 | AA Normal: FAIL | AA Large/UI: FAIL)
       -> Suggested closest passing foreground: #637895 (4.52:1)
```

Batch-audit an entire design token palette CSV:

```bash
node bin/contrast-fix.mjs --csv samples/sample-palette.csv
```

### 2. Map an `axe-core` JSON report to EN 301 549 (EAA) + Jira Bulk Import CSV

```bash
node bin/wcag-eaa-mapper.mjs samples/sample-axe-results.json \
  --csv /tmp/remediation.csv \
  --jira /tmp/jira-bulk-import.csv
```

### 3. Gate CSS contrast ratios in Python CI pipelines

```bash
python3 python/contrast_checker.py --csv samples/sample-palette.csv --fail-on-error
```

### 4. Run the test suite

```bash
node tests/run-tests.mjs
```

---

## Privacy & Architecture

- **100% local execution** — zero network requests, zero telemetry, zero third-party packages.
- Safe for authenticated staging portals, client intranets, and regulated EU enterprise builds.

## Further Guides

- [WCAG 2.2 AA & EU EAA Client Audit PDF Checklist](https://auditseal.newideas.cc/guides/wcag-22-eaa-client-audit-pdf-checklist/?utm_source=github)

## License

MIT — free to use in personal, agency, and commercial workflows.
