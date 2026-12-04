import { cookies } from 'next/headers'
import { createSupabaseServerClient } from '../lib/supabase-server.js'
import { getSupabaseConfig } from '../lib/supabase-config.js'
import NextLandingPage from './LandingPage.client.jsx'

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'SoftwareApplication',
      '@id': 'https://justsay-web.vercel.app/#software',
      name: 'JustSay',
      url: 'https://justsay-web.vercel.app/',
      image: 'https://justsay-web.vercel.app/og-image.png?v=3',
      description: 'Voice reviews and customer feedback insights for customer-focused businesses.',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      creator: {
        '@id': 'https://justsay-web.vercel.app/#creator',
      },
    },
    {
      '@type': 'WebSite',
      '@id': 'https://justsay-web.vercel.app/#website',
      name: 'JustSay',
      url: 'https://justsay-web.vercel.app/',
      description: 'Voice reviews and customer feedback insights for customer-focused businesses.',
      publisher: {
        '@id': 'https://justsay-web.vercel.app/#creator',
      },
    },
    {
      '@type': 'Person',
      '@id': 'https://justsay-web.vercel.app/#creator',
      name: 'Abdul Qadir Bearingwala',
      url: 'https://linkedin.com/in/abdulqadir-bearingwala',
      sameAs: ['https://linkedin.com/in/abdulqadir-bearingwala'],
    },
    {
      '@type': 'FAQPage',
      '@id': 'https://justsay-web.vercel.app/#faq',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'How do customers leave a voice review?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Customers scan your QR code or open your review link, then record a quick voice message without filling out a long form.',
          },
        },
        {
          '@type': 'Question',
          name: 'How long can a review be?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'JustSay is designed for focused 15-second voice reviews that are easy for customers to leave and easy for businesses to review.',
          },
        },
        {
          '@type': 'Question',
          name: 'What can I see in the business dashboard?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'The dashboard brings together voice reviews, sentiment analysis, keywords, star ratings, and real-time review activity.',
          },
        },
      ],
    },
  ],
}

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

export default async function HomePage() {
  const { supabaseUrl, supabaseKey } = getSupabaseConfig()
  let isSignedIn = false

  if (supabaseUrl && supabaseKey) {
    const cookieStore = await cookies()
    const supabase = createSupabaseServerClient({
      getAll() {
        return cookieStore.getAll()
      },
    })
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()

    if (error && error.name !== 'AuthSessionMissingError') {
      throw error
    }
    isSignedIn = Boolean(user)
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, '\\u003c'),
        }}
      />
      <NextLandingPage isSignedIn={isSignedIn} />
    </>
  )
}
