import { expect, test } from '../../src/fixtures';
import { PRODUCTS_PER_PAGE } from '../../src/pages/home.page';
import { wordStartingWith } from '../../src/utils/text';

test.describe('Search', { tag: '@ui' }, () => {
  test('shows only the products that match the search term', { tag: '@smoke' }, async ({ homePage, api }) => {
    const term = 'pliers';
    const expected = (await api.searchResults(term)).map((product) => product.name);
    // Guard against a test that passes on an empty or wrong list.
    expect(expected.length).toBeGreaterThan(0);
    expect(expected.filter((name) => !name.toLowerCase().includes(term))).toEqual([]);

    await homePage.open();
    await homePage.search(term);

    await expect(homePage.productNames).toHaveText(expected);
  });

  test('leaves out no product with the search term in its name', async ({ homePage, api }) => {
    const term = 'pliers';
    // The expected names come from the full catalog, not from the search, so a search that loses products fails here.
    const expected = (await api.allProducts())
      .map((product) => product.name)
      .filter((name) => wordStartingWith(term).test(name));
    expect(expected.length, 'matching products in the catalog').toBeGreaterThan(1);

    await homePage.open();
    await homePage.search(term);

    await expect(homePage.searchResultCount).toHaveText(`${expected.length} products found for '${term}'`);
    // The page shows the first results only, so with many matches it must be full. The API test checks the other pages.
    await expect(async () => {
      const names = await homePage.names();
      expect(names, 'names on the page').toHaveLength(Math.min(expected.length, PRODUCTS_PER_PAGE));
      expect(names.filter((name) => !expected.includes(name)), 'names that do not belong here').toEqual([]);
    }).toPass({ timeout: 10_000 });
  });

  test('shows a message when nothing matches', async ({ homePage }) => {
    await homePage.open();
    await homePage.search('zzzqqq');

    await expect(homePage.noResults).toHaveText('There are no products found.');
    await expect(homePage.searchResultCount).toHaveText("0 products found for 'zzzqqq'");
    await expect(homePage.productNames).toHaveCount(0);
  });
});
