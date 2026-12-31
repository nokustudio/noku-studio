// The Shopify query for the /products catalogue, and which results count as real pieces.
// Shared so the browser (products.js) and the server (api/products.js, which renders the
// grid and embeds the result in the page) agree on exactly the same data.
(function (root) {
  const QUERY = `
  query getAllProductsWithMetadata {
    products(first: 100) {
      edges {
        node {
          id
          title
          handle
          description
          productType
          createdAt
          tags
          collections(first: 5) {
            edges {
              node {
                id
                title
                handle
              }
            }
          }
          featuredImage {
            url
            altText
          }
          purchaseMode: metafield(namespace: "custom", key: "purchasemode") { value }
          featured: metafield(namespace: "custom", key: "featured") { value }
          space: metafield(namespace: "custom", key: "space") { value }
          featuredVariant: metafield(namespace: "custom", key: "featured_variant") {
            reference {
              ... on ProductVariant {
                id
                title
                price {
                  amount
                  currencyCode
                }
                image {
                  url
                }
              }
            }
          }
          variants(first: 50) {
            edges {
              node {
                id
                title
                price {
                  amount
                  currencyCode
                }
                image {
                  url
                }
                selectedOptions {
                  name
                  value
                }
              }
            }
          }
        }
      }
    }
  }
`;

  // Leave out draft/test products: no image, every variant priced at zero, or
  // "draft"/"test" in the title.
  function isListed(p) {
    const hasNoImage = !p.featuredImage || !p.featuredImage.url;
    const allVariantsZeroPrice = p.variants?.edges?.length > 0 &&
      p.variants.edges.every(vEdge => parseFloat(vEdge.node.price?.amount || '0') === 0);
    const hasDraftTitle = p.title && (p.title.toLowerCase().includes('draft') || p.title.toLowerCase().includes('test'));
    return !(hasNoImage || allVariantsZeroPrice || hasDraftTitle);
  }

  // Comparators for the catalogue. Fallback products carry neither field and keep their order.
  const byNewest = (a, b) => (b.createdAt || '').localeCompare(a.createdAt || '');
  const isFeatured = p => p.featured?.value === 'true';
  const byFeatured = (a, b) => isFeatured(b) - isFeatured(a) || byNewest(a, b); // the default order

  // Catalogue search: every word typed has to match something. Plural and singular are the same.
  // - name, type, tags: any part of a word, so results show while typing ("cha", "stool" in "Barstool")
  // - wood/fabric options: the start of a word ("lea" finds Leather)
  // - custom.space: whole words only, or "bed" finds every piece set to Bedroom
  // Descriptions are left out on purpose: they mention other furniture and pull in unrelated pieces.
  const words = s => (s || '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const singular = w => w.length < 4 ? w
    : w.replace(/ies$/, 'y').replace(/(ch|sh|ss|x)es$/, '$1').replace(/([^s])s$/, '$1');
  function matchesSearch(p, query) {
    const label = words([p.title, p.productType, ...(p.tags || [])].join(' ')).flatMap(w => [w, singular(w)]);
    const options = words((p.variants?.edges || []).map(e => e.node.title).join(' '));
    const space = p.space?.value ? words(`${p.space.value} room`) : []; // "living room" works too
    return words(query).every(q => [q, singular(q)].some(t =>
      label.some(w => w.includes(t)) || options.some(w => w.startsWith(t)) || space.includes(t)));
  }

  const api = { QUERY, isListed, byNewest, byFeatured, matchesSearch };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.NOKU_PRODUCTS = api;
})(this);
