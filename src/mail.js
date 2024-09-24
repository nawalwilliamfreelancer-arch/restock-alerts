import nodemailer from 'nodemailer';

const transport = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
});

const escape = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function sendRestockEmail(customer, variant) {
  const product = variant.product;
  const name = product.title + (variant.title !== 'Default Title' ? ` (${variant.title})` : '');
  const url = product.onlineStoreUrl || `https://${process.env.SHOP}/products/${product.handle}`;
  const variantUrl = `${url}?variant=${variant.id.split('/').pop()}`;

  return transport.sendMail({
    from: process.env.MAIL_FROM,
    to: customer.email,
    subject: `${product.title} is back in stock`,
    text: `Hi${customer.firstName ? ' ' + customer.firstName : ''},\n\n${name} is back in stock.\n\n${variantUrl}\n\nStock can go quickly, so grab it while you can.`,
    html: `
      <p>Hi${customer.firstName ? ' ' + escape(customer.firstName) : ''},</p>
      <p><strong>${escape(name)}</strong> is back in stock.</p>
      ${product.featuredImage ? `<p><img src="${product.featuredImage.url}&width=400" width="200" alt=""></p>` : ''}
      <p><a href="${variantUrl}">Shop now</a></p>
      <p style="color:#777;font-size:12px">You asked us to let you know when this item was available again.</p>
    `,
  });
}
