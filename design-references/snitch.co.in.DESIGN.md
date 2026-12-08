---
version: alpha
name: SNITCH
description: "Light monochrome interface measured from snitch.co.in: Jost type with Outfit, flat surfaces and square corners."
colors:
  background: "#FFFFFF"
  surface: "#FFFFFF"
  on-surface: "#000000"
  on-background: "#000000"
  outline: "#E8E8E1"
  primary: "#111111"
  on-primary: "#FFFFFF"
typography:
  headline-display:
    fontFamily: Jost
    fontSize: 30px
    fontWeight: 400
    lineHeight: 1
  headline-lg:
    fontFamily: Jost
    fontSize: 23.5px
    fontWeight: 400
    lineHeight: 1
  body-md:
    fontFamily: Outfit
    fontSize: 16px
    fontWeight: 300
    lineHeight: 1.4
    letterSpacing: 0.025em
  body-sm:
    fontFamily: Outfit
    fontSize: 13.5px
    fontWeight: 300
    lineHeight: 1.4
    letterSpacing: 0.029em
  caption:
    fontFamily: Outfit
    fontSize: 12px
    fontWeight: 300
    lineHeight: 1.4
    letterSpacing: 0.2em
  label-lg:
    fontFamily: Outfit
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: 0.025em
  label-md:
    fontFamily: Jost
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1
    letterSpacing: 0.3em
  label-sm:
    fontFamily: Outfit
    fontSize: 11px
    fontWeight: 300
    lineHeight: 1.4
    letterSpacing: 0.3em
  headline-lg-mobile:
    fontFamily: Jost
    fontSize: 22px
    fontWeight: 400
    lineHeight: 1
rounded:
  none: 0px
spacing:
  xs: 4px
  sm: 7.5px
  md: 15px
  lg: 20px
  xl: 60px
  section: 60px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.none}"
    padding: 11px 20px
    height: 42px
  button-primary-hover:
    backgroundColor: "#2B2B2B"
  button-ghost:
    textColor: "{colors.on-primary}"
    typography: "{typography.label-lg}"
    rounded: "{rounded.none}"
    padding: 0px
  input-field:
    backgroundColor: "{colors.background}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.none}"
    padding: 10px 45px 10px 0px
  link:
    textColor: "{colors.on-surface}"
---

# SNITCH Design System

## Overview

SNITCH describes itself as: “We are now www.snitch.com. Please click on our home page banner to move to an upgraded new experience.” The interface is light, built on **White (#FFFFFF)** with **Near Black (#000000)** text and almost no color: actions are carried by contrast, not hue.

Type is set in **Jost** and **Outfit**. Headlines run large; body text is 16px. Depth comes from soft drop shadows. Corners are square.

Measured from [snitch.co.in](https://www.snitch.co.in/) on December 8, 2026 at 1440×900 and 390×844 from 157 rendered elements. Values are computed styles from the live page, not the original source files.

## Colors

The palette has 5 roles.

- **White (#FFFFFF):** Page background, seen 5 times. Token `background`, CSS `--colorSaleTagText`.
- **Near Black (#000000):** Primary text and headings, seen 55 times. Token `on-surface`, CSS `--flitsOtpPrimaryButtonBGColor`.
- **Warm Mist (#E8E8E1):** Borders and dividers, seen 1 time. Token `outline`, CSS `--colorBorder`.
- **Charcoal (#111111):** Primary buttons and calls to action, seen 1 time. Token `primary`, CSS `--colorDrawerButton`.
- **White (#FFFFFF):** Text and icons on primary. Token `on-primary`.

## Typography

**Jost** and **Outfit** share the interface. Fallback stack: `Jost, sans-serif`.

- **headline-display:** Jost 30px at weight 400, line height 1, uppercase. Page title (h1).
- **headline-lg:** Jost 23.5px at weight 400, line height 1, uppercase (22px on mobile). Section headings (h2).
- **body-md:** Outfit 16px at weight 300, line height 1.4, tracking 0.025em. Body text.
- **body-sm:** Outfit 13.5px at weight 300, line height 1.4, tracking 0.029em. Secondary and small text.
- **caption:** Outfit 12px at weight 300, line height 1.4, tracking 0.2em. Captions and fine print.
- **label-lg:** Outfit 16px at weight 400, line height 1.4, tracking 0.025em. Large buttons and tabs.
- **label-md:** Jost 13px at weight 400, line height 1, tracking 0.3em, uppercase. Buttons, navigation and labels.
- **label-sm:** Outfit 11px at weight 300, line height 1.4, tracking 0.3em, uppercase. Small labels and badges.

## Layout

Spacing does not follow a strict grid: 48% of measured values are multiples of 4px, so match the measured steps rather than rounding to a grid.

- **Scale:** xs 4px, sm 7.5px, md 15px, lg 20px, xl 60px.
- **Sections:** 60px vertical padding between major sections.
- **Breakpoints:** 320px, 599px, 600px, 650px, 700px, 767.98px, 768px, 769px, 900px, 959px, 991.98px, 1050px, 1140px, 1247.98px, 1287.98px.

## Elevation & Depth

Raised elements use soft drop shadows. The most used recipes:

- `rgba(0, 0, 0, 0.2) 0px 0px 1px 0px`

## Shapes

Corners are square. Measured radii, most used first:

- **none (0px):** measured.

## Components

Measured from the rendered page. Token values reference the tokens above.

- **button-primary (“DOWNLOAD THE APP”):** #111111 fill, #FFFFFF text, 13px/700, padding 11px 20px.
- **button-primary-hover:** background #2B2B2B, text #FFFFFF on hover.
- **button-ghost (“Pause slideshow”):** transparent fill, #FFFFFF text, 16px/400, padding 0px.
- **input-field (“Enter your email”):** #FFFFFF fill, #000000 text, 13.6px/400, padding 10px 45px 10px 0px.
- **link:** transparent fill, #000000 text, padding 0px.

## Do's and Don'ts

- Do use #FFFFFF for the page.
- Do let contrast carry emphasis; primary actions use #111111 on #FFFFFF.
- Do reuse the measured spacing steps (7.5px, 15px, 20px).
- Don't introduce new font families beyond Jost and Outfit.
- Don't add saturated accent colors; the measured palette is almost entirely neutral.
- Don't make interface transitions slower than 0.2s.

## Motion

Interface transitions are quick: 0.2s.

- **Easing:** `ease`.

Generated by [Sitepeel](https://sitepeel.dev/design-md/snitch.co.in/), the free DESIGN.md generator (engine 2026.10.29+f0c146f7cdfd).
