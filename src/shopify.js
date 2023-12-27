const { SHOP, ADMIN_TOKEN, API_VERSION = '2025-07' } = process.env;

export async function gql(query, variables = {}) {
  const res = await fetch(`https://${SHOP}/admin/api/${API_VERSION}/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': ADMIN_TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (res.status === 429) {
    await new Promise((r) => setTimeout(r, 2000));
    return gql(query, variables);
  }

  const body = await res.json();
  if (body.errors) {
    throw new Error(JSON.stringify(body.errors));
  }
  return body.data;
}

// tag:bis-* is a prefix search. Each tag is still checked below, since
// search can match more loosely than we want.
export async function waitingCustomers() {
  const byVariant = new Map();
  let cursor = null;

  do {
    const data = await gql(
      `query ($cursor: String) {
        customers(first: 100, after: $cursor, query: "tag:bis-*") {
          pageInfo { hasNextPage endCursor }
          nodes { id email firstName tags }
        }
      }`,
      { cursor }
    );

    for (const c of data.customers.nodes) {
      for (const tag of c.tags) {
        if (!tag.startsWith('bis-')) continue;
        const variantId = tag.slice(4);
        if (!/^\d+$/.test(variantId)) continue;
        if (!byVariant.has(variantId)) byVariant.set(variantId, []);
        byVariant.get(variantId).push({ ...c, tag });
      }
    }

    cursor = data.customers.pageInfo.hasNextPage ? data.customers.pageInfo.endCursor : null;
  } while (cursor);

  return byVariant;
}

export async function variantInfo(variantId) {
  const data = await gql(
    `query ($id: ID!) {
      productVariant(id: $id) {
        id
        title
        availableForSale
        product { title handle onlineStoreUrl featuredImage { url } }
      }
    }`,
    { id: `gid://shopify/ProductVariant/${variantId}` }
  );
  return data.productVariant;
}

export async function removeTag(customerId, tag) {
  const data = await gql(
    `mutation ($id: ID!, $tags: [String!]!) {
      tagsRemove(id: $id, tags: $tags) { userErrors { field message } }
    }`,
    { id: customerId, tags: [tag] }
  );
  const errors = data.tagsRemove.userErrors;
  if (errors.length) throw new Error(errors.map((e) => e.message).join(', '));
}
