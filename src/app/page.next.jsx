import NextLandingPage from './LandingPage.client.jsx'

export const metadata = {
  title: 'JustSay | Voice Reviews for Better Customer Feedback',
  description:
    'Collect quick voice reviews and turn customer conversations into clear, actionable feedback with JustSay.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'JustSay | Voice Reviews for Better Customer Feedback',
    description:
      'Collect quick voice reviews and turn customer conversations into clear, actionable feedback with JustSay.',
    url: '/',
    siteName: 'JustSay',
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: '/og-image.png?v=3',
        width: 1200,
        height: 630,
        alt: 'JustSay turns voice reviews into clear customer insight',
        type: 'image/png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'JustSay | Voice Reviews for Better Customer Feedback',
    description:
      'Collect quick voice reviews and turn customer conversations into clear, actionable feedback with JustSay.',
    images: [
      {
        url: '/og-image.png?v=3',
        alt: 'JustSay turns voice reviews into clear customer insight',
      },
    ],
  },
}

export default function HomePage() {
  return <NextLandingPage />
}
