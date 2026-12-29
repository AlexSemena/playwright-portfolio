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

// 95 of 100 requests of each step must be faster than this. That is about 4 times what the slowest step needs
// when nothing is wrong: enough room for a slow machine, and a shop that gets 100 ms slower still fails.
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
  in_stock: boolean;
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

function guestJourney() {
  const products = http.get(`${API}/products`, step('product list')).json('data') as unknown as Product[];
  const product = products.find(({ in_stock }) => in_stock);
  if (!product) throw new Error('The product list has no product in stock');
  look();

  const word = encodeURIComponent(product.name.split(' ')[0]);
  const found = http.get(`${API}/products/search?q=${word}`, step('search')).json('data') as unknown as Product[];
  check(found, { 'search finds the product': (list) => list.some(({ id }) => id === product.id) });
  look();

  const page = http.get(`${API}/products/${product.id}`, step('product page'));
  check(page, { 'product page shows the product': (response) => response.json('id') === product.id });
  look();

  const cart = `${API}/carts/${http.post(`${API}/carts`, null, step('new cart')).json('id') as string}`;
  http.post(cart, JSON.stringify({ product_id: product.id, quantity: 2 }), step('add to cart'));
  const opened = http.get(cart, step('open cart'));
  check(opened, { 'cart has 2 of the product': (response) => response.json('cart_items.0.quantity') === 2 });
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
