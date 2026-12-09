import type { Metadata } from 'next'
import { InfoPage, ToDo } from '@/components/InfoPage'

export const metadata: Metadata = { title: 'Returns and refunds' }

export default function Page() {
  return (
    <InfoPage title="Returns and refunds" intro="How to return an order or ask for a refund.">
      <ToDo>Official wording to be provided by Hans Biomed (legal text must not be invented).</ToDo>
    </InfoPage>
  )
}
