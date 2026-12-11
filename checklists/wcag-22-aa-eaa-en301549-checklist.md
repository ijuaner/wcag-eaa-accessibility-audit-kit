# WCAG 2.2 AA & EU European Accessibility Act (EAA / EN 301 549) Audit Checklist

A practical, engineering-first checklist for web agencies, freelance developers, and QA teams preparing websites, e-commerce checkouts, and SaaS portals for **WCAG 2.2 Level AA**, the **European Accessibility Act (Directive (EU) 2019 / 882 / EN 301 549)**, **German BFSG (Barrierefreiheitsstärkungsgesetz)**, **French RGAA**, and **US ADA Title III**.

---

## 1. Automated Source-Code Checks (Fast Baseline)

Automated scanners (such as `axe-core`) catch roughly 30–40% of real defects immediately with near-zero false positives. Run these across **Homepage, Navigation, Pricing, Login/Checkout, and Modal states**:

- [ ] **1.1.1 Non-text Content (EN 301 549 `9.1.1.1`)**: Every informative `<img>` and `<svg>` has concise `alt` or accessible name; decorative images use `alt=""` or `aria-hidden="true"`.
- [ ] **1.4.3 Contrast Minimum (EN 301 549 `9.1.4.3`)**: Normal text meets `>= 4.5:1`; large text (`>= 18pt` or `>= 14pt bold`) meets `>= 3.0:1`. Use `bin/contrast-fix.mjs` to compute closest passing hex replacements.
- [ ] **1.4.11 Non-text Contrast (EN 301 549 `9.1.4.11`)**: Input borders, focus rings, icons, and chart indicators meet `>= 3.0:1` against adjacent colors.
- [ ] **1.3.1 Info & Relationships / 3.3.2 Labels (EN 301 549 `9.1.3.1` / `9.3.3.2`)**: Every `<input>`, `<select>`, and `<textarea>` has a programmatic `<label for="...">` (not placeholder-only).
- [ ] **4.1.2 Name, Role, Value (EN 301 549 `9.4.1.2`)**: Icon-only buttons (`<button>`) and custom widgets expose valid ARIA roles, states (`aria-expanded`, `aria-current`), and accessible names.
- [ ] **2.4.2 Page Titled & 3.1.1 Language of Page**: Unique `<title>` per route and valid `<html lang="en|de|fr|es">`.
- [ ] **Heading & Landmark Structure**: Single clear `<h1>`, sequential `h2`/`h3` hierarchy, and semantic `<header>`, `<nav>`, `<main>`, `<footer>`.

---

## 2. WCAG 2.2 New Criteria (Level A & AA — Commonly Missed by Legacy Tools)

- [ ] **2.4.11 Focus Not Obscured (Minimum) (AA)**: When tabbing through the page, sticky headers, cookie banners, or chat widgets never completely cover the focused element.
- [ ] **2.5.7 Dragging Movements (AA)**: Any drag-and-drop control (sliders, Kanban boards, file sorters) offers a single-pointer alternative (buttons or click-to-move).
- [ ] **2.5.8 Target Size (Minimum) (AA)**: Interactive pointer targets are at least `24×24` CSS pixels (or spaced so a 24px circle centered on the target does not intersect another target), excluding inline links inside paragraphs.
- [ ] **3.2.6 Consistent Help (A)**: Support links, phone/email contacts, or chat triggers appear in the same relative order across pages.
- [ ] **3.3.7 Redundant Entry (A)**: Information already entered in a multi-step checkout or onboarding flow is auto-populated or selectable rather than re-typed.
- [ ] **3.3.8 Accessible Authentication (Minimum) (AA)**: Login and checkout never block password managers (`paste` allowed) and do not rely exclusively on cognitive puzzles or transcribing codes without an accessible alternative.

---

## 3. Manual Keyboard, Zoom & Screen Reader Verification (Required for True Compliance)

Automated tools cannot prove full compliance on their own. Complete this 10-minute manual pass:

- [ ] **Keyboard-Only Navigation (`Tab`, `Shift+Tab`, `Enter`, `Space`, `Esc`)**: Every menu, modal, accordion, carousel, and checkout step works without a mouse; zero keyboard traps.
- [ ] **Visible Focus Indicator (`2.4.7`)**: You can visually follow focus on every interactive control without losing track.
- [ ] **Reflow at 320 CSS px / 400% Zoom (`1.4.10`)**: Content reflows into a single column with zero horizontal scrolling and no clipped buttons or overlapping labels.
- [ ] **Text Resize to 200% (`1.4.4`)**: Increasing browser font size to 200% preserves all content and functionality.
- [ ] **Form Error Identification (`3.3.1` / `3.3.3`)**: Validation errors announce clearly via `aria-describedby` or `role="alert"` and explain how to fix the field (not color alone).
- [ ] **Media & Motion (`1.2.2` / `2.2.2`)**: Videos include captions; auto-playing animations or carousels can be paused and respect `prefers-reduced-motion`.

---

## 4. Client Delivery Package (Agency Standard)

1. Executive Summary PDF with 0–100 Health Score, prioritized Critical/Serious defects, and cropped visual screenshots of failing elements.
2. Developer Remediation CSV / Jira Bulk Import CSV (`bin/wcag-eaa-mapper.mjs --jira`).
3. Draft **EU EAA / EN 301 549 Accessibility Statement** (see `templates/eu-eaa-accessibility-statement-template.md`).
4. Re-audit date and manual verification sign-off log.
