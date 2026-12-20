# Ridgeline Coffee

[Open the live demo](https://abanxiddiqui.github.io/ridgeline-coffee/)

Choose a roast, customize the grind and place a sample pickup order. Open My orders to check the receipt. No real payments or orders are submitted. Changes stay in this browser only. Use fictional data. The instructions below run the full Node.js and SQLite version locally.

A sample Karachi roastery storefront and staff console. Built with JavaScript, Node.js 24 and SQLite. No dependency installation or external accounts required.

## Run

Use Node.js 24 or newer. Run `npm test` and `npm start`, then visit http://127.0.0.1:3000. No build step. For staff access set the ADMIN_KEY environment variable to a random string of at least 16 characters before starting. On PowerShell use `$env:ADMIN_KEY = [guid]::NewGuid().ToString()` and view the generated local key with `$env:ADMIN_KEY`. Never commit it.

## Try the workflow

1. Filter by roast, choose a grind and quantity with the plus button and place a pickup order with a fictional name.
2. Open Staff access in the footer. Restock coffee or move the order through Roasting, Ready and Collected.
3. Reopen My orders in the original browser to check status.

The server calculates totals in whole Pakistani rupees and decrements stock inside a single transaction. Stale queue updates return HTTP 409. Browser storage holds the cart and the last 20 receipt IDs. Treat receipt IDs as private. The staff queue shows the newest 100 orders.

## Scope

Independent portfolio demo with fictional products and no payment processing or real pickup location. Runs on loopback. PORT and DB_FILE override port 3000 and coffee.sqlite. Tests use a separate in-memory database. The full server requires a Node host with persistent disk. Before public use add individual staff accounts, rate limiting, order abuse controls, backups and TLS. Space Grotesk font licensing is included in OFL.txt.
