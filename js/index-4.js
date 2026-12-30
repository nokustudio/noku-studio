// Moved out of index.html so the site's CSP can forbid inline scripts.
// ════════ DRAFT: Our Pieces — every product except the four in the hero, live from Shopify ════════
(function () {
  const HERO = ['lounge-chair', 'sofa-2', 'round-dining-chair', 'barstool'];
  const section = document.getElementById('our-pieces'), grid = section.querySelector('.op-grid');
  const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
  const query = `{ products(first: 100, sortKey: CREATED_AT, reverse: true) { edges { node { handle title productType featuredImage { url } images(first: 12) { edges { node { url } } }
    featured: metafield(namespace: "custom", key: "featured") { value }
    priceRange { minVariantPrice { amount } }
    featuredVariant: metafield(namespace: "custom", key: "featured_variant") { reference { ... on ProductVariant { title image { url } } } }
    variants(first: 50) { edges { node { title image { url } } } } } } } }`;
  // the card the products page draws: products.js renderProductsGrid() picks the variant the same way
  const cardVariant = p => p.featuredVariant?.reference || (p.variants.edges.find(e => e.node.image?.url) || p.variants.edges[0])?.node;

  // Solid backdrop or room shot? Reads a tiny copy's top edge and upper sides (furniture and floor
  // shadows sit lower) and measures how much the colour varies. Measured 2026-12-30 over the whole
  // catalogue: solid backdrops score 0-5.2, room shots 15 and up.
  const isSolid = async url => {
    try {
      const w = 80, h = 100, img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = sizeShopifyImage(url, w, h);
      await img.decode();
      const ctx = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);      // transparent cutouts count as solid
      ctx.drawImage(img, 0, 0, w, h);
      const d = ctx.getImageData(0, 0, w, h).data, px = [];
      for (let x = 0; x < w; x++) px.push(w + x, 3 * w + x);
      for (let y = 0; y < h * 2 / 3; y++) px.push(y * w + 1, y * w + w - 2);
      return [0, 1, 2].every(c => {
        const v = px.map(i => d[i * 4 + c]), mean = v.reduce((a, b) => a + b) / v.length;
        return Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length) < 10;
      });
    } catch (e) { return true; }      // can't tell: keep the photo
  };
  const cardPhoto = p => cardVariant(p)?.image?.url || p.featuredImage.url;
  // the card's usual photo if its backdrop is solid, else the first solid one in the gallery
  const solidPhoto = async p => {
    for (const url of new Set([cardPhoto(p), ...p.images.edges.map(e => e.node.url)])) if (await isSolid(url)) return url;
  };

  fetchFromShopify(query).then(async data => {
    const all = (data?.data?.products?.edges || []).map(e => e.node);
    // one piece per category: its newest custom.featured piece, else its newest, skipping any
    // without a solid-background photo. Categories the hero doesn't already show go first,
    // featured ones leading; one row of four
    const isFeatured = p => p.featured?.value === 'true';
    const type = p => (p.productType || p.handle).toLowerCase().trim();
    const heroTypes = all.filter(p => HERO.includes(p.handle)).map(type), groups = new Map();
    all
      .filter(p => !HERO.includes(p.handle) && p.featuredImage && +p.priceRange.minVariantPrice.amount > 0)   // skips unpriced placeholders
      .sort((a, b) => isFeatured(b) - isFeatured(a))   // stable, so each half stays newest first
      .sort((a, b) => heroTypes.includes(type(a)) - heroTypes.includes(type(b)))
      .forEach(p => groups.set(type(p), [...(groups.get(type(p)) || []), p]));
    const picks = await Promise.race([new Promise(r => setTimeout(r, 5000, [])), Promise.all([...groups.values()].map(async group => {
      for (const p of group) { const photo = await solidPhoto(p); if (photo) return { ...p, photo }; }
    }))]);
    let items = picks.filter(Boolean).slice(0, 4);
    // over 5s, or no photo passes (some privacy browsers scramble canvas pixels): show the row unchecked
    if (!items.length) items = [...groups.values()].slice(0, 4).map(([p]) => ({ ...p, photo: cardPhoto(p) }));
    if (!items.length) { grid.hidden = true; return; }       // offline: the See all button still leads on
    grid.innerHTML = items.map((p, i) => `
      <a class="product-card" href="product?handle=${encodeURIComponent(p.handle)}" style="--i:${i % 4}">
        <div class="product-card-img-wrap"><img src="${safeUrl(sizeShopifyImage(p.photo, 800, 1000))}" alt="${escHtml(p.title)}" loading="lazy" decoding="async" width="800" height="1000"></div>
        <div class="product-card-body">
          <div class="product-card-header-row"><h3 class="product-name">${escHtml(p.title)}</h3><span class="product-price">From ${inr(p.priceRange.minVariantPrice.amount)}</span></div>
          <div class="product-card-footer-row"><span class="product-materials">${escHtml(cardVariant(p)?.title || '')}</span></div>
        </div>
      </a>`).join('');
    // cards rise in as each row scrolls into view
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    grid.querySelectorAll('.product-card').forEach(c => io.observe(c));
  });
})();
