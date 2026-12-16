---
name: "우리집 한끼 · 오늘 저녁"
description: "Apple-native Korean home-cooking iPhone UI balancing immersive full-bleed food photography, native iOS modal sheets, and crisp Reminders-style utility."
---

## Overview

**우리집 한끼 · 오늘 저녁** is an Apple-native iOS home-cooking companion and living family meal journal designed with the restraint and clarity of Apple Photos, Apple Calendar, and iOS Reminders. The interface pairs edge-to-edge editorial food photography with translucent floating Liquid Glass navigation, crisp `#FFFFFF` sheets, and silky milky porcelain (`#F8F8F6`) grouped surfaces.

### Brand Mark & Wordmark Lockup

- **Symbol (`한 숟갈 · 달항아리`)**: Custom round Korean moon jar with a spoon cut through as negative space and initial `ㅎ` above (`viewBox="154 181 400 448"` optical mini mark at `20x22` on dark photo headers; full `viewBox="54 119 600 600"` for identity and app icons).
- **Wordmark (`우리집 한끼`)**: Set in **Pretendard Variable** weight `600`, tracking `-0.025em`, paired inline with the solid white mini symbol (`7px` gap) on `01 오늘` and stacked below the symbol on `#FFFFFF` / `#141416` identity spreads.

## Colors

The palette is intentionally achromatic and photography-first. Pure white (`#FFFFFF`) and pure black (`#000000`) anchor standard surfaces, modal sheets, and primary pill buttons, while `#F8F8F6` frames grouped list backgrounds and `#F2F2F7` styles subtle secondary controls and shopping pills. Body copy uses `#1C1C1E`, secondary labels use `#636366`, and hairline separators use `#E5E5EA`. Urgent red (`#D72B20`) is strictly reserved for expiration urgency. No brown, cream, or olive casts.

```yaml
colors:
  primary: "#000000"
  on-primary: "#FFFFFF"
  surface: "#FFFFFF"
  on-surface: "#000000"
  surface-grouped: "#F8F8F6"
  on-surface-grouped: "#000000"
  surface-control: "#F2F2F7"
  on-surface-control: "#000000"
  surface-muted: "#E5E5EA"
  on-surface-muted: "#636366"
  surface-dark: "#141416"
  on-surface-dark: "#FFFFFF"
  urgent: "#D72B20"
  on-urgent: "#FFFFFF"
  ios-switch: "#34C759"
  on-ios-switch: "#424242"
```

## Typography

Meticulous, compact Korean sans-serif typography using **Pretendard Variable** (fallback `Pretendard`, `'Apple SD Gothic Neo'`, `'Noto Sans KR'`, `sans-serif`) across all text and UI controls, with `word-break: keep-all`, `tabular-nums`, and distinct weights (`400`/`500`/`600`, avoiding synthetic bold). Icons use fine minimal SF-like inline `<svg>` strokes (`1.5px`–`2px`) rather than icon fonts.

Icons: inline SVG

```yaml
typography:
  sm:
    display-lg:
      fontFamily: "Pretendard Variable"
      fontSize: 26px
      fontWeight: 600
      lineHeight: 34px
      letterSpacing: -0.02em
    headline-lg:
      fontFamily: "Pretendard Variable"
      fontSize: 24px
      fontWeight: 600
      lineHeight: 30px
      letterSpacing: -0.02em
    title-lg:
      fontFamily: "Pretendard Variable"
      fontSize: 24px
      fontWeight: 600
      lineHeight: 30px
      letterSpacing: -0.02em
    title-sheet:
      fontFamily: "Pretendard Variable"
      fontSize: 21px
      fontWeight: 600
      lineHeight: 28px
      letterSpacing: -0.02em
    title-md:
      fontFamily: "Pretendard Variable"
      fontSize: 18px
      fontWeight: 600
      lineHeight: 24px
      letterSpacing: -0.02em
    title-step:
      fontFamily: "Pretendard Variable"
      fontSize: 17px
      fontWeight: 600
      lineHeight: 23px
      letterSpacing: -0.01em
    wordmark:
      fontFamily: "Pretendard Variable"
      fontSize: 16px
      fontWeight: 600
      lineHeight: 22px
      letterSpacing: -0.025em
    body-lg:
      fontFamily: "Pretendard Variable"
      fontSize: 16px
      fontWeight: 400
      lineHeight: 23px
      letterSpacing: -0.01em
    body-medium:
      fontFamily: "Pretendard Variable"
      fontSize: 16px
      fontWeight: 500
      lineHeight: 22px
      letterSpacing: -0.01em
    body-md:
      fontFamily: "Pretendard Variable"
      fontSize: 15px
      fontWeight: 400
      lineHeight: 20px
      letterSpacing: -0.01em
    label-lg:
      fontFamily: "Pretendard Variable"
      fontSize: 16px
      fontWeight: 600
      lineHeight: 20px
      letterSpacing: -0.01em
    label-md:
      fontFamily: "Pretendard Variable"
      fontSize: 14px
      fontWeight: 400
      lineHeight: 19px
      letterSpacing: 0px
    label-sm:
      fontFamily: "Pretendard Variable"
      fontSize: 11.5px
      fontWeight: 500
      lineHeight: 14px
      letterSpacing: 0px
```

## Layout & Spacing

Mobile-first `393x852` edge-to-edge iPhone layout built on a `4px` / `8px` spacing grid with `20px`–`24px` horizontal safe margins and `18px` inset for the floating glass tab bar.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 20px
  gutter-2xl: 24px
  tab-inset: 18px
  tab-bottom: 16px
```

## Elevation & Depth

- **Immersive Overlay (Screen 01):** Full-bleed photography with discreet transparent-to-black linear scrims at top and bottom. Translucent Liquid Glass controls (`backdrop-filter: blur(24px)`) with subtle specular `1px` borders.
- **Native Modal Sheet (Screen 02, 05):** Crisp solid `#FFFFFF` sheet with `30px` top corners resting over the darkened backdrop, neutral `#F2F2F7` circular close control, and anchored `54px` solid `#000000` pill CTA.
- **Grouped Utility (Screen 03, 07):** Flat `#FFFFFF` inset grouped cards over `#F8F8F6` background with `#E5E5EA` hairline dividers.

## Shapes

Smooth continuous iOS corner radii: `30px` for modal sheet top corners, `20px` for featured cards, `16px` for grouped inset lists, and `9999px` (full pill) for primary action buttons (`54px`), secondary shopping capsules (`#F2F2F7`), and the floating tab bar.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  sheet: 30px
  full: 9999px
```

## Motion & Micro-interaction

Immediate, tactile iOS-native transitions: `150ms` ease-out for button and toggle state changes, `300ms` spring-like deceleration for modal sheet presentation.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  sheet-present:
    duration: 300ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0.8, 0.2, 1)
```

## Voice & Content Strategy

All UI copy is concise, natural Korean with zero marketing fluff or AI tropes. Labels are direct nouns or short action phrases (`레시피 보기`, `요리 시작`, `이 재료로 추천받기`). Numbers use `tabular-nums`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **List** → `@components/list.html` — `list-single`, `list-two-line`, `list-leading-icon`, `list-trailing-action`, `list-interactive`, `list-interactive-2`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
