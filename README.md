# Ganesh Furniture Operations

Vue 3, Three.js and Vite. Includes the production build and source project. The interface uses Arial with an ink, violet and copper palette.

## Open the app

1. Extract the ZIP.
2. In the extracted `ganesh-furniture` folder, run `node start.mjs` with Node.js 22 or later.
3. Open `http://127.0.0.1:4173` in Chrome, Edge, Firefox or Safari.
4. Sign in with username `test` and password `test`.

The bundled app runs offline with Node.js installed. The launcher serves static files on your computer. For static hosting, publish the contents of `dist/`.

## Workflows

- **Overview** shows monthly net sales, current on-hand stock, received and outgoing units, branch revenue, activity and reorder alerts.
- **Inventory** supports item creation, editing, deletion where eligible, SKU and category search, store balances and CSV export. Use **Stock movements** to record changes in quantity.
- **Stock movements** records supplier receipts, sales, dispatches and customer returns. Edits and eligible deletions recalculate the stock balance. Transfers create their own related ledger entries.
- **Sales** shows net revenue, gross profit, sales and returns, branch comparisons and CSV export.
- **Stores** breaks out stock, inbound/outbound units and monthly sales for Vijayawada, Guntur, Visakhapatnam, Tirupati and Hyderabad.
- **Transfers** supports creating, editing and deleting planned transfers. Move a transfer to the next stage using the card or its action. Dispatch reduces origin stock. Receipt increases destination stock.
- **Furniture studio** offers interactive rotation, full and parts views, and two native 8K renders.

Store names, contacts and transactions are illustrative. All writes are held in browser local storage on the active origin. The login gate uses session storage and is intended for local evaluation. To restore the initial records, clear site data for the app URL.

## Edit and rebuild

Run `npm ci`, then `npm run dev`. Run `npm run build` to regenerate `dist/`.

Furniture photography was generated for this project and optimized for the browser. The vector brand mark scales to any size. The Oakline 3D model is original Three.js geometry. Its assembled and exploded WebP masters are native 7680 × 4320 renders, with smaller in-app previews.
