import type { Metadata } from 'next'
import { InfoPage } from '@/components/InfoPage'

export const metadata: Metadata = { title: 'Shipping information' }

// Wording copied exactly from the products' "shipping" text (hans-mobile-api prisma/data/all_products.json).
export default function Page() {
  return (
    <InfoPage title="Shipping information">
      <p>
        Orders placed Monday through Friday by 3:30 PM PT (excluding holidays) will ship the same day. Choose UPS
        Ground or UPS 2nd Day Air at checkout. Shipping is free when the product amount charged to your card is
        $2,500 or more; otherwise the shipping charge is calculated from your address and selected service.
      </p>
      <p>TargetCool products are not eligible for shipping to Alaska and Hawaii.</p>
    </InfoPage>
  )
}
