import type { Metadata } from 'next'
import { InfoPage } from '@/components/InfoPage'

export const metadata: Metadata = { title: 'About us' }

// Wording copied exactly from the mobile app's Company Information screen (hans-native app/(med)/company_info.tsx).
const brands = [
  {
    name: 'MINT Lift®',
    description:
      'Features patented 3D molded barbs that securely anchor into the skin, providing exceptional lifting effects. Made of PDO, a safe biodegradable monofilament that stimulates collagen production.',
  },
  {
    name: 'klárdie',
    description:
      'Cellup Solutions contain Hyalusome™, a cross-linked hyaluronic acid with niacinamide and glutathione in a multi-layered hydrogel capsule for long-lasting moisturization and radiance.',
  },
  {
    name: 'MINT Microcannula™',
    description:
      'Blunt-tip cannulas that minimize pain, swelling, and bleeding compared to traditional sharp needles, allowing safer and more comfortable procedures.',
  },
]

const stats = [
  { number: '6+', label: 'Brands' },
  { number: 'FDA', label: 'Cleared' },
  { number: '6×', label: 'Awards' },
  { number: '2011', label: 'Founded' },
]

const awards = [
  'Top Aesthetic Company',
  'Top Medical Thread Device',
  'Top Aesthetic Professional Team',
  'Top Medical Device Company',
]

function Heading({ children }: { children: string }) {
  return <h2 className="pt-4 text-[16px] font-semibold text-ink">{children}</h2>
}

export default function Page() {
  return (
    <InfoPage
      title="Hans Biomed USA, Inc."
      intro="We develop, manufacture, and distribute a portfolio of leading aesthetic brands with a mission to redefine safety and quality in aesthetics."
    >
      <dl className="grid grid-cols-4 rounded-[var(--radius-card)] border border-rule bg-plate-2 py-4 text-center">
        {stats.map((s) => (
          <div key={s.label}>
            <dt className="text-[17px] font-semibold text-ink">{s.number}</dt>
            <dd className="mt-0.5 text-[12px] text-ink-3">{s.label}</dd>
          </div>
        ))}
      </dl>

      <Heading>About Us</Heading>
      <p>
        At Hans Biomed USA, Inc., we develop, manufacture, and distribute a portfolio of leading aesthetic brands. Our
        aesthetics portfolio includes MINT™ PDO threads, MINT Microcannulas™, klárdie skin boosters.
      </p>
      <p>
        With our own state-of-the-art research and development center, we’re committed to providing effective, safe,
        and science-based products that restore and renew confidence in every patient.
      </p>

      <Heading>Our Brands</Heading>
      <ul className="space-y-3">
        {brands.map((b) => (
          <li key={b.name}>
            <p className="font-semibold text-ink">{b.name}</p>
            <p className="mt-0.5">{b.description}</p>
          </li>
        ))}
      </ul>

      <Heading>Recognition</Heading>
      <p>Honored by Aesthetic Everything for 6 consecutive years:</p>
      <ul className="list-disc space-y-1 pl-5">
        {awards.map((a) => (
          <li key={a}>{a}</li>
        ))}
      </ul>

      <Heading>Innovation & R&D</Heading>
      <p>
        Hans Biomed operates the Hans Daeduk Research Center — an 11,900m² state-of-the-art facility representing an
        investment of 6 billion KRW — dedicated to driving innovation in aesthetics and biotechnology.
      </p>
      <p>
        In 2005, Hans Biomed became the first company in Korea to establish Korea’s very first tissue bank and
        successfully commercialize acellular dermis processing technology.
      </p>
    </InfoPage>
  )
}
