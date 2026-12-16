import type { Metadata } from 'next'
import Link from 'next/link'
import { InfoPage } from '@/components/InfoPage'

export const metadata: Metadata = { title: 'Terms and conditions' }

// Interim page until Hans Biomed sends its terms; no terms are written here on its behalf.
export default function Page() {
  return (
    <InfoPage title="Terms and conditions">
      <p>
        Our terms and conditions will be published here soon. For questions about an order in the meantime, please{' '}
        <Link href="/contact" className="font-semibold text-navy underline-offset-2 hover:underline">
          contact us
        </Link>
        .
      </p>
    </InfoPage>
  )
}
