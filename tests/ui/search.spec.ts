import { expect, test } from '../../src/fixtures';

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

  test('shows a message when nothing matches', async ({ homePage }) => {
    await homePage.open();
    await homePage.search('zzzqqq');

    await expect(homePage.noResults).toHaveText('There are no products found.');
    await expect(homePage.searchResultCount).toHaveText("0 products found for 'zzzqqq'");
    await expect(homePage.productNames).toHaveCount(0);
  });
});
