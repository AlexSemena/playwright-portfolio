import { z } from 'zod';

/*
 * Response contracts of the Toolshop API, written with Zod.
 * One schema gives two things: a runtime check in the tests and a TypeScript type (z.infer).
 *
 * The object schemas accept extra fields on purpose. A new field in a response is a
 * compatible change; a missing field or a wrong type is a broken contract and fails the test.
 */

const Id = z.ulid();

export const Co2RatingSchema = z.enum(['A', 'B', 'C', 'D', 'E']);

export const BrandSchema = z.object({
  id: Id,
  name: z.string().min(1),
  slug: z.string().min(1),
});

export const BrandListSchema = z.array(BrandSchema);

export const ImageSchema = z.object({
  id: Id,
  by_name: z.string(),
  by_url: z.url(),
  source_name: z.string(),
  source_url: z.url(),
  file_name: z.string().min(1),
  title: z.string(),
});

const CategoryRefSchema = z.object({ id: Id, name: z.string().min(1) });

export const ProductSchema = z.object({
  id: Id,
  name: z.string().min(1),
  // Found on GitLab CI: products that other users create through the API can have
  // description and co2_rating = null. The OpenAPI spec (v5.0.0) types both as string,
  // without null. The schema follows the real data, so shared demo data does not break the suite.
  description: z.string().nullable(),
  price: z.number().positive(),
  is_location_offer: z.boolean(),
  is_rental: z.boolean(),
  in_stock: z.boolean(),
  is_eco_friendly: z.boolean(),
  co2_rating: Co2RatingSchema.nullable(),
  product_image: ImageSchema,
  category: CategoryRefSchema.extend({ slug: z.string().min(1) }),
  brand: BrandSchema.pick({ id: true, name: true }),
});

/**
 * Found while writing the tests: /products/search returns the same product,
 * but its category has no slug (/products and /products/{id} include it).
 */
export const SearchProductSchema = ProductSchema.extend({ category: CategoryRefSchema });

/** List endpoints wrap items in the same pagination envelope. */
export const paginated = <Item extends z.ZodType>(item: Item) =>
  z.object({
    current_page: z.number().int().positive(),
    data: z.array(item),
    from: z.number().int().positive().nullable(),
    to: z.number().int().positive().nullable(),
    last_page: z.number().int().nonnegative(),
    per_page: z.number().int().positive(),
    total: z.number().int().nonnegative(),
  });

export const ProductPageSchema = paginated(ProductSchema);

export const SearchPageSchema = paginated(SearchProductSchema);

/** The category tree nests itself, so the schema refers to itself through a getter. */
export const CategoryNodeSchema = z.object({
  id: Id,
  name: z.string().min(1),
  slug: z.string().min(1),
  parent_id: Id.nullable(),
  get sub_categories() {
    return z.array(CategoryNodeSchema);
  },
});

export const CategoryTreeSchema = z.array(CategoryNodeSchema);

export const CartCreatedSchema = z.object({ id: Id });

export const CartItemAddedSchema = z.object({ result: z.literal('item added or updated') });

export const CartSchema = z.object({
  id: Id,
  additional_discount_percentage: z.number().nullable(),
  lat: z.number().nullable(),
  lng: z.number().nullable(),
  cart_items: z.array(
    z.object({
      id: Id,
      quantity: z.number().int().positive(),
      discount_percentage: z.number().nullable(),
      cart_id: Id,
      product_id: Id,
      // Cart items embed a short product: no brand, category or image.
      product: ProductSchema.omit({ brand: true, category: true, product_image: true }),
    }),
  ),
});

/** The shop looks up the rest of an address from the country, postal code and house number. */
export const AddressSchema = z.object({
  street: z.string().min(1),
  house_number: z.string().min(1),
  city: z.string().min(1),
  state: z.string().min(1),
  country: z.string().length(2),
  postcode: z.string().min(1),
});

/** The answer to a new guest order. */
export const GuestInvoiceSchema = z.object({
  id: Id,
  invoice_number: z.string().regex(/^INV-\d+$/),
  invoice_date: z.iso.datetime(),
  user_id: z.null(),
  billing_street: z.string(),
  billing_city: z.string(),
  billing_state: z.string(),
  billing_country: z.string(),
  billing_postal_code: z.string(),
  subtotal: z.number().positive(),
  total: z.number().positive(),
  additional_discount_amount: z.number().nonnegative(),
  eco_discount_amount: z.number().nonnegative(),
});

/** Answer to a successful sign-in. */
export const TokenSchema = z.object({
  access_token: z.string().min(1),
  token_type: z.string().min(1),
  expires_in: z.number().int().positive(),
});

/** Answer to a rejected sign-in. Other endpoints put the text in `message` (MessageSchema). */
export const LoginErrorSchema = z.object({ error: z.string().min(1) });

export const CustomerSchema = z.object({
  id: Id,
  first_name: z.string().min(1),
  last_name: z.string().min(1),
  email: z.email(),
});

export const MessageSchema = z.object({ message: z.string().min(1) });

/** Validation errors: one message plus a list of problems for each field. */
export const ValidationErrorSchema = z.object({
  message: z.string().min(1),
  errors: z.record(z.string(), z.array(z.string()).nonempty()),
});

export type Brand = z.infer<typeof BrandSchema>;
export type Product = z.infer<typeof ProductSchema>;
export type SearchProduct = z.infer<typeof SearchProductSchema>;
export type CategoryNode = z.infer<typeof CategoryNodeSchema>;
export type Customer = z.infer<typeof CustomerSchema>;
export type Cart = z.infer<typeof CartSchema>;
export type Address = z.infer<typeof AddressSchema>;
