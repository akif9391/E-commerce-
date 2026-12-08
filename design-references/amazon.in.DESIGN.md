---
version: alpha
name: Amazon.in
description: "Light interface measured from amazon.in: Arial type, dark orange accents, tonal surfaces and 4px corners."
colors:
  background: "#FFFFFF"
  surface: "#FFFFFF"
  on-surface: "#0F1111"
  on-background: "#0F1111"
  on-surface-strong: "#000000"
  surface-container-low: "#F0F2F2"
  outline: "#A7ACB2"
  primary: "#A53104"
  on-primary: "#FFFFFF"
  secondary: "#2162A1"
typography:
  body-md:
    fontFamily: Arial
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.33
  body-lg:
    fontFamily: Arial
    fontSize: 18px
    fontWeight: 700
    lineHeight: 1.33
  body-sm:
    fontFamily: Arial
    fontSize: 14px
    fontWeight: 400
    lineHeight: 0.86
  caption:
    fontFamily: Arial
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.17
  label-md:
    fontFamily: Arial
    fontSize: 14px
    fontWeight: 700
    lineHeight: 1.43
rounded:
  sm: 4px
  md: 8px
  lg: 16px
  full: 9999px
spacing:
  xs: 2px
  sm: 5px
  md: 10px
  lg: 20px
  gutter: 10px
components:
  button-ghost:
    textColor: "{colors.secondary}"
    typography: "{typography.body-sm}"
    rounded: 0px
    padding: 0px
  input-field:
    textColor: "#111111"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 7px 10px 10px 0px
  card:
    backgroundColor: "{colors.surface-container-low}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.sm}"
    padding: 2px 10px 3px 10px
  link:
    textColor: "{colors.on-primary}"
---

# Amazon.in Design System

## Overview

Amazon.in describes itself as: “Amazon.in: Online Shopping India - Buy mobiles, laptops, cameras, books, watches, apparel, shoes and e-Gift Cards. Free Shipping & Cash on Delivery Available.” The interface is light, built on **White (#FFFFFF)** with **Charcoal (#0F1111)** text, and **Dark Orange (#A53104)** as the main accent.

Type is set in **Arial**. Headlines run large; body text is 15px. Depth comes from soft drop shadows. Corners are mostly 4px.

Measured from [amazon.in](https://www.amazon.in/) on November 30, 2026 at 1440×900 and 390×844 from 388 rendered elements. Values are computed styles from the live page, not the original source files.

## Colors

The palette has 8 roles.

- **White (#FFFFFF):** Page background, seen 3 times. Token `background`, CSS `--nav-search-labels`.
- **Charcoal (#0F1111):** Primary text and headings, seen 25 times. Token `on-surface`, CSS `--__dChw-LQy8wPafIsw4B`.
- **Near Black (#000000):** Headings and emphasis, seen 10 times. Token `on-surface-strong`.
- **Mist (#F0F2F2):** Raised areas one step from the page, seen 14 times. Token `surface-container-low`.
- **Cool Gray (#A7ACB2):** Borders and dividers, seen 4 times. Token `outline`.
- **Dark Orange (#A53104):** Brand color in logos and imagery. Token `primary`.
- **White (#FFFFFF):** Text and icons on primary. Token `on-primary`.
- **Blue (#2162A1):** Accent in text, fills and borders, seen 6 times. Token `secondary`.

## Typography

**Arial** carries the whole interface. Fallback stack: `Arial, sans-serif`. Other loaded fonts: Amazon Ember Modern Display, VideoJS.

- **body-md:** Arial 15px at weight 400, line height 1.33. Body text.
- **body-lg:** Arial 18px at weight 700, line height 1.33. Lead paragraphs.
- **body-sm:** Arial 14px at weight 400, line height 0.86. Secondary and small text.
- **caption:** Arial 12px at weight 400, line height 1.17. Captions and fine print.
- **label-md:** Arial 14px at weight 700, line height 1.43. Buttons, navigation and labels.

## Layout

Spacing does not follow a strict grid: 29% of measured values are multiples of 4px, so match the measured steps rather than rounding to a grid.

- **Scale:** xs 2px, sm 5px, md 10px, lg 20px.
- **Gaps:** 10px is the most common gap in flex and grid layouts.

## Elevation & Depth

Raised elements use soft drop shadows. The most used recipes:

- `rgba(15, 17, 17, 0.15) 0px 2px 5px 0px`
- `rgba(15, 17, 17, 0.5) 0px 0px 14px 0px`

## Shapes

Most elements use 4px corners. Measured radii, most used first:

- **sm (4px):** 84 elements.
- **lg (16px):** 16 elements.
- **md (8px):** 8 elements.
- **full (9999px):** 4 elements.

## Components

Measured from the rendered page. Token values reference the tokens above.

- **button-ghost (“Show/Hide shortcuts shift + alt ”):** transparent fill, #2162A1 text, 14px/400, padding 0px.
- **input-field (“Search Amazon.in”):** transparent fill, #111111 text, 15px/400, 8px radius, padding 7px 10px 10px 0px.
- **card:** #F0F2F2 fill, #0F1111 text, 14px/400, 4px radius, padding 2px 10px 3px 10px.
- **link:** transparent fill, #FFFFFF text, padding 0px.

## Do's and Don'ts

- Do use #FFFFFF for the page and lift surfaces in small steps: #F0F2F2.
- Do keep text in 2 levels: #0F1111, #000000.
- Do use #A53104 as the brand accent: header, logo and key highlights.
- Do reuse the measured spacing steps (5px, 10px, 20px).
- Do use 4px corners on most elements; larger surfaces also use 16px and 8px.
- Don't introduce new font families beyond Arial.
- Don't use #A53104 for large backgrounds or body text.
- Don't make interface transitions slower than 0.1s.

## Motion

Interface transitions are quick: 0.1s.

- **Easing:** `linear`.
- **Reduced motion:** the page responds to `prefers-reduced-motion`.

Generated by [Sitepeel](https://sitepeel.dev/design-md/amazon.in/), the free DESIGN.md generator (engine 2026.10.29+f0c146f7cdfd).
