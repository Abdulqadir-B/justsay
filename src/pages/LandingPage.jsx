import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  BarChart3,
  Check,
  ChevronDown,
  FileText,
  Hash,
  Linkedin,
  Lock,
  Mail,
  Menu,
  Mic,
  QrCode,
  Smile,
  Star,
  X,
} from 'lucide-react'
import BrandLogo from '../components/BrandLogo.jsx'
import SentimentBadge from '../components/SentimentBadge.jsx'
import { Badge, Button, Card, buttonStyles } from '../components/ui/index.js'
import { createClient } from '../lib/supabase.js'

const steps = [
  {
    number: '01',
    icon: QrCode,
    title: 'Share a link or QR code',
    text: 'Place your JustSay QR code on a counter, receipt, table card, or send the link after a visit.',
  },
  {
    number: '02',
    icon: Mic,
    title: 'Customer speaks for up to 15 seconds',
    text: 'Customers tap record in their browser and share honest thoughts in 15 seconds. No app or sign-in required.',
  },
  {
    number: '03',
    icon: BarChart3,
    title: 'See insight in your live dashboard',
    text: 'Each 15-second voice review arrives transcribed with sentiment, a star rating, and recurring keywords.',
  },
]

const features = [
  {
    icon: Mic,
    title: '15-second voice reviews',
    description: 'Focused 15-second recordings make it effortless for customers to speak naturally instead of skipping a long form.',
  },
  {
    icon: FileText,
    title: 'Automatic transcription',
    description: 'Every spoken review is converted into clean, readable text so you can scan feedback in seconds.',
  },
  {
    icon: Smile,
    title: 'Sentiment analysis',
    description: 'Understand whether each response leans positive, neutral, or negative without reading every line manually.',
  },
  {
    icon: Star,
    title: 'Star rating',
    description: 'A 1 to 5 star rating is inferred directly from what the customer said, keeping ratings consistent.',
  },
  {
    icon: Hash,
    title: 'Keywords & themes',
    description: 'Recurring topics like wait times, staff, or specific items are extracted so patterns stand out right away.',
  },
  {
    icon: Activity,
    title: 'Live dashboard & QR sharing',
    description: 'New reviews stream into your dashboard in real time, paired with a ready-to-share link and printable QR code.',
  },
]

const useCases = [
  {
    category: 'Cafes & restaurants',
    description: 'Catch feedback on coffee quality, table service, and wait times right at the counter or on the receipt.',
  },
  {
    category: 'Salons & studios',
    description: 'Let clients share how their appointment felt while walking out, before the moment fades.',
  },
  {
    category: 'Clinics & practices',
    description: 'Learn how patients experienced check-in, communication, and follow-up care without paper surveys.',
  },
  {
    category: 'Retail stores',
    description: 'Place a QR card near checkout to hear what shoppers loved or couldn’t find on the floor.',
  },
  {
    category: 'Hotels & stays',
    description: 'Collect quick check-out impressions on room comfort, cleanliness, and front-desk hospitality.',
  },
  {
    category: 'Local service providers',
    description: 'Text your review link after a repair, delivery, or consultation to track service quality every day.',
  },
]

const faqs = [
  {
    question: 'How do customers leave a voice review?',
    answer:
      'Customers scan your QR code or open your review link, tap the microphone button in their mobile or desktop browser, and record a voice message up to 15 seconds long.',
  },
  {
    question: 'How long can a review be?',
    answer:
      'Every review is capped at 15 seconds. Short voice notes keep feedback quick for customers and easy for business owners to scan.',
  },
  {
    question: 'What can I see in the business dashboard?',
    answer:
      'Your dashboard shows total review volume, average star rating, sentiment breakdown, daily trends, top keywords, and a live feed of transcribed reviews.',
  },
  {
    question: 'Do customers need to install an app or sign in?',
    answer:
      'No. Your review page opens directly in any modern browser on iOS, Android, or desktop with no app download or customer account.',
  },
  {
    question: 'What happens to the customer’s audio recording?',
    answer:
      'Voice recordings are processed for transcription and analysis and are not stored. Only the transcript, sentiment, star rating, and keywords are kept.',
  },
  {
    question: 'How much does JustSay cost?',
    answer:
      'JustSay is free to use. There are no paid tiers, seats, or trial limits. Just create a business link and start collecting voice reviews.',
  },
  {
    question: 'Where can I share my review link or QR code?',
    answer:
      'Print the QR code on receipts, table tents, checkout counters, or packaging, or paste the direct link into follow-up messages and emails.',
  },
]

