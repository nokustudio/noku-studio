// node scripts/search.test.js
const assert = require('assert');
const { matchesSearch } = require('../products-query.js');
const bench = { title: 'Float Bench', productType: 'bench', tags: [], description: 'Ideal for entryways, bedrooms, or dining.' };
const bed = { title: 'Rod Bed', productType: 'bed', tags: [], description: 'A grounding calm.' };
const stool = { title: 'Stilt Barstool', productType: 'barstool', tags: ['leather'], description: '' };
const cake = { title: 'Icing Cake stand', productType: 'accessories' };
const yes = [[bed, 'bed'], [bed, 'Beds '], [bed, ''], [bed, 'rod beds'], [bench, 'benches'], [bench, 'benc'], [bench, 'bedroom'],
  [stool, 'stools'], [stool, 'leather barstool'], [cake, 'accessory'], [cake, 'accessori'], [cake, 'accessories']];
const no = [[bench, 'bed'], [bench, 'beds'], [bed, 'rod bench'], [stool, 'sofa']];
yes.forEach(([p, q]) => assert(matchesSearch(p, q), `"${q}" should find ${p.title}`));
no.forEach(([p, q]) => assert(!matchesSearch(p, q), `"${q}" should not find ${p.title}`));
console.log('search ok');
