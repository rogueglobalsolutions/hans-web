import type { Metadata } from 'next'
import { InfoPage, ToDo } from '@/components/InfoPage'

export const metadata: Metadata = { title: 'Privacy policy' }

export default function Page() {
  return (
    <InfoPage title="Privacy policy" intro="How Hans Biomed handles your personal data.">
      <ToDo>Official wording to be provided by Hans Biomed (legal text must not be invented).</ToDo>
    </InfoPage>
  )
}
