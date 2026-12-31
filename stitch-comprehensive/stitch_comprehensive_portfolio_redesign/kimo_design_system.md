---
name: "KIMO Studio"
description: "Compact, Apple-Figma inspired career and travel profile studio built on KIMO Travel Agency's warm parchment and deep navy brand palette."
---

## Overview

KIMO Studio is designed for job seekers and global applicants in Rwanda and abroad building their complete career and life profile. The visual language blends **KIMO Travel Agency's signature warmth and authority** with **Apple–Figma precision**: a warm parchment canvas, crisp white inspector-grade cards, hairline borders, tight **Inter** typography, and compact, scannable field grids that turn a 6-section application into a calm, executive-grade studio.

Rather than overwhelming applicants with tall, sprawling forms, every section is **categorised into compact, high-clarity cards** with crisp status indicators and a persistent left-hand progress map.

## Colors

The palette pairs **KIMO Deep Navy** (`#0B3B70` primary / `#E4EDF7` container) for primary actions, active milestones, and focus rings with **Meadow Green** (`#156B50` secondary) for completed sections and verified fields, all resting on KIMO Travel Agency's signature **Warm Parchment** (`#EFEADB`) canvas with **Deep Ink** (`#0B1B2B`) typography.

- **Primary (KIMO Navy `#0B3B70`):** Guides the eye to the active section, primary "Check & continue" action, selected chips, and focus rings.
- **Secondary (Meadow Green `#156B50`):** Signals completion, valid field checks, and positive readiness milestones—never used decoratively without meaning.
- **Surfaces:** Warm parchment (`#EFEADB`) forms the base canvas, crisp white (`#FFFFFF`) elevates interactive form cards, and soft cream (`#F4F0E6`) grounds subtle wells and header bars.

```yaml
colors:
  primary: "#0B3B70"
  on-primary: "#FFFFFF"
  primary-container: "#E4EDF7"
  on-primary-container: "#03203D"
  secondary: "#156B50"
  on-secondary: "#FFFFFF"
  secondary-container: "#E2F5EC"
  on-secondary-container: "#0B4633"
  tertiary: "#03203D"
  on-tertiary: "#FFFFFF"
  tertiary-container: "#E6ECF2"
  on-tertiary-container: "#03203D"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  error-container: "#FFDAD6"
  on-error-container: "#93000A"
  background: "#EFEADB"
  on-background: "#0B1B2B"
  surface: "#EFEADB"
  on-surface: "#0B1B2B"
  surface-container-lowest: "#FFFFFF"
  surface-container-low: "#F4F0E6"
  surface-container: "#E7E1D1"
  surface-container-high: "#DDD6C4"
  on-surface-variant: "#475569"
  outline: "#8C867A"
  outline-variant: "#D9D2C3"
```

## Typography

**Inter** delivers Apple-Figma geometric clarity across compact headings, dense form labels, and helper hints with tight negative tracking on display sizes. **JetBrains Mono** handles step counters, progress percentages, and tabular indicators cleanly.

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Inter"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.4px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: -0.15px
  title-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: -0.1px
  body-md:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop (`1280px+`) uses a **Compact Two-Column Studio** layout: a sticky `280px` left rail housing the live readiness ring, companion note, and 6-section vertical map, paired with a crisp main workspace (`max-w-4xl`) where each section's fields are grouped into compact category cards using CSS Grid (`1`, `2`, or `3` columns depending on field width).

A strict `4px` spacing scale keeps density tight and intentional.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 20px
  section: 24px
  page-margin: 20px
```

## Elevation & Depth

Depth follows an **Apple–Figma Crisp Surface** model: cards sit on `#FFFFFF` (`surface-container-lowest`) against the warm `#EFEADB` parchment canvas, framed by crisp `1px` `outline-variant` (`#D9D2C3`) hairline borders and ultra-subtle ambient shadows (`0 1px 3px rgba(11, 27, 43, 0.05)`).

## Shapes

Corners are **Precision Apple–Figma**: `10px`–`12px` for outer cards, `6px` for form inputs, selects, and dropdowns, and `9999px` (full pill) for interactive choice chips, status badges, and primary action buttons.

```yaml
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 10px
  lg: 14px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, tactile, and restrained. Button presses and chip selections respond within `120ms`, while section transitions glide in smoothly over `180ms`. All animations honour `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 140ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Warm, concise, and professional—like a trusted travel & career advisor.
- **Capitalisation:** Sentence case across all headings, category titles, field labels, and buttons.
- **Action labels:** Verb-led and specific (`Check and continue`, `Add education`, `Copy into Education`).
- **Validation & feedback:** Clear, calm guidance paired with a crisp green check (`✓`) as soon as a field is valid.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
