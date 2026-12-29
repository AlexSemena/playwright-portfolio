/**
 * Load test: 50 guests shop at the same time through the API, from the product list to a full cart.
 * It answers one question: does the shop stay quick and correct when it is busy?
 *
 * `npm run test:load` starts our own copy of the shop and runs this against it.
 */
import { check, sleep } from 'k6';
import http from 'k6/http';
import { Rate } from 'k6/metrics';
import type { Options } from 'k6/options';

// The name of the shop's container. It exists only in the Docker network of our own copy (shop/compose.yml),
// so this test cannot put load on the public shop: that is someone else's server. Do not make it a setting.
const API = 'http://web:8091';

const STEPS = ['product list', 'search', 'product page', 'new cart', 'add to cart', 'open cart', 'delete cart'] as const;

// 95 of 100 requests of each step must be faster than this. The slowest step needs less than 30 ms when nothing is wrong,
// so there is room for a slow machine, and a step that gets 100 ms slower still fails.
const LIMIT_MS = 100;

const finishedJourneys = new Rate('finished_journeys');

export const options: Options = {
  scenarios: {
    guests: {
      executor: 'ramping-vus',
      stages: [
        { duration: '10s', target: 50 },
        { duration: '40s', target: 50 },
        { duration: '10s', target: 0 },
      ],
    },
  },
  // k6 exits with an error when one of these is not met, and that fails the run on GitHub.
  thresholds: {
    http_req_failed: ['rate==0'],
    checks: ['rate==1'],
    finished_journeys: ['rate==1'],
    ...Object.fromEntries(STEPS.map((name) => [`http_req_duration{name:${name}}`, [`p(95)<${LIMIT_MS}`]])),
  },
};

interface Product {
  id: string;
  name: string;
  price: number;
  in_stock: boolean;
}

interface CartItem {
  product_id: string;
  quantity: number;
}

export default function () {
  let finished = false;
  // An answer that is not JSON stops the journey with an exception. k6 only logs it, so count it here.
  try {
    guestJourney();
    finished = true;
  } finally {
    finishedJourneys.add(finished);
    look(); // also after an error, so that a broken shop does not get thousands of requests a second
  }
}

// The shop keeps every answer about products in a cache for 5 minutes. If all guests asked for the same product,
// the test would measure the cache and miss a slow database query, so each guest picks a price, a product and a search.
// The second run within 5 minutes still finds many searches and product pages in the cache. CI starts with an empty one.
function guestJourney() {
  const minPrice = Number((Math.random() * 100).toFixed(2));
  const list = http.get(`${API}/products?between=price,${minPrice},200&sort=price,asc`, step('product list'));
  const products = list.json('data') as unknown as Product[];
  check(products, { 'product list has only prices in the range': (all) => all.every(({ price }) => price >= minPrice) });
  const inStock = products.filter(({ in_stock }) => in_stock);
  const product = inStock[random(inStock.length)];
  if (!product) throw new Error('The product list has no product in stock');
  look();

  // The guest types the first word of the name, or only its first letters.
  const word = product.name.split(/\W/)[0];
  const search = http.get(`${API}/products/search?q=${word.slice(0, 4 + random(word.length))}`, step('search'));
  const found = search.json('data') as unknown as Product[];
  check(found, { 'search finds the product': (all) => all.some(({ id }) => id === product.id) });
  look();

  const page = http.get(`${API}/products/${product.id}`, step('product page'));
  check(page, { 'product page shows the product': (response) => response.json('id') === product.id });
  look();

  const cart = `${API}/carts/${http.post(`${API}/carts`, null, step('new cart')).json('id') as string}`;
  http.post(cart, JSON.stringify({ product_id: product.id, quantity: 1 }), step('add to cart'));
  const items = http.get(cart, step('open cart')).json('cart_items') as unknown as CartItem[];
  check(items, {
    'cart has the product once, and nothing else': (all) =>
      all.length === 1 && all[0].product_id === product.id && all[0].quantity === 1,
  });
  http.del(cart, null, step('delete cart'));
}

/** Headers, and one name for each step: without it k6 reports every product and cart as its own request. */
function step(name: (typeof STEPS)[number]) {
  return { headers: { 'Content-Type': 'application/json' }, tags: { name } };
}

/** A guest looks at the page for 0.5 to 1.5 seconds before the next step. */
function look() {
  sleep(0.5 + Math.random());
}

/** A whole number from 0 up to `count`, without `count` itself. */
function random(count: number) {
  return Math.floor(Math.random() * count);
}
