import type { Metadata } from 'next'
import { InfoPage } from '@/components/InfoPage'

export const metadata: Metadata = { title: 'Contact' }

// Details copied exactly from the mobile app's Privacy Policy, section 11 "Contact Us".
export default function Page() {
  return (
    <InfoPage title="Contact us">
      <dl className="space-y-4">
        <div>
          <dt className="font-semibold text-ink">Email</dt>
          <dd className="mt-1">
            <a href="mailto:orders@hansbiomed.us" className="underline underline-offset-2 hover:text-ink">
              orders@hansbiomed.us
            </a>
          </dd>
        </div>
        <div>
          <dt className="font-semibold text-ink">Address</dt>
          <dd className="mt-1">
            Hans Biomed USA, Inc.
            <br />
            10350 Heritage Park Drive, Suite 201
            <br />
            Santa Fe Springs CA 90670, United States
          </dd>
        </div>
      </dl>
    </InfoPage>
  )
}
