# Inventory Predictor

Tells a small shop what to buy today, how much, and how long it can wait. It looks at how fast each product sells, how long the supplier takes and what is already on the way, then shows the arithmetic behind each answer.

**Live demo: [inventory.nathannfs.com](https://inventory.nathannfs.com)** (in Portuguese). On the sign-in page, "Entrar como visitante" opens an invented clothing shop with twelve products and three months of sales, no sign-up. It goes back to the start every day.

![Daily sales of one product, the days it was out of stock and the arithmetic of the next order](docs/product-desktop.png)

The formula fits in one line. Most of the work is in feeding it honest numbers.

## The arithmetic

```
reorder point = sales per day × supplier days + safety stock
suggestion    = sales per day × (supplier days + days to cover) + safety stock − (on hand + ordered)
```

An order is suggested when on hand plus ordered falls to the reorder point, rounded up to whole boxes. It is all in [`src/lib/forecast.ts`](src/lib/forecast.ts), with no database and no framework.

**A day without stock is not a day without demand.** An empty shelf sells zero, and counting that zero makes the forecast shrink, so the shop orders less and runs out again. Those days stay out of the average. They are the pink bars above.

**What was ordered counts as stock.** Otherwise the same purchase is suggested again every morning until the truck arrives.

**Eight whole weeks.** A window that is not a multiple of seven counts some weekdays more than others. Today is left out too, because it is not over.

**The slack comes from the sales themselves.** A product that sells two every day needs less safety stock than one that sells zero or four, even though the average is the same. The shop can type its own number instead.

**The forecast is put to the test on screen.** The app hides the last two weeks, forecasts them with what came before and shows the miss. The demo data is invented, so its error says nothing about a real shop.

## Reading a Shopify store

```mermaid
flowchart LR
    S[Shopify] -- "stock level changed" --> W["POST /api/shopify/webhooks"]
    S -- "new order" --> W
    W --> V{Signature valid?}
    V -- no --> X[401]
    V -- yes --> T["One transaction:<br/>save the delivery id<br/>and apply the change"]
    T --> D[(Postgres)]
```

- **Repeated deliveries.** The delivery id is saved in the same transaction as the change. A repeat finds the id and stops. A failure undoes both, so the next attempt still works.
- **Late deliveries.** Each level carries the time Shopify reported it, and an older number never replaces a newer one.
- **Connecting a store.** A random value in a cookie proves that the same browser started the connection. The account comes from the session, never from the URL.
- **The access token** is stored encrypted with AES-256-GCM.

The rules are in [`src/api/shopify-service.ts`](src/api/shopify-service.ts).

## Bugs that shaped it

An earlier version had these, and each one now has a test or cannot be written anymore:

- The account id came from a request header, so anyone could type another one and read that shop's stock.
- A stock update from Shopify replaced the product's SKU with a generic code, which cut it off from its sales history.
- Nothing saved new sales. The forecast only worked with the sample data.
- A product with zero units showed no "days left" at all, because zero was treated as missing.
- Reconnecting a store reset every lead time the person had typed.

## Run it

You need Node 22, pnpm and Docker.

```sh
pnpm install
cp .env.example .env      # fill in BETTER_AUTH_SECRET
docker compose up -d
pnpm db:migrate
pnpm dev                  # http://localhost:3000
```

Create an account and press "Carregar loja de exemplo", or set the three `DEMO_` variables and run `pnpm db:seed` to get the visitor account.

```sh
pnpm test                 # forecast, orders, Shopify deliveries, isolation between accounts
pnpm typecheck
pnpm lint
```

The tests use the same Postgres and **erase its data**. To keep yours, point `TEST_DATABASE_URL` at another database.

To connect a store, create a Shopify app, fill in the two `SHOPIFY_` variables and use [`shopify.app.example.toml`](shopify.app.example.toml) for the scopes and webhooks.

## Stack

Next.js 16 (App Router), React 19, PostgreSQL with Drizzle, Better Auth, Tailwind, Vitest and Biome.

## What is not here

- The Shopify side is tested with signed requests and made-up replies, not with a real store.
- Canceled orders and refunds are not subtracted from the sales.
- Sales from before the connection are not imported, so a new store needs about four weeks before the forecast can be tested.
- No seasonality: a product that only sells at Christmas will be forecast badly.
- One person per account and one Shopify store per account.

## License

[MIT](LICENSE).
