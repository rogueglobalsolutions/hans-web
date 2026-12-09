import { NextResponse, type NextRequest } from 'next/server'
import { formatMoney, getPriceBook, getStorefront, productImage } from '@/lib/catalog'

/**
 * Search suggestions for the header. Same matching as /shop (every word must appear in the
 * name, brand or options). Prices are included only for a signed-in customer.
 */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get('q') ?? '').trim().slice(0, 80)
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return NextResponse.json({ items: [], total: 0 })

  let storefront
  try {
    storefront = await getStorefront()
  } catch {
    return NextResponse.json({ items: [], total: 0 }, { status: 503 })
  }
  const prices = await getPriceBook()

  const matches = storefront.products.filter((p) =>
    words.every((word) => [p.name, p.brand ?? '', ...p.variants].some((field) => field.toLowerCase().includes(word))),
  )
  // Names that start with what was typed come first.
  const lead = words[0]
  matches.sort((a, b) => Number(b.name.toLowerCase().startsWith(lead)) - Number(a.name.toLowerCase().startsWith(lead)))

  const items = matches.slice(0, 6).map((p) => {
    const price = prices?.get(p.id)
    let priceLabel: string | null = null
    if (price && price.min != null) {
      priceLabel = (price.max != null && price.max !== price.min ? 'From ' : '') + formatMoney(price.min, price.currency)
    }
    return { id: p.id, name: p.name, brand: p.brand, image: productImage(p.imageUrl), price: priceLabel, inStock: p.inStock }
  })
  return NextResponse.json({ items, total: matches.length, signedIn: !!prices })
}
