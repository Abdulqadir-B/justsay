import { useState } from 'react'
import { createClient } from '../lib/supabase.js'
import BrandLogo from './BrandLogo.jsx'
import { Button, Card, Input } from './ui/index.js'

/**
 * First-time business setup card shown when a signed-in account has no business record yet.
 */
export default function OnboardingCard({ userEmail, onCreated }) {
  const [businessName, setBusinessName] = useState('')
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState(null)

  async function handleCreate(e) {
    e.preventDefault()
    const cleanBusinessName = businessName.trim()
    if (!cleanBusinessName || cleanBusinessName.length > 120) {
      setErr('Enter a business name between 1 and 120 characters.')
      return
    }
    setSaving(true)
    setErr(null)
    try {
      const supabase = createClient()
      const { data: rateLimitData, error: rateLimitError } = await supabase.rpc(
        'consume_business_creation_limit'
      )

      if (rateLimitError) {
        setErr('Business setup is temporarily unavailable. Please try again.')
        return
      }

      if (!rateLimitData?.[0]?.allowed) {
        setErr('Too many setup attempts. Please try again later.')
        return
      }

      const { data, error } = await supabase
        .from('businesses')
        .insert({ name: cleanBusinessName, owner_email: userEmail })
        .select()
        .single()
      if (error) {
        setErr('Unable to create the business profile. Please try again.')
        return
      }
      onCreated(data)
    } catch {
      setErr('Something went wrong. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-7 flex flex-col items-center gap-3 text-center">
          <BrandLogo size="lg" showName={false} />
          <div>
            <h1 className="text-heading-md font-semibold tracking-tight text-ink-primary">
              Set up your business
            </h1>
            <p className="mt-1.5 text-body text-ink-secondary">
              Add your business name to generate your 15-second voice review link.
            </p>
          </div>
        </div>

        <Card variant="default" padding="lg">
          <form onSubmit={handleCreate} className="space-y-4">
            <Input
              id="businessName"
              label="Business name"
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="e.g. Cedar Street Coffee"
              hint={`Signed in as ${userEmail}`}
              maxLength={120}
              required
              autoFocus
            />

            {err && (
              <div
                role="alert"
                className="rounded-control border border-sentiment-negative/30 bg-sentiment-negative/10 px-3.5 py-2.5 text-body text-rose-200"
              >
                {err}
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={saving}
              disabled={!businessName.trim()}
            >
              {saving ? 'Creating business...' : 'Create review link'}
            </Button>
          </form>
        </Card>
      </div>
    </main>
  )
}
