import type { Metadata } from 'next'
import { InfoPage, ToDo } from '@/components/InfoPage'

export const metadata: Metadata = { title: 'About us' }

export default function Page() {
  return (
    <InfoPage title="About Hans Biomed" intro="Hans Biomed supplies products for aesthetic practice, including MINT, klardie, Lumina and MicronJet.">
      <ToDo>Company story to be written by Hans Biomed.</ToDo>
    </InfoPage>
  )
}
