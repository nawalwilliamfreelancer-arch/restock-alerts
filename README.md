# Shopify Back in Stock

"Email me when it's back" for sold-out variants, without a monthly app.

There are two parts:

1. **Theme snippet**: on a sold-out variant it shows an email form. The form is Shopify's own customer form, so the email is saved as a customer with the tag `bis-<variant id>`. Shopify handles spam protection.
2. **Node script**: run it on a schedule (cron, GitHub Actions, a small VPS). It finds every `bis-` tag, checks if that variant has stock again, emails those customers and removes the tag.

## Theme

Copy `theme/snippets/back-in-stock.liquid` and render it under the add to cart button:

```liquid
{% render 'back-in-stock', product: product, variant: product.selected_or_first_available_variant %}
```

When the customer switches variants, the snippet listens for the theme's `variant:change` event (Dawn fires this) and shows or hides itself. If your theme uses a different event name, change it at the bottom of the snippet.

Customers who sign up this way are **not** subscribed to marketing. The form sends `accepts_marketing: false`.

## Script

```bash
npm install
cp .env.example .env   # fill in your store and SMTP details
npm run check:dry      # shows who would be emailed
npm run check
```

The Admin API token needs `read_customers`, `write_customers` and `read_products`. Create it under Settings → Apps → Develop apps.

Each run is logged to `sent.log` so you can see who was emailed and when.

### Cron example

```
*/30 * * * * cd /home/nawal/shopify-back-in-stock && /usr/bin/node src/index.js >> cron.log 2>&1
```

## Limits

- Tag search is capped at 250 customers per variant per run. If more people are waiting, the next run picks up the rest.
- Inventory is checked with `availableForSale`, so "continue selling when out of stock" variants count as available.

## License

MIT
