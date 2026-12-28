import { test, type APIRequestContext, type APIResponse } from '@playwright/test';
import {
  AddressSchema,
  CartCreatedSchema,
  CategoryTreeSchema,
  CustomerSchema,
  ProductPageSchema,
  SearchPageSchema,
  TokenSchema,
  type Address,
  type CategoryNode,
  type Customer,
  type Product,
  type SearchProduct,
} from './schemas';

export type SortOrder =
  | 'name,asc'
  | 'name,desc'
  | 'price,asc'
  | 'price,desc'
  | 'co2_rating,asc'
  | 'co2_rating,desc';

export type ProductQuery = {
  page?: number;
  sort?: SortOrder;
  by_category?: string;
  by_brand?: string;
  /** Price range, for example "price,1,100". */
  between?: string;
  is_rental?: boolean;
};

/** What a customer types to look up an address. */
export type AddressQuery = { country: string; postcode: string; house_number: string };

export type CartItem = { product_id: string; quantity: number };

export type Credentials = { email: string; password: string };

export type ApiCall = { method: string; url: string; status: number; ms: number; body?: unknown };

type Params = Record<string, string | number | boolean>;
type SendOptions = {
  params?: Params;
  data?: unknown;
  /** Access token of a signed-in customer. */
  token?: string;
  /** Keeps the request body out of `calls`, because the report shows them. */
  secret?: boolean;
};

/**
 * Thin client for the Toolshop REST API.
 * Endpoint methods return the raw APIResponse, so tests can check status codes and headers.
 * The typed helpers at the end parse responses for test setup and fail early if setup breaks.
 */
export class ToolshopApi {
  /** Every call this client made. The `api` fixture attaches the list to the report when a test fails. */
  readonly calls: ApiCall[] = [];

  constructor(private readonly request: APIRequestContext) {}

  getProducts(query: ProductQuery = {}) {
    return this.send('GET', '/products', { params: compact(query) });
  }

  /** Same filters as getProducts, but in a JSON body with the HTTP QUERY method. The shop UI uses this call. */
  queryProducts(query: ProductQuery = {}) {
    return this.send('QUERY', '/products', { data: compact(query) });
  }

  getProduct(id: string) {
    return this.send('GET', `/products/${id}`);
  }

  searchProducts(q: string, page = 1) {
    return this.send('GET', '/products/search', { params: { q, page } });
  }

  getCategoryTree() {
    return this.send('GET', '/categories/tree');
  }

  getBrands() {
    return this.send('GET', '/brands');
  }

  createCart() {
    return this.send('POST', '/carts');
  }

  /** The item is `unknown` on purpose: negative tests send invalid items. */
  addToCart(cartId: string, item: unknown) {
    return this.send('POST', `/carts/${cartId}`, { data: item });
  }

  updateQuantity(cartId: string, item: CartItem) {
    return this.send('PUT', `/carts/${cartId}/product/quantity`, { data: item });
  }

  getCart(cartId: string) {
    return this.send('GET', `/carts/${cartId}`);
  }

  removeFromCart(cartId: string, productId: string) {
    return this.send('DELETE', `/carts/${cartId}/product/${productId}`);
  }

  deleteCart(cartId: string) {
    return this.send('DELETE', `/carts/${cartId}`);
  }

  lookUpPostcode(query: AddressQuery) {
    return this.send('GET', '/postcode-lookup', { params: query });
  }

  /** Places an order as a guest. The order is `unknown` on purpose: negative tests send invalid orders. */
  createGuestInvoice(order: unknown) {
    return this.send('POST', '/invoices/guest', { data: order });
  }

  /** The body is `Partial` on purpose: negative tests leave fields out. */
  login(credentials: Partial<Credentials>) {
    return this.send('POST', '/users/login', { data: credentials, secret: true });
  }

  getCurrentUser(token?: string) {
    return this.send('GET', '/users/me', { token });
  }

  logout(token: string) {
    return this.send('GET', '/users/logout', { token });
  }

  // ---- Typed helpers for test setup ----

  async products(query: ProductQuery = {}): Promise<Product[]> {
    return ProductPageSchema.parse(await this.json(await this.getProducts(query))).data;
  }

