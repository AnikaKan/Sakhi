# Sakhi Lite: indigo block-print look, and tablet / computer layouts

**Date:** 2026-11-27. **Scope:** visual style and layout only. Flows, content, scoring, voice and data are unchanged. The pictures and emoji stay.

**Not yet tested with coordinators or Didis.** "More human" is a design judgement; contrast and touch-target sizes are measured.

## Direction: indigo block-print on handmade paper

| Element | Before | Now | Why |
|---|---|---|---|
| Colours | Terracotta / cream / marigold | Natural indigo ink, haldi (turmeric) yellow, madder red for "needs practice", leaf green, on warm paper | Indigo and turmeric are traditional dyes; feels made by hand, not a generic app theme |
| Background | Flat cream | Faint paper-fibre texture | Handmade-paper feel |
| Top edge | Plain | Thin block-print strip (indigo with paper diamonds and haldi dots) | Like a hand-stamped sari edge; marks every screen as Sakhi |
| Headings and buttons | Noto Sans | **Baloo** (Baloo 2, Tammudu 2, Da 2, Thambi 2: one family per script) | Rounded, friendly, designed for Indian scripts; body text stays Noto Sans for reading |
| Cards | Thin outline | Outline plus a soft offset, like ink pressed into paper | Less "template", more printed |
| Money picture (Listen step) | Three boxes | **Khata notebook**: ruled lines, red margin, − and = in the margin, total underlined | How a shopkeeper actually writes sums |
| Status | Coloured dot and text | **Rubber-stamp** mark on a Didi's page and "Session saved"; dots on Home with a key | Familiar from registers and receipts |
| Main action on a group | Terracotta button | Haldi button with a pressed edge | One warm, obvious action per card |
| App mark | ₹ in a square | ₹ in a round seal with a haldi ring | Like a stamp on a khata |

Contrast (WCAG): ink on paper 13.6:1, muted text 6.4:1, white on indigo 10.2:1, ink on haldi 7.9:1. Text on haldi is always dark ink.

## Phone, tablet, computer

| Screen width | Layout |
|---|---|
| Phone (< 768 px) | Unchanged: one column, tabs at the bottom |
| Tablet (≥ 768 px) | Tabs move into the header; groups two per row; a Didi's page in two columns (topics │ problems, challenge, notes); New session picker in three columns |
| Computer (≥ 1280 px) | Groups three per row; content up to 1150 px wide, centred |
| Guided session steps, Ask, Add a Didi (all sizes) | A readable centred column (max ≈ 700 px), with the Back / Next bar under it |
| Language picker | Bottom sheet on a phone; centred dialog on a tablet or computer |

## Tests (2026-11-27)

- Unit + screen tests: 754 passed.
- Browser suite: 84 / 84, adding for tablet (820 × 1180) and computer (1366 × 860): tabs in the header, groups side by side, no horizontal overflow on Home, a Didi's page, Ask, Tools, New session and Add a Didi, and session steps kept to a readable column. Phone checks (360 px, en / hi / te / bn / ta, ≥ 44 px targets) still pass.
