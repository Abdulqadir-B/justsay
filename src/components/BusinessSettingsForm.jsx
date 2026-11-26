import { useState, useRef } from 'react'
import { createClient } from '../lib/supabase.js'
import { AlertCircle, Check, ImagePlus, Loader2, Trash2 } from 'lucide-react'
import { Button, Card, Input, SegmentedControl } from './ui/index.js'

const MAX_LOGO_BYTES = 1024 * 1024 // 1 MB
const ALLOWED_LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const REVIEW_LENGTH_OPTIONS = [
  { value: '10', label: '10s' },
  { value: '15', label: '15s' },
  { value: '20', label: '20s' },
  { value: '30', label: '30s' },
]

/**
 * Business profile and customer review collection settings form.
 */
export default function BusinessSettingsForm({ business, onBusinessUpdated }) {
  const [name, setName] = useState(business?.name || '')
  const [customPrompt, setCustomPrompt] = useState(business?.custom_prompt || '')
  const [reviewLength, setReviewLength] = useState(
    String(business?.review_length_seconds || 15)
  )
  const [logoUrl, setLogoUrl] = useState(business?.logo_url || '')
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [savedMessage, setSavedMessage] = useState(null)
  const fileInputRef = useRef(null)

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    setError(null)
    setSavedMessage(null)

    if (!ALLOWED_LOGO_TYPES.includes(file.type)) {
      setError('Please upload a PNG, JPG, or WebP image.')
      return
    }

    if (file.size > MAX_LOGO_BYTES) {
      setError('Logo image must be 1 MB or smaller.')
      return
    }

    setUploadingLogo(true)
    try {
      const supabase = createClient()
      const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
      const path = `${business.id}/logo-${Date.now()}.${ext}`

      const { error: uploadError } = await supabase.storage
        .from('business-logos')
        .upload(path, file, {
          cacheControl: '3600',
          upsert: true,
          contentType: file.type,
        })

      if (uploadError) throw uploadError

      const {
        data: { publicUrl },
      } = supabase.storage.from('business-logos').getPublicUrl(path)

      const { data: updated, error: updateError } = await supabase
        .from('businesses')
        .update({ logo_url: publicUrl })
        .eq('id', business.id)
        .select('*')
        .single()

      if (updateError) throw updateError

      setLogoUrl(publicUrl)
      onBusinessUpdated?.(updated)
      setSavedMessage('Logo updated.')
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error('Logo upload error:', err)
      }
      setError(err?.message || 'Could not upload logo. Make sure Phase 2 storage migration is applied.')
    } finally {
      setUploadingLogo(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleRemoveLogo = async () => {
    setError(null)
    setSavedMessage(null)
    setUploadingLogo(true)
    try {
      const supabase = createClient()
      const { data: updated, error: updateError } = await supabase
        .from('businesses')
        .update({ logo_url: null })
        .eq('id', business.id)
        .select('*')
        .single()

      if (updateError) throw updateError

      setLogoUrl('')
      onBusinessUpdated?.(updated)
      setSavedMessage('Logo removed.')
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error('Remove logo error:', err)
      }
      setError(err?.message || 'Could not remove logo.')
    } finally {
      setUploadingLogo(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setSavedMessage(null)

    const trimmedName = name.trim()
    if (!trimmedName || trimmedName.length > 120) {
      setError('Business name must be between 1 and 120 characters.')
      return
    }

    const trimmedPrompt = customPrompt.trim()
    if (trimmedPrompt.length > 200) {
      setError('Custom prompt must be 200 characters or fewer.')
      return
    }

    const durationSec = Number(reviewLength)
    if (![10, 15, 20, 30].includes(durationSec)) {
      setError('Please select a valid review length.')
      return
    }

    setSaving(true)
    try {
      const supabase = createClient()
      const { data: updated, error: updateError } = await supabase
        .from('businesses')
        .update({
          name: trimmedName,
          custom_prompt: trimmedPrompt || null,
          review_length_seconds: durationSec,
        })
        .eq('id', business.id)
        .select('*')
        .single()

      if (updateError) throw updateError

      onBusinessUpdated?.(updated)
      setSavedMessage('Settings saved.')
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error('Settings save error:', err)
      }
      setError(err?.message || 'Could not save settings. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <header className="border-b border-line-subtle pb-4">
        <h1 className="text-heading-md font-semibold tracking-tight text-ink-primary">
          Settings
        </h1>
        <p className="mt-1 text-body text-ink-secondary">
          Customize how your business appears on your customer voice review page.
        </p>
      </header>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-control border border-sentiment-negative/25 bg-sentiment-negative/10 p-3.5 text-body text-rose-400"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {savedMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-control border border-accent/25 bg-accent/10 p-3.5 text-body text-accent"
        >
          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{savedMessage}</span>
        </div>
      )}

      {/* Business Logo */}
      <Card variant="default" padding="lg" className="space-y-4">
        <div>
          <h2 className="text-body-lg font-semibold text-ink-primary">Business logo</h2>
          <p className="mt-0.5 text-body text-ink-secondary">
            Optional square logo shown above your business name on the review page (PNG, JPG, or WebP, max 1 MB).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-card border border-line bg-surface">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={`${business?.name || 'Business'} logo`}
                className="h-full w-full object-cover"
              />
            ) : (
              <ImagePlus className="h-6 w-6 text-ink-muted" aria-hidden="true" />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleLogoUpload}
              className="sr-only"
              id="business-logo-upload"
            />
            <Button
              type="button"
              variant="secondary"
              size="md"
              loading={uploadingLogo}
              onClick={() => fileInputRef.current?.click()}
            >
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
              {logoUrl ? 'Replace logo' : 'Upload logo'}
            </Button>

            {logoUrl && (
              <Button
                type="button"
                variant="ghost"
                size="md"
                disabled={uploadingLogo}
                onClick={handleRemoveLogo}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Remove
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Profile & Recorder Settings */}
      <Card variant="default" padding="lg">
        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            id="settings-business-name"
            label="Business name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={120}
            required
            placeholder="e.g. Bluebird Coffee"
          />

          <div className="space-y-1.5">
            <label
              htmlFor="settings-custom-prompt"
              className="block text-body font-medium text-ink-primary"
            >
              Customer prompt <span className="font-normal text-ink-muted">(optional)</span>
            </label>
            <textarea
              id="settings-custom-prompt"
              rows={2}
              maxLength={200}
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="e.g. How was your coffee and service today? Share quick feedback in your own words."
              className="w-full rounded-control border border-line bg-surface px-3.5 py-2.5 text-body text-ink-primary placeholder:text-ink-muted transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            />
            <div className="flex justify-between text-caption text-ink-muted">
              <span>Shown right above the voice recorder. Leave blank for the default prompt.</span>
              <span className="font-mono">{customPrompt.length}/200</span>
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-body font-medium text-ink-primary">
              Maximum review length
            </span>
            <p className="text-caption text-ink-muted">
              Choose how long customers can record. Shorter limits keep feedback focused.
            </p>
            <SegmentedControl
              value={reviewLength}
              onChange={setReviewLength}
              options={REVIEW_LENGTH_OPTIONS}
              ariaLabel="Maximum review length"
            />
          </div>

          <div className="flex justify-end border-t border-line-subtle pt-4">
            <Button type="submit" variant="primary" size="md" loading={saving}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Saving...
                </>
              ) : (
                'Save changes'
              )}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
