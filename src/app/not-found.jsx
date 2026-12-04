import Link from 'next/link'
import { ArrowLeft, AudioLines } from 'lucide-react'
import { Card, buttonStyles } from '../components/ui/index.js'

export const metadata = {
  title: '404 | Page Not Found | JustSay',
  description: 'The JustSay page you requested could not be found.',
}

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-4 py-12 text-ink-primary">
      <Card variant="default" padding="lg" className="w-full max-w-md text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-card border border-line bg-surface-elevated text-accent">
          <AudioLines className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-6 text-caption font-medium uppercase tracking-widest text-accent">
          404 · Page not found
        </p>
        <h1 className="mt-2 text-heading-md font-semibold tracking-tight text-ink-primary">
          This page does not exist.
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-body text-ink-secondary">
          The link may be incorrect or the page may have moved. Return to JustSay to continue.
        </p>
        <div className="mt-7">
          <Link href="/" className={buttonStyles({ variant: 'primary', size: 'lg' })}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to home
          </Link>
        </div>
      </Card>
    </main>
  )
}