  /** The products of all pages for these filters. Tests use it as the full catalog, to notice products that a list leaves out. */
  async allProducts(query: Omit<ProductQuery, 'page'> = {}): Promise<Product[]> {
    return everyPage(async (page) => ProductPageSchema.parse(await this.json(await this.getProducts({ ...query, page }))));
  }

  async searchResults(q: string): Promise<SearchProduct[]> {
    return SearchPageSchema.parse(await this.json(await this.searchProducts(q))).data;
  }

  /** The search results of all pages. */
  async allSearchResults(q: string): Promise<SearchProduct[]> {
    return everyPage(async (page) => SearchPageSchema.parse(await this.json(await this.searchProducts(q, page))));
  }

  /** Products that a guest can put in the cart: in stock, not rentals. */
  async buyableProducts(count: number): Promise<Product[]> {
    const buyable = (await this.products()).filter((p) => p.in_stock && !p.is_rental);
    if (buyable.length < count) {
      throw new Error(`Need ${count} buyable products on page 1, found ${buyable.length}`);
    }
    return buyable.slice(0, count);
  }

  async category(slug: string): Promise<CategoryNode> {
    const tree = CategoryTreeSchema.parse(await this.json(await this.getCategoryTree()));
    const found = flatten(tree).find((category) => category.slug === slug);
    if (!found) throw new Error(`Category "${slug}" is not in the category tree`);
    return found;
  }

  async address(query: AddressQuery): Promise<Address> {
    return AddressSchema.parse(await this.json(await this.lookUpPostcode(query)));
  }

  /** Signs in through the API and returns the access token. */
  async accessToken(credentials: Credentials): Promise<string> {
    return TokenSchema.parse(await this.json(await this.login(credentials))).access_token;
  }

  async currentUser(token: string): Promise<Customer> {
    return CustomerSchema.parse(await this.json(await this.getCurrentUser(token)));
  }

  /** Creates a guest cart with the given items and returns its id. */
  async createCartWith(items: CartItem[]): Promise<string> {
    return test.step(
      `Create a guest cart with ${items.length} item(s) via the API`,
      async () => {
        const { id } = CartCreatedSchema.parse(await this.json(await this.createCart(), 201));
        for (const item of items) await this.json(await this.addToCart(id, item));
        return id;
      },
      { box: true },
    );
  }

  /** Returns the JSON body, or throws with the URL, status and body when the status is not the expected one. */
  private async json(response: APIResponse, expectedStatus = 200): Promise<unknown> {
    if (response.status() !== expectedStatus) {
      const body = await response.text();
      throw new Error(`${response.url()} returned ${response.status()}, expected ${expectedStatus}. Body: ${body}`);
    }
    return response.json();
  }

  private async send(method: string, url: string, { token, secret, ...options }: SendOptions = {}): Promise<APIResponse> {
    const started = performance.now();
    const response = await this.request.fetch(url, {
      method,
      ...options,
      ...(token === undefined ? {} : { headers: { Authorization: `Bearer ${token}` } }),
    });
    this.calls.push({
      method,
      url: response.url(),
      status: response.status(),
      ms: Math.round(performance.now() - started),
      ...(options.data === undefined ? {} : { body: secret ? '<hidden>' : options.data }),
    });
    return response;
  }
}

/** Reads page 1 to learn how many pages there are, then reads the other pages. */
async function everyPage<Item>(read: (page: number) => Promise<{ data: Item[]; last_page: number }>): Promise<Item[]> {
  const first = await read(1);
  const rest = await Promise.all(Array.from({ length: first.last_page - 1 }, (_, index) => read(index + 2)));
  return [first, ...rest].flatMap((page) => page.data);
}

function compact(query: ProductQuery): Params {
  const entries = Object.entries(query) as [string, string | number | boolean | undefined][];
  return Object.fromEntries(entries.filter((entry): entry is [string, string | number | boolean] => entry[1] !== undefined));
}

function flatten(nodes: CategoryNode[]): CategoryNode[] {
  return nodes.flatMap((node) => [node, ...flatten(node.sub_categories)]);
}
