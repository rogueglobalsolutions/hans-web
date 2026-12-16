/** Public address of the store, for canonical links, share previews, the sitemap and robots.txt. Set STORE_URL in production. */
export function storeUrl(): URL {
  try {
    return new URL(process.env.STORE_URL ?? 'http://localhost:3000')
  } catch {
    return new URL('http://localhost:3000')
  }
}

/** Absolute URL of a store path, e.g. absoluteUrl('/shop'). */
export function absoluteUrl(path: string): string {
  return new URL(path, storeUrl()).toString()
}

/** Pages for a signed-in customer or a checkout step: never worth indexing. */
export const PRIVATE_PATHS = ['/account', '/cart', '/checkout', '/orders', '/login', '/register', '/forgot-password', '/api/']
