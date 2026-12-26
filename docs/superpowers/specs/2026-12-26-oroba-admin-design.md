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

## Visual idea: the stock shelf
The login artwork shows the shop as piles of colored cartons. The admin uses the same drawing as information: each color's stock is a pile in that color, one box per carton, and selling lifts the top box off. On the dashboard, piles stand on shelves by category, and one box stands for more cartons when stock grows. On the stock page a pile shows at most 10 boxes and the number tells the rest. Yellow means below the alert limit.
