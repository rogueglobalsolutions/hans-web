import type { MetadataRoute } from 'next'
import { connection } from 'next/server'
import { getStorefront, productImage } from '@/lib/catalog'
import { absoluteUrl } from '@/lib/site'

const STATIC_PAGES: { path: string; changeFrequency: 'daily' | 'weekly' | 'monthly' | 'yearly'; priority: number }[] = [
  { path: '/', changeFrequency: 'daily', priority: 1 },
  { path: '/shop', changeFrequency: 'daily', priority: 0.9 },
  { path: '/about', changeFrequency: 'yearly', priority: 0.4 },
  { path: '/contact', changeFrequency: 'yearly', priority: 0.4 },
  { path: '/shipping', changeFrequency: 'yearly', priority: 0.3 },
  { path: '/returns', changeFrequency: 'yearly', priority: 0.3 },
  { path: '/terms', changeFrequency: 'yearly', priority: 0.2 },
  { path: '/privacy', changeFrequency: 'yearly', priority: 0.2 },
]

/**
 * Every public page plus one entry per live product, with its photos. Built at request time from
 * the API (like the shop itself), so a build never depends on the API being up. If the API is
 * down, the fixed pages are still listed.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection()

  const pages: MetadataRoute.Sitemap = STATIC_PAGES.map((page) => ({
    url: absoluteUrl(page.path),
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }))

  try {
    const { products } = await getStorefront()
    for (const product of products) {
      const images = [product.imageUrl, ...product.images]
        .map((path) => productImage(path))
        .filter((url, i, all): url is string => !!url && all.indexOf(url) === i)
      pages.push({
        url: absoluteUrl(`/products/${encodeURIComponent(product.id)}`),
        changeFrequency: 'weekly',
        priority: 0.8,
        ...(images.length ? { images } : {}),
      })
    }
  } catch (error) {
    console.error('sitemap: could not load products', error)
  }

  return pages
}
