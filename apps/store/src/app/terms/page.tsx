import type { Metadata } from 'next'
import { InfoPage, ToDo } from '@/components/InfoPage'

export const metadata: Metadata = { title: 'Terms and conditions' }

export default function Page() {
  return (
    <InfoPage title="Terms and conditions" intro="The terms that apply when you order from Hans Biomed.">
      <ToDo>Official wording to be provided by Hans Biomed (legal text must not be invented).</ToDo>
    </InfoPage>
  )
}
