import { BrandListSchema, CategoryTreeSchema, type CategoryNode } from '../../src/api/schemas';
import { expect, test } from '../../src/fixtures';

/** Children whose parent_id does not point to the node they are nested in. */
function wrongParentLinks(nodes: CategoryNode[]): string[] {
  return nodes.flatMap((parent) => [
    ...parent.sub_categories.filter((child) => child.parent_id !== parent.id).map((child) => child.slug),
    ...wrongParentLinks(parent.sub_categories),
  ]);
}

test.describe('Catalog API', { tag: '@api' }, () => {
  test('the category tree matches its schema and links children to parents', async ({ api }) => {
    const response = await api.getCategoryTree();

    await expect(response).toHaveStatus(200);
    const body: unknown = await response.json();
    expect(body).toMatchSchema(CategoryTreeSchema);

    const tree = CategoryTreeSchema.parse(body);
    expect(tree.length).toBeGreaterThan(0);
    expect(tree.filter((root) => root.parent_id !== null).map((root) => root.slug)).toEqual([]);
    expect(wrongParentLinks(tree)).toEqual([]);
  });

  test('brands match their schema and have unique ids', async ({ api }) => {
    const response = await api.getBrands();

    await expect(response).toHaveStatus(200);
    const body: unknown = await response.json();
    expect(body).toMatchSchema(BrandListSchema);

    const brands = BrandListSchema.parse(body);
    expect(new Set(brands.map((brand) => brand.id)).size).toBe(brands.length);
    // Other people also add brands on this shared demo, so check only the two seeded ones.
    expect(brands.map((brand) => brand.name)).toEqual(
      expect.arrayContaining(['ForgeFlex Tools', 'MightyCraft Hardware']),
    );
  });
});
