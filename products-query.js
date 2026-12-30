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

  // Catalogue search: every word typed has to match. Names, types and tags match on any part of
  // a word, so results show while typing ("cha", "stool" in "Barstool"). Descriptions match whole
  // words only, or "bed" finds every piece that suits a "bedroom". Plural and singular are the same.
  const words = s => (s || '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const singular = w => w.length < 4 ? w
    : w.replace(/ies$/, 'y').replace(/(ch|sh|ss|x)es$/, '$1').replace(/([^s])s$/, '$1');
  function matchesSearch(p, query) {
    const label = words([p.title, p.productType, ...(p.tags || [])].join(' ')).flatMap(w => [w, singular(w)]);
    const desc = new Set(words(p.description).map(singular));
    return words(query).every(q =>
      label.some(w => w.includes(q) || w.includes(singular(q))) || desc.has(singular(q)));
  }

  const api = { QUERY, isListed, byNewest, byFeatured, matchesSearch };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.NOKU_PRODUCTS = api;
})(this);
