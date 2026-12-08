# VANYA ATELIER - Design System

Storefront and admin design system, v2. Tokens live in `public/css/style.css`
(`:root`), components use the `vn-` class prefix. Informed by the measured
references in `design-references/` (Site Peel DESIGN.md files where the tool
could read the site; see SOURCES.md for per-site provenance).

## Tokens
- Surfaces: `--bg #FFFFFF`, `--surface #F5F5F6`, `--surface-warm #F4F1EC` (image placeholders)
- Text: `--ink #1B1B1F`, `--ink-2 #53565F`, `--ink-3 #8B8E98`
- Lines: `--line #E8E8EB` hairlines (marketplace pattern)
- Brand: `--accent #C22E4A` (crimson, original), `--success #0E8A5F` (rating pills), `--gold #9E7B4F` (admin marks)
- Radius: 4px standard, 8px panels, pill for badges (per measured norms)
- Type: Inter (UI), Cormorant Garamond (brand display only)

## Patterns adopted from references
- Price-forward product cards: brand caps, one-line name, green rating pill, bold price + struck MRP + accent discount (Flipkart/Myntra/Meesho convention)
- Prominent header search that actually queries the catalog (`/collections.html?search=`)
- Sticky header + category nav strip with accent active underline
- Dense responsive grid: 2 / 3 / 4 columns
- Hairline separators, tonal surfaces, no heavy shadows
- Admin: light data-first workspace (KPI cards, tables), dark identity sidebar

## Rules
- No Tailwind CDN on storefront or admin; everything compiles from `style.css` (tryon.html is the one exception: functional dark camera UI kept intact)
- One accent; never introduce a second CTA color
- Indian formatting: INR via `Vanya.formatINR`, en-IN dates
