import type { MetadataRoute } from 'next'
import { absoluteUrl, PRIVATE_PATHS } from '@/lib/site'

// Search engines may crawl the catalog and info pages; account, cart and checkout stay out.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: PRIVATE_PATHS },
    sitemap: absoluteUrl('/sitemap.xml'),
  }
}
