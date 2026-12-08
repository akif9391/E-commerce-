---
version: alpha
name: Flipkart
description: "Light interface measured from flipkart.com: inter bold type with inter regular, vivid blue accents, tonal surfaces and 12px corners."
colors:
  background: "#FFFFFF"
  surface: "#FFFFFF"
  on-surface: "#000000"
  on-background: "#000000"
  on-surface-variant: "#212121"
  on-surface-muted: "#333333"
  on-surface-subtle: "#666666"
  surface-container-low: "#F0F0F0"
  outline: "#F5F5F5"
  primary: "#2874F0"
  on-primary: "#000000"
  secondary: "#004926"
  tertiary: "#2A55E5"
typography:
  headline-display:
    fontFamily: inter bold
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.14
  body-md:
    fontFamily: inter regular
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  body-lg:
    fontFamily: inter regular
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: inter regular
    fontSize: 12px
    fontWeight: 400
  headline-display-mobile:
    fontFamily: inter bold
    fontSize: 11px
    fontWeight: 400
    lineHeight: 1.27
rounded:
  sm: 2px
  md: 12px
  lg: 16px
  xl: 40px
spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 24px
  gutter: 8px
  container: 1200px
components:
  button-primary:
    backgroundColor: "#C2C2C2"
    textColor: "{colors.background}"
    rounded: "{rounded.sm}"
    padding: 10px
    height: 40px
  button-secondary:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.background}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.sm}"
    padding: 0px
    height: 50px
  button-ghost:
    textColor: "{colors.on-surface}"
    rounded: "{rounded.sm}"
    padding: 8px 8px 8px 12px
  input-field:
    textColor: "#3D3D3D"
    typography: "{typography.body-md}"
    rounded: 0px
    padding: 0px
  link:
    textColor: "{colors.primary}"
---

# Flipkart Design System

## Overview

The interface is light, built on **White (#FFFFFF)** with **Near Black (#000000)** text, and **Vivid Blue (#2874F0)** as the main accent.

Type is set in **inter bold** and **inter regular**. Headlines run large; body text is 16px. Depth comes from soft drop shadows. Corners are mostly 12px.

Measured from [flipkart.com](https://www.flipkart.com/) on November 25, 2026 at 1440×900 and 390×844 from 171 rendered elements. Values are computed styles from the live page, not the original source files.

## Colors

The palette has 11 roles.

- **White (#FFFFFF):** Page background, seen 2 times. Token `background`, CSS `--white`.
- **Near Black (#000000):** Primary text and headings, seen 1 time. Token `on-surface`, CSS `--pitchBlack`.
- **Charcoal (#212121):** Secondary text, seen 3 times. Token `on-surface-variant`, CSS `--textBlack`.
- **Graphite (#333333):** Muted text and metadata, seen 3 times. Token `on-surface-muted`.
- **Slate (#666666):** Subtle text and placeholders, seen 2 times. Token `on-surface-subtle`.
- **Mist (#F0F0F0):** Raised areas one step from the page, seen 1 time. Token `surface-container-low`, CSS `--liteGrey`.
- **Snow (#F5F5F5):** Borders and dividers, seen 1 time. Token `outline`, CSS `--smoke-white`.
- **Vivid Blue (#2874F0):** Brand color on large areas, seen 1 time. Token `primary`, CSS `--textLink`.
- **Near Black (#000000):** Text and icons on primary. Token `on-primary`.
- **Deep Teal (#004926):** Accent on large areas. Token `secondary`.
- **Blue (#2A55E5):** Secondary buttons, seen 1 time. Token `tertiary`.

## Typography

**inter bold** and **inter regular** share the interface. Fallback stack: `inter_bold`. Other loaded fonts: Roboto, inter_regular, inter_bold, inter_semi_bold.

- **headline-display:** inter bold 14px at weight 400, line height 1.14 (11px on mobile). Page title (h1).
- **body-md:** inter regular 16px at weight 400, line height 1.5. Body text.
- **body-lg:** inter regular 18px at weight 400, line height 1.5. Lead paragraphs.
- **body-sm:** inter regular 12px at weight 400. Secondary and small text.

## Layout

Spacing follows a 4px grid: 90% of measured gaps and paddings are multiples of 4px.

- **Scale:** xs 4px, sm 8px, md 12px, lg 24px.
- **Gaps:** 8px is the most common gap in flex and grid layouts.
- **Container:** content is capped at 1200px.
- **Breakpoints:** 0px, 767px, 768px, 900px, 1191px, 1192px.

## Elevation & Depth

Raised elements use soft drop shadows. The most used recipes:

- `rgba(0, 0, 0, 0.12) 0px 1px 4px 0px`

## Shapes

Most elements use 12px corners. Measured radii, most used first:

- **md (12px):** 88 elements.
- **lg (16px):** 40 elements.
- **sm (2px):** 8 elements.
- **xl (40px):** 8 elements.

## Components

Measured from the rendered page. Token values reference the tokens above.

- **button-primary (“Continue”):** #C2C2C2 fill, #FFFFFF text, 13px/500, 2px radius, padding 10px.
- **button-secondary (“Login”):** #2A55E5 fill, #FFFFFF text, 18px/400, 2px radius, padding 0px.
- **button-ghost (“Search Icon”):** transparent fill, #000000 text, 13.3333px/400, 2px radius, padding 8px 8px 8px 12px.
- **input-field (“Search for Products, Brands and ”):** transparent fill, #3D3D3D text, 16px/400, padding 0px.
- **link:** transparent fill, #2874F0 text, padding 0px.

## Do's and Don'ts

- Do use #FFFFFF for the page and lift surfaces in small steps: #F0F0F0.
- Do keep text in 4 levels: #000000, #212121, #333333, #666666.
- Do use #2874F0 as the brand accent: header, logo and key highlights.
- Do keep spacing on the 4px grid.
- Do use 12px corners on most elements; larger surfaces also use 16px, 2px and 40px.
- Don't introduce new font families beyond inter bold and inter regular.
- Don't use #2874F0 for large backgrounds or body text.
- Don't make interface transitions slower than 0.3s.

## Motion

Interface transitions are quick: 0.15s, 0.3s.

- **Easing:** `cubic-bezier(0.4, 0, 0.2, 1)`, `ease-in-out`.

Generated by [Sitepeel](https://sitepeel.dev/design-md/flipkart.com/), the free DESIGN.md generator (engine 2026.10.29+f0c146f7cdfd).
