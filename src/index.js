import 'dotenv/config';
import { appendFileSync } from 'node:fs';
import { waitingCustomers, variantInfo, removeTag } from './shopify.js';
import { sendRestockEmail } from './mail.js';

const dryRun = process.argv.includes('--dry-run');

for (const key of ['SHOP', 'ADMIN_TOKEN']) {
  if (!process.env[key]) {
    console.error(`Missing ${key} in .env`);
    process.exit(1);
  }
}

const log = (line) => {
  const stamped = `${new Date().toISOString()} ${line}`;
  console.log(stamped);
  if (!dryRun) appendFileSync('sent.log', stamped + '\n');
};

const waiting = await waitingCustomers();
console.log(`${waiting.size} variant(s) have people waiting`);

let sent = 0;

for (const [variantId, customers] of waiting) {
  const variant = await variantInfo(variantId);

  if (!variant) {
    // Variant was deleted. Clean up the tags so they don't pile up.
    for (const c of customers) {
      if (!dryRun) await removeTag(c.id, c.tag);
    }
    log(`variant ${variantId} no longer exists, removed ${customers.length} tag(s)`);
    continue;
  }

  if (!variant.availableForSale) continue;

  for (const c of customers.slice(0, 250)) {
    if (!c.email) continue;
    if (dryRun) {
      console.log(`[dry run] would email ${c.email} about ${variant.product.title}`);
      continue;
    }
    try {
      await sendRestockEmail(c, variant);
      await removeTag(c.id, c.tag);
      log(`sent ${c.email} ${variant.product.title} / ${variant.title}`);
      sent++;
    } catch (err) {
      log(`failed ${c.email}: ${err.message}`);
    }
  }
}

console.log(dryRun ? 'Dry run finished' : `Done, ${sent} email(s) sent`);
