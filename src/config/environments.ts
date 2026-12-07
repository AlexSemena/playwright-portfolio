/**
 * Where the shop runs. The defaults point to the public Toolshop demo.
 * Set BASE_URL and API_URL to test another copy, for example a Toolshop that you run yourself.
 */
export const environment = {
  baseURL: process.env.BASE_URL ?? 'https://practicesoftwaretesting.com',
  apiURL: process.env.API_URL ?? 'https://api.practicesoftwaretesting.com',
};
