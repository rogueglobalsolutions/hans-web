import type { Metadata } from 'next'
import { InfoPage, ToDo } from '@/components/InfoPage'

export const metadata: Metadata = { title: 'Contact' }

export default function Page() {
  return (
    <InfoPage title="Contact us" intro="Questions about products or an order? Get in touch.">
      <ToDo>Email, phone and business hours to be provided by Hans Biomed.</ToDo>
    </InfoPage>
  )
}
