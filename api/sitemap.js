// Serves /sitemap.xml (see the rewrite in vercel.json). Products are read live from
// Shopify so new pieces appear without a redeploy; the page list below is static.
const SITE = 'https://www.nokustudio.in';
const SHOP = 'https://6b5390-f8.myshopify.com/api/2024-04/graphql.json';
const TOKEN = '7b62ad5d7d665bebe383ff2d3c36c0b0'; // public Storefront token, same one the site uses

// Page → date it last changed, sent as <lastmod> so Google rechecks pages that changed.
// ponytail: hand-kept list. When you add or edit a page, add it here or bump its date
// (git log -1 --format=%cs -- page.html prints it). A forgotten bump only means Google
// gets no hint to recrawl sooner; never put a date later than the real change. If this
// gets forgotten often, generate the dates from git at deploy instead.
const PAGES = {
  '': '2026-11-26',
  'products': '2026-11-26',
  'projects': '2026-11-26',
  'materials': '2026-11-26',
  'stillness': '2026-11-26',
  'explorations': '2026-11-26',
  'memories': '2026-11-26',
  'about': '2026-11-26',
  'sustainability': '2026-11-26',
  'contact': '2026-11-26',
  'shipping': '2026-11-26',
  'returns': '2026-11-26',
  'privacy': '2026-11-26',
  'terms': '2026-11-26',
  'projects/banyan-house': '2026-11-26',
  'projects/deodar-house': '2026-11-26',
  'projects/mango-house': '2026-11-26',
  'projects/oak-house': '2026-11-26',
  'projects/parijata-house': '2026-11-26',
  'projects/temple-tree-house': '2026-11-26',
};

const QUERY = `{ products(first: 250) { edges { node {
  handle title updatedAt featuredImage { url }
  variants(first: 50) { edges { node { price { amount } } } }
} } } }`;

async function productUrls() {
  const res = await fetch(SHOP, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Shopify-Storefront-Access-Token': TOKEN },
    body: JSON.stringify({ query: QUERY }),
  });
  const json = await res.json();
  return json.data.products.edges
    .map(e => e.node)
    // Same draft/test filter as the products page
    .filter(p => p.featuredImage?.url
      && p.variants.edges.some(v => parseFloat(v.node.price.amount) > 0)
      && !/draft|test/i.test(p.title))
    .map(p => ({ loc: `${SITE}/product?handle=${encodeURIComponent(p.handle)}`, lastmod: p.updatedAt.slice(0, 10) }));
}

const esc = s => s.replace(/&/g, '&amp;');

module.exports = async function handler(req, res) {
  let products = [];
  try {
    products = await productUrls();
  } catch (err) {
    console.error('Sitemap: Shopify fetch failed, serving pages only', err);
  }
  // /products draws its grid from Shopify, so it also changes whenever a product does.
  const newestProduct = products.reduce((d, p) => (p.lastmod > d ? p.lastmod : d), '');
  const urls = [
    ...Object.entries(PAGES).map(([p, d]) => ({
      loc: `${SITE}/${p}`,
      lastmod: p === 'products' && newestProduct > d ? newestProduct : d,
    })),
    ...products,
  ];
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n'
    + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + urls.map(u => `  <url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`).join('\n')
    + '\n</urlset>\n';

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=86400');
  res.status(200).send(xml);
};
