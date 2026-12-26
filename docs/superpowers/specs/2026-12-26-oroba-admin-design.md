# Oroba admin: design

**Why:** the shop sells shoes wholesale and needs one simple place to manage its items and see what is left in stock. Selling a carton must take one tap.

**Step one (this app):** Angular front end only, Arabic only, right to left. Data is saved in the browser. The backend comes later and replaces `src/app/store.ts` and `src/app/auth.ts`.

## Rules
- A carton is 5 pairs: one color, one pair of each of 5 following sizes. Carton price = pair price × 5.
- Stock is counted in whole cartons per color and never goes below zero.
- A color is low when its stock is under the item's own alert limit (default 10).
- Every stock change is written to the history. Stock count (تسوية) takes the number actually counted and records the difference.
- Changes apply at once and can be undone for 10 seconds, instead of asking for confirmation.
- A color that still has stock cannot be taken off an item. A category, brand, color or size range that is in use cannot be deleted. Renaming one renames it everywhere.

## Screens
Login, dashboard, items, add/edit item, categories and attributes, stock. Approved on the design canvas on 2026-12-26.

## Not in this step
Real accounts, roles, customers, invoices, several people sharing the same data. The login accepts any name and password until the backend exists.

## Approaches considered
- **Angular with our own Metronic-like styles (chosen):** no license, full control over Arabic layout.
- Buying Metronic: more ready-made parts, but a paid license and far more than this shop needs.

## Look: Metronic Store Inventory
The admin pages follow Metronic's own shoe store demo (https://keenthemes.com/metronic/concepts/vite/store-inventory): a light sidebar with groups that open and a fold button, a top bar with the page path, search and the low stock bell, white bordered cards, soft state labels, and tables with a product picture in each row. The first redesign drew stock as piles of cartons; it was dropped because it did not look modern or like Metronic. The carton artwork stays on the login page only.

- Sales chart: cartons sold per day for 7 or 30 days, compared with the same number of days before when there were sales then. Time runs right to left.
- States: green available, yellow low, red sold out, always with a word or number.
- The chart is our own small SVG component, so there is no chart library to load.
