---
version: alpha
name: Myntra
description: "Light fashion interface measured directly from myntra.com in Chrome (Site Peel web generator could not read the page - too heavy; measured with the same method: computed styles from the live rendered page)."
source: measured directly via Chrome DevTools protocol, 2026-12-08
colors:
  background: "#FFFFFF"
  surface: "#EAEAEC"
  on-surface: "#282C3F"
  text-primary: "#282C3F"
  text-secondary: "#696B79"
  text-muted: "#94969F"
  accent: "#FF3F6C"
  accent-alt: "#EE5F73"
  success-teal: "#0DB7AF"
  promo-pink: "#FB56C1"
  warning: "#F26A10"
  gold: "#F2C210"
typography:
  font-family: "Figtree, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
  base-size: 16px
  common-sizes: [16px, 14px, 15px, 12px, 24px]
  weight-heading: 700
  weight-body: 400
spacing:
  card-gap: 16px
  section-gap: 32px
radius:
  small: 2px
  card: 4px
  pill: 50%
patterns:
  - Dense product grid, 4-5 cards per row on desktop
  - Card: image, brand name (bold, small), product name (muted, one line), price row with discount % in accent
  - Accent pink reserved for price-discount, CTAs and sale badges
  - Minimal borders; separation by whitespace and tonal surfaces
---
