import type { Metadata } from 'next'
import { InfoPage, ToDo } from '@/components/InfoPage'

export const metadata: Metadata = { title: 'Shipping information' }

export default function Page() {
  return (
    <InfoPage title="Shipping information" intro="Delivery times, carriers and costs.">
      <ToDo>Official wording to be provided by Hans Biomed (legal text must not be invented).</ToDo>
    </InfoPage>
  )
}
