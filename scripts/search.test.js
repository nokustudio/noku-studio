// node scripts/search.test.js
const assert = require('assert');
const { matchesSearch } = require('../products-query.js');
const bench = { title: 'Float Bench', productType: 'bench', tags: [], space: { value: 'Bedroom' }, description: 'Ideal for entryways, bedrooms, or dining.' };
const bed = { title: 'Rod Bed', productType: 'bed', tags: [], description: 'A grounding calm.' };
const stool = { title: 'Stilt Barstool', productType: 'barstool', tags: [], space: { value: 'Dining' }, variants: { edges: [{ node: { title: 'White Ash / Leather - Cognac' } }] } };
const cake = { title: 'Icing Cake stand', productType: 'accessories' };
const yes = [[bed, 'bed'], [bed, 'Beds '], [bed, ''], [bed, 'rod beds'], [bench, 'benches'], [bench, 'benc'], [bench, 'bedroom'], [bench, 'bedrooms'], [stool, 'dining room'], [stool, 'ash'], [stool, 'lea'],
  [stool, 'stools'], [stool, 'leather barstool'], [cake, 'accessory'], [cake, 'accessori'], [cake, 'accessories']];
const no = [[bench, 'bed'], [bench, 'beds'], [bench, 'dining'], [stool, 'teak'], [bed, 'room'], [bed, 'rod bench'], [stool, 'sofa']];
yes.forEach(([p, q]) => assert(matchesSearch(p, q), `"${q}" should find ${p.title}`));
no.forEach(([p, q]) => assert(!matchesSearch(p, q), `"${q}" should not find ${p.title}`));
console.log('search ok');
