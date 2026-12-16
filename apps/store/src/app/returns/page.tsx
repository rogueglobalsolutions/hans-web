import type { Metadata } from 'next'
import { InfoPage } from '@/components/InfoPage'

export const metadata: Metadata = { title: 'Returns and exchanges' }

// Wording copied exactly from the products' "return_and_exchange" text (hans-mobile-api prisma/data/all_products.json).
export default function Page() {
  return (
    <InfoPage title="Returns and exchanges">
      <p>
        If you are not completely satisfied with your purchase, you may return eligible items within the return
        timeframe. All products are subject to an inspection and approval process.
      </p>
    </InfoPage>
  )
}
