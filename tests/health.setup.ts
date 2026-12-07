import { expect, test as setup } from '../src/fixtures';

// Toolshop is a shared public demo. All other projects depend on this check, so when
// the API is down the run stops here with one clear failure.
setup('the Toolshop API answers', async ({ api }) => {
  await expect(await api.getBrands(), 'Toolshop API health check').toHaveStatus(200);
});
