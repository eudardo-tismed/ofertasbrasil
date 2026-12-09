---
name: "OfertasBrasil25 — Emerald Commerce"
description: "Mobile-first link-in-bio ad manager and offer catalog system with crisp hairline surfaces, retail emerald primaries, and tabular performance typography."
---

## Overview

A clean, high-clarity **Corporate / Modern** mobile interface designed for Brazilian social commerce creators and affiliate managers (`@ofertasBrasil25`). The system pairs a trustworthy emerald green primary with warm amber accents on a crisp mint-tinted off-white canvas. Every surface is built for rapid scanning on a phone: copying the bio link in one tap, checking live click metrics, and toggling active offer campaigns without visual noise.

## Colors

The palette uses **Emerald Commerce** (`#00523A` / `#0A6C4F`) for primary actions, active states, and conversion highlights, paired with warm amber (`#F59E0B`) for promotional badges and click-surge indicators. Light mode is the primary experience, with a balanced deep-neutral dark mode counterpart.

```yaml
colors:
  accent: "#F59E0B"
  success: "#0A6C4F"
  warning: "#D97706"
  light:
    primary: "#00523A"
    on-primary: "#FFFFFF"
    primary-container: "#0A6C4F"
    on-primary-container: "#96EAC5"
    secondary: "#855300"
    on-secondary: "#FFFFFF"
    secondary-container: "#FEA619"
    on-secondary-container: "#684000"
    tertiary: "#77312D"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#944843"
    on-tertiary-container: "#FFCDC9"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F7FAF6"
    on-background: "#181D1A"
    surface: "#F7FAF6"
    surface-dim: "#D7DBD7"
    surface-bright: "#F7FAF6"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F1F5F0"
    surface-container: "#EBEFEA"
    surface-container-high: "#E5E9E5"
    surface-container-highest: "#E0E3DF"
    on-surface: "#181D1A"
    surface-variant: "#DAE5DD"
    on-surface-variant: "#3F4943"
    outline: "#6F7A73"
    outline-variant: "#BEC9C2"
    inverse-surface: "#2D312F"
    inverse-on-surface: "#EEF2ED"
    inverse-primary: "#84D7B3"
    shadow: "#000000"
    scrim: "#000000"
  dark:
    primary: "#84D7B3"
    on-primary: "#003827"
    primary-container: "#0A6C4F"
    on-primary-container: "#96EAC5"
    secondary: "#FFB95F"
    on-secondary: "#472A00"
    secondary-container: "#EE9800"
    on-secondary-container: "#5B3800"
    tertiary: "#FFB3AD"
    on-tertiary: "#591B19"
    tertiary-container: "#944843"
    on-tertiary-container: "#FFCDC9"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#101412"
    on-background: "#E0E3DF"
    surface: "#101412"
    surface-dim: "#101412"
    surface-bright: "#363A37"
    surface-container-lowest: "#0B0F0D"
    surface-container-low: "#181D1A"
    surface-container: "#1C211E"
    surface-container-high: "#262B28"
    surface-container-highest: "#313633"
    on-surface: "#E0E3DF"
    surface-variant: "#3F4943"
    on-surface-variant: "#BEC9C2"
    outline: "#88938C"
    outline-variant: "#3F4943"
    inverse-surface: "#E0E3DF"
    inverse-on-surface: "#2D312F"
    inverse-primary: "#096C4F"
    shadow: "#000000"
    scrim: "#000000"
```

## Typography

**Sora** anchors headlines and KPI figures with crisp geometric authority. **Instrument Sans** handles body copy, offer titles, and navigation labels for effortless legibility on 390px mobile screens. **Source Code Pro** renders bio URLs, UTM slugs, and tabular click counts.

```yaml
typography:
  display-lg:
    fontFamily: "Sora"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Sora"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.4px
  headline-lg:
    fontFamily: "Sora"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 42px
    letterSpacing: -0.3px
  headline-lg-mobile:
    fontFamily: "Sora"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Sora"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Sora"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0px
```

## Layout & Spacing

A **Fluid Grid** optimized for 390px mobile viewports with compact performance density: 16px horizontal page margins, 12px vertical gaps between offer cards, and 12px internal card padding so more active offers and metrics fit cleanly above the fold.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 24px
  page-margin: 16px
```

## Elevation & Depth

Flat elevation with **Low-contrast outlines**: cards sit on `surface-container-lowest` (`#FFFFFF`) against `surface` (`#F7FAF6`) with crisp `1px` `outline-variant` (`#BEC9C2`) hairline borders and no drop shadows. Interactive controls use tonal surface steps (`surface-container-low`, `surface-container`) for pressed and active states.

## Shapes

Crisp, structured geometry: `12px` (`md`) for offer and KPI cards, `8px` (`DEFAULT`) for buttons and inputs, `4px` (`sm`) for status tags and thumbnails, and `9999px` (`full`) for filter chips and toggle switches.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Fast, utilitarian transitions: button presses and toggle switches respond in `100ms`, while toast confirmations ("Link copiado!") and filter transitions settle in `200ms`.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Direct, practical, Brazilian retail Portuguese — clear metrics and action verbs without marketing fluff.
- **Capitalisation:** Sentence case across headings, buttons, and filter chips ("Copiar link", "Ofertas ativas", "Cliques hoje").
- **Button and action labels:** Concrete verb phrases ("Copiar link", "Novo anúncio", "Pausar oferta").
- **Numbers, dates, and units:** Brazilian formatting (`R$ 149,90`, `1.284 cliques`, `18,4% CTR`) using `tabular-nums`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Toggle** → `@components/toggle.html` — `toggle-standard`, `toggle-label`, `toggle-description`