const sampleReviews = [
  {
    id: 'sample-1',
    sentiment: 'positive',
    rating: 5,
    time: '4m ago',
    transcript: 'Quick morning pickup and the barista remembered my oat flat white order. Line moved fast too.',
    keywords: ['oat flat white', 'fast service', 'barista'],
  },
  {
    id: 'sample-2',
    sentiment: 'neutral',
    rating: 3,
    time: '28m ago',
    transcript: 'Pastry selection was great as always, though seating near the window was pretty tight around noon.',
    keywords: ['pastries', 'seating', 'lunch rush'],
  },
]

function DashboardPreview() {
  return (
    <Card variant="default" padding="none" className="overflow-hidden border-line-strong/80 shadow-elevated">
      {/* Window Chrome & Sample Indicator */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-subtle bg-surface-subtle px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="text-body font-medium text-ink-primary">Cedar Street Coffee</span>
          <Badge variant="accent" dot dotPulse>
            Live
          </Badge>
        </div>
        <Badge variant="default">Example preview · Sample data</Badge>
      </div>

      {/* Preview Content */}
      <div className="space-y-4 p-4 sm:p-5">
        {/* Sample KPI Row */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-control border border-line-subtle bg-surface-elevated/70 p-3">
            <p className="text-caption text-ink-muted">Reviews</p>
            <p className="mt-1 text-heading-sm font-semibold tabular-nums text-ink-primary">48</p>
          </div>
          <div className="rounded-control border border-line-subtle bg-surface-elevated/70 p-3">
            <p className="text-caption text-ink-muted">Avg rating</p>
            <p className="mt-1 flex items-center gap-1 text-heading-sm font-semibold tabular-nums text-ink-primary">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
              4.6
            </p>
          </div>
          <div className="rounded-control border border-line-subtle bg-surface-elevated/70 p-3">
            <p className="text-caption text-ink-muted">Positive</p>
            <p className="mt-1 text-heading-sm font-semibold tabular-nums text-accent">81%</p>
          </div>
        </div>

        {/* Sample Feed Items */}
        <div className="space-y-2.5">
          {sampleReviews.map((item) => (
            <div
              key={item.id}
              className="rounded-control border border-line bg-surface p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <SentimentBadge sentiment={item.sentiment} />
                  <div className="flex items-center gap-0.5" aria-label={`${item.rating} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        aria-hidden="true"
                        className={`h-3.5 w-3.5 ${
                          star <= item.rating ? 'fill-amber-400 text-amber-400' : 'text-line-strong'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <span className="text-caption text-ink-muted">{item.time}</span>
              </div>
              <p className="mt-2.5 text-body leading-relaxed text-ink-primary">
                &ldquo;{item.transcript}&rdquo;
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {item.keywords.map((kw) => (
                  <span
                    key={kw}
                    className="rounded-md border border-line bg-surface-elevated px-2 py-0.5 text-caption text-ink-secondary"
                  >
                    #{kw}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  )
}

export default function LandingPage() {
  const [isSignedIn, setIsSignedIn] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => {
      setIsSignedIn(Boolean(data.user))
    })
  }, [])

  const accountPath = isSignedIn ? '/dashboard' : '/login'
  const accountLabel = isSignedIn ? 'Dashboard' : 'Sign in'

  return (
    <div className="min-h-screen bg-surface text-ink-primary">
      {/* Sticky Translucent Navbar */}
      <header className="sticky top-0 z-40 border-b border-line-subtle bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="shrink-0 rounded-control focus-visible:outline-none">
            <BrandLogo size="sm" />
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
            <a
              href="#how-it-works"
              className="text-body text-ink-secondary transition-colors duration-fast hover:text-ink-primary"
            >
              How it works
            </a>
            <a
              href="#use-cases"
              className="text-body text-ink-secondary transition-colors duration-fast hover:text-ink-primary"
            >
              Use cases
            </a>
            <a
              href="#faq"
              className="text-body text-ink-secondary transition-colors duration-fast hover:text-ink-primary"
            >
              FAQ
            </a>
          </nav>

          <div className="hidden items-center gap-2 sm:flex">
            {!isSignedIn && (
              <Link to={accountPath} className={buttonStyles({ variant: 'ghost', size: 'sm' })}>
                {accountLabel}
              </Link>
            )}
            {isSignedIn && (
              <Link to="/demo" className={buttonStyles({ variant: 'ghost', size: 'sm' })}>
                Try demo
              </Link>
            )}
            <Link
              to={isSignedIn ? '/dashboard' : '/demo'}
              className={buttonStyles({ variant: 'primary', size: 'sm' })}
            >
              {isSignedIn ? 'Open dashboard' : 'Try a voice review'}
            </Link>
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="sm:hidden"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-line-subtle bg-surface px-4 py-4 sm:hidden">
            <nav aria-label="Mobile" className="flex flex-col gap-1">
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-control px-3 text-body text-ink-secondary hover:bg-surface-elevated hover:text-ink-primary"
              >
                How it works
              </a>
              <a
                href="#use-cases"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-control px-3 text-body text-ink-secondary hover:bg-surface-elevated hover:text-ink-primary"
              >
                Use cases
              </a>
              <a
                href="#faq"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-control px-3 text-body text-ink-secondary hover:bg-surface-elevated hover:text-ink-primary"
              >
                FAQ
              </a>
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line-subtle pt-3">
                <Link
                  to={isSignedIn ? '/demo' : accountPath}
                  onClick={() => setMobileMenuOpen(false)}
                  className={buttonStyles({ variant: 'secondary', size: 'md' })}
                >
                  {isSignedIn ? 'Try demo' : accountLabel}
                </Link>
                <Link
                  to={isSignedIn ? '/dashboard' : '/demo'}
                  onClick={() => setMobileMenuOpen(false)}
                  className={buttonStyles({ variant: 'primary', size: 'md' })}
                >
                  {isSignedIn ? 'Open dashboard' : 'Try demo'}
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main>
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-20 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
            <div>
              <p className="text-caption font-medium uppercase tracking-widest text-accent">
                15-second voice reviews
              </p>
              <h1 className="mt-4 text-heading-lg font-semibold tracking-tight text-ink-primary sm:text-display">
                Hear what customers actually think in 15 seconds.
              </h1>
              <p className="mt-5 max-w-xl text-body-lg text-ink-secondary">
                Share a link or QR code. Customers record a quick 15-second voice review in their browser, and JustSay delivers transcripts, sentiment, star ratings, and keywords in a live dashboard.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  to="/demo"
                  className={buttonStyles({ variant: 'primary', size: 'lg' })}
                >
                  <Mic className="h-4 w-4" aria-hidden="true" />
                  Try a voice review
                </Link>
                <Link
                  to={isSignedIn ? '/dashboard' : '/login'}
                  className={buttonStyles({ variant: 'secondary', size: 'lg' })}
                >
                  {isSignedIn ? 'Open dashboard' : 'Create your review link'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-caption text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  Free to use
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  No app required for customers
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  Audio never stored
                </span>
              </div>
            </div>

            <div>
              <DashboardPreview />
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="border-t border-line-subtle bg-surface-subtle/50">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="max-w-xl">
              <p className="text-caption font-medium uppercase tracking-widest text-accent">
                How it works
              </p>
              <h2 className="mt-3 text-heading-md font-semibold text-ink-primary sm:text-heading-lg">
                Three steps from spoken feedback to clear signal.
              </h2>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {steps.map(({ number, icon: Icon, title, text }) => (
                <Card key={title} variant="default" padding="md">
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-control border border-line bg-surface-elevated text-accent">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="font-mono text-caption text-ink-muted">{number}</span>
                  </div>
                  <h3 className="mt-5 text-heading-sm font-semibold text-ink-primary">{title}</h3>
                  <p className="mt-2 text-body text-ink-secondary">{text}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="border-t border-line-subtle">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="max-w-xl">
              <p className="text-caption font-medium uppercase tracking-widest text-accent">
                What you get
              </p>
              <h2 className="mt-3 text-heading-md font-semibold text-ink-primary sm:text-heading-lg">
                Everything needed to turn voice notes into insight.
              </h2>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {features.map(({ icon: Icon, title, description }) => (
                <Card key={title} variant="subtle" padding="md">
                  <Icon className="h-5 w-5 text-accent" aria-hidden="true" />
                  <h3 className="mt-4 text-body-lg font-semibold text-ink-primary">{title}</h3>
                  <p className="mt-2 text-body text-ink-secondary">{description}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Use Cases */}
        <section id="use-cases" className="border-t border-line-subtle bg-surface-subtle/50">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-caption font-medium uppercase tracking-widest text-accent">
                Use cases
              </p>
              <h2 className="mt-3 text-heading-md font-semibold text-ink-primary sm:text-heading-lg">
                Built for any business that serves people in person or online.
              </h2>
              <p className="mt-3 text-body-lg text-ink-secondary">
                Anywhere customers have 15 seconds after an interaction, JustSay captures the real story in their own words.
              </p>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {useCases.map((item) => (
                <Card key={item.category} variant="default" padding="md">
                  <h3 className="text-body-lg font-semibold text-ink-primary">{item.category}</h3>
                  <p className="mt-2 text-body text-ink-secondary">{item.description}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Free to Use & Privacy Note */}
        <section className="border-t border-line-subtle">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="grid gap-6 md:grid-cols-2">
              <Card variant="default" padding="lg">
                <p className="text-caption font-medium uppercase tracking-widest text-accent">
                  Free to use
                </p>
                <h2 className="mt-3 text-heading-sm font-semibold text-ink-primary">
                  Simple and free for customer-focused businesses.
                </h2>
                <p className="mt-2 text-body text-ink-secondary">
                  Create your business profile, print your QR code, and collect 15-second voice reviews at no cost, with no plans to compare or upgrades required.
                </p>
              </Card>

              <Card variant="default" padding="lg">
                <div className="flex items-center gap-2 text-caption font-medium uppercase tracking-widest text-accent">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Privacy</span>
                </div>
                <h2 className="mt-3 text-heading-sm font-semibold text-ink-primary">
                  Voice is transcribed, and the audio recording is not kept.
                </h2>
                <p className="mt-2 text-body text-ink-secondary">
                  When a customer finishes speaking, JustSay transcribes the 15-second clip to extract sentiment, star rating, and keywords, then discards the audio file.
                </p>
              </Card>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="border-t border-line-subtle bg-surface-subtle/50">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
              <div>
                <p className="text-caption font-medium uppercase tracking-widest text-accent">
                  FAQ
                </p>
                <h2 className="mt-3 text-heading-md font-semibold text-ink-primary sm:text-heading-lg">
                  Common questions
                </h2>
                <p className="mt-3 text-body text-ink-secondary">
                  Clear answers on how 15-second voice reviews work for your customers and your team.
                </p>
              </div>

              <div className="divide-y divide-line-subtle rounded-card border border-line bg-surface-card px-5 sm:px-6">
                {faqs.map(({ question, answer }) => (
                  <details key={question} className="group py-5">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-control py-1 text-body-lg font-medium text-ink-primary marker:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface-card">
                      <span>{question}</span>
                      <ChevronDown
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-ink-muted transition-transform duration-base group-open:rotate-180"
                      />
                    </summary>
                    <p className="mt-3 pr-6 text-body text-ink-secondary">{answer}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="border-t border-line-subtle">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <Card variant="elevated" padding="lg" className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-xl">
                <h2 className="text-heading-md font-semibold text-ink-primary">
                  Ready to hear what your customers think?
                </h2>
                <p className="mt-2 text-body-lg text-ink-secondary">
                  Try recording a 15-second review yourself or set up your own business link in under a minute.
                </p>
              </div>
              <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                <Link to="/demo" className={buttonStyles({ variant: 'primary', size: 'lg' })}>
                  Try a voice review
                </Link>
                <Link to={accountPath} className={buttonStyles({ variant: 'secondary', size: 'lg' })}>
                  {isSignedIn ? 'Open dashboard' : 'Create your review link'}
                </Link>
              </div>
            </Card>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-line-subtle px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 text-body sm:flex-row sm:items-center sm:justify-between">
          <p className="text-ink-muted">
            Built by <span className="font-medium text-ink-secondary">Abdul Qadir Bearingwala</span>
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <a
              href="https://linkedin.com/in/abdulqadir-bearingwala"
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[36px] items-center gap-1.5 text-ink-secondary transition-colors duration-fast hover:text-ink-primary"
            >
              <Linkedin className="h-4 w-4" aria-hidden="true" />
              LinkedIn
            </a>
            <a
              href="mailto:abdulqadirworkstudio@gmail.com"
              className="inline-flex min-h-[36px] items-center gap-1.5 text-ink-secondary transition-colors duration-fast hover:text-ink-primary"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              Contact
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
