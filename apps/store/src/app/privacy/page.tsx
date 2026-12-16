import type { Metadata } from 'next'
import { InfoPage } from '@/components/InfoPage'

export const metadata: Metadata = { title: 'Privacy policy' }

// Wording copied exactly from the Hans mobile app (app/(med)/privacy&policy.tsx). Do not edit here without the business.
const sections = [
  {
    title: '1. Overview',
    content:
      'This Privacy Policy explains how Hans Biomed USA, Inc. ("Company") collects, uses, and discloses your personal information when you use https://store.hansbiomedusa.com/ (the "Site") and related services. By using our Site, you agree to this policy. This Site is not intended for individuals under 18 years of age.',
  },
  {
    title: '2. Information We Collect',
    content:
      'We collect different types of personal information when you visit our Site, place an order, or contact us.\n\nPersonal Data: Name, Email Address, Phone Number, Shipping/Billing Address, Medical License Credentials (if applicable), Order Information.\n\nUsage Data: IP Address, Browser Type, Device Information, Pages Visited, Time Spent on Site, Referral Source.\n\nCookies & Tracking Technologies: We use cookies and similar technologies to enhance your browsing experience. You can manage or disable cookies in your browser settings.',
  },
  {
    title: '3. How We Use Your Information',
    content:
      'We use your information for the following purposes:\n\n• Order Processing & Fulfillment\n• Customer Support\n• Marketing & Communications (opt-out available)\n• Website Improvement\n• Fraud Prevention\n• Account Creation on Hans Academy (Thinkific)',
  },
  {
    title: '4. Information Sharing',
    content:
      'We do not sell your personal data. However, we may share it with service providers (payment processors, shipping partners), legal authorities when required by law, and in case of business transfers such as mergers or acquisitions.',
  },
  {
    title: '5. Your Rights & Choices',
    content:
      'Depending on your location, you may have rights to access & update your information, opt-out of marketing, request data deletion, and restrict data processing.\n\nTo exercise your rights, contact us at orders@hansbiomed.us.',
  },
  {
    title: '6. Data Security & Retention',
    content:
      'We implement industry-standard measures to protect your data. However, no method of online transmission is 100% secure. Your data is retained only as long as necessary for legitimate business and legal purposes.',
  },
  {
    title: '7. Third-Party Links & Services',
    content:
      'Our Site may contain links to third-party platforms (e.g., Facebook, Instagram, LinkedIn). We are not responsible for their privacy practices. Review their policies before providing any data.',
  },
  {
    title: '8. Behavioral Advertising & Tracking',
    content:
      'We use tracking technologies (e.g., Google Analytics, Facebook Pixel) to analyze visitor behavior and serve relevant ads. You can opt out through Google Ad Settings, Facebook Ad Preferences, or the Digital Advertising Alliance.',
  },
  {
    title: '9. Dispute Resolution',
    content:
      'Any disputes related to this Privacy Policy will be resolved through binding arbitration in accordance with the American Arbitration Association (AAA). Both parties waive the right to a jury trial.',
  },
  {
    title: '10. Changes to This Policy',
    content:
      'We may update this Privacy Policy at any time. Your continued use of our Site signifies acceptance of any changes.',
  },
  {
    title: '11. Contact Us',
    content:
      'For questions or privacy-related requests:\n\nEmail: orders@hansbiomed.us\nAddress: 10350 Heritage Park Drive, Suite 201, Santa Fe Springs CA 90670, United States',
  },
]

export default function Page() {
  return (
    <InfoPage title="Privacy policy" intro="Hans Biomed USA, Inc.">
      {sections.map((s) => (
        <section key={s.title}>
          <h2 className="text-[14.5px] font-semibold text-ink">{s.title}</h2>
          <p className="mt-1.5 whitespace-pre-line">{s.content}</p>
        </section>
      ))}
    </InfoPage>
  )
}
