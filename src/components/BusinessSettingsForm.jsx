import { useState, useRef, useEffect } from 'react'
import { AlertCircle, Check, ImagePlus, Trash2 } from 'lucide-react'
import { Button, Card, Input, SegmentedControl, Toast } from './ui/index.js'

const MAX_INPUT_LOGO_BYTES = 2 * 1024 * 1024 // 2 MB raw input before canvas resize
const MAX_LOGO_DIMENSION = 512
const ALLOWED_LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const REVIEW_LENGTH_OPTIONS = [
  { value: '10', label: '10s' },
  { value: '15', label: '15s' },
  { value: '20', label: '20s' },
]

/**
 * Re-encodes an uploaded image via an offscreen <canvas>.
 * - Rejects spoofed/corrupt files that cannot decode as real pixels.
 * - Strips EXIF/GPS metadata.
 * - Caps dimensions at 512x512 and compresses to WebP (with PNG fallback).
 */
async function sanitizeLogoImage(file) {
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Invalid or corrupted image file.'))
      el.src = objectUrl
    })

    const scale = Math.min(1, MAX_LOGO_DIMENSION / Math.max(img.width, img.height))
    const width = Math.max(1, Math.round(img.width * scale))
    const height = Math.max(1, Math.round(img.height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Could not initialize image processor.')
    ctx.drawImage(img, 0, 0, width, height)

    const blob = await new Promise((resolve) => {
      canvas.toBlob(
        (b) => {
          if (b) return resolve(b)
          canvas.toBlob((pngBlob) => resolve(pngBlob), 'image/png')
        },
        'image/webp',
        0.88
      )
    })

    if (!blob) throw new Error('Could not process image.')
    const ext = blob.type === 'image/png' ? 'png' : 'webp'
    return { blob, ext, contentType: blob.type || 'image/webp' }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

function formatRetryMessage(actionLabel, seconds) {
  const mins = Math.ceil((Number(seconds) || 60) / 60)
  return `Too many ${actionLabel}. Please try again in ${mins} minute${mins === 1 ? '' : 's'}.`
}

/**
 * Business profile and customer review collection settings form.
 */
export default function BusinessSettingsForm({
  business,
  createSupabaseClient,
  isDev = false,
  onBusinessUpdated,
}) {
  const [name, setName] = useState(business?.name || '')
  const [customPrompt, setCustomPrompt] = useState(business?.custom_prompt || '')
  const [reviewLength, setReviewLength] = useState(() => {
    const val = Number(business?.review_length_seconds)
    return val === 10 || val === 15 || val === 20 ? String(val) : '15'
  })
  const [logoUrl, setLogoUrl] = useState(business?.logo_url || '')
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [savedMessage, setSavedMessage] = useState(null)
  const fileInputRef = useRef(null)

  useEffect(() => {
    if (!savedMessage) return
    const timer = setTimeout(() => setSavedMessage(null), 4000)
    return () => clearTimeout(timer)
  }, [savedMessage])

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    setError(null)
    setSavedMessage(null)

    if (!ALLOWED_LOGO_TYPES.includes(file.type)) {
      setError('Please upload a PNG, JPG, or WebP image.')
      return
    }

    if (file.size > MAX_INPUT_LOGO_BYTES) {
      setError('Logo image must be 2 MB or smaller.')
      return
    }

    setUploadingLogo(true)
    try {
      const supabase = createSupabaseClient()

      // Check server-side logo upload rate limit (gracefully skip if migration 010 not yet applied)
      const { data: rlData, error: rlError } = await supabase.rpc('consume_logo_upload_limit')
      if (!rlError && rlData?.[0] && !rlData[0].allowed) {
        setError(formatRetryMessage('logo uploads', rlData[0].retry_after_seconds))
        return
      }

      const { blob, ext, contentType } = await sanitizeLogoImage(file)
      const path = `${business.id}/logo.${ext}`

      // Remove alternate extension if switching between webp and png
      const otherExt = ext === 'webp' ? 'png' : 'webp'
      await supabase.storage
        .from('business-logos')
        .remove([`${business.id}/logo.${otherExt}`])
        .catch(() => {})

      const { error: uploadError } = await supabase.storage
        .from('business-logos')
        .upload(path, blob, {
          cacheControl: '3600',
          upsert: true,
          contentType,
        })

      if (uploadError) throw uploadError

      const {
        data: { publicUrl },
      } = supabase.storage.from('business-logos').getPublicUrl(path)
      const versionedUrl = `${publicUrl}?v=${Date.now()}`

      const { data: updated, error: updateError } = await supabase
        .from('businesses')
        .update({ logo_url: versionedUrl })
        .eq('id', business.id)
        .select('*')
        .single()

      if (updateError) throw updateError

      setLogoUrl(versionedUrl)
      onBusinessUpdated?.(updated)
      setSavedMessage('Logo updated.')
    } catch (err) {
      if (isDev) {
        console.error('Logo upload error:', err)
      }
      setError(err?.message || 'Could not upload logo. Please try again.')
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
      const supabase = createSupabaseClient()
      await supabase.storage
        .from('business-logos')
        .remove([`${business.id}/logo.webp`, `${business.id}/logo.png`, `${business.id}/logo.jpg`])
        .catch(() => {})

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
      if (isDev) {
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
    if (![10, 15, 20].includes(durationSec)) {
      setError('Please select a valid review length.')
      return
    }

    setSaving(true)
    try {
      const supabase = createSupabaseClient()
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
      if (isDev) {
        console.error('Settings save error:', err)
      }
      setError(err?.message || 'Could not save settings. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <Toast
        message={savedMessage}
        variant="success"
        onDismiss={() => setSavedMessage(null)}
      />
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
            Optional square logo shown above your business name on the review page (PNG, JPG, or WebP, automatically resized and stripped of metadata).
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

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line-subtle pt-4">
            {savedMessage && (
              <span
                role="status"
                aria-live="polite"
                className="inline-flex items-center gap-1.5 text-body font-medium text-accent"
              >
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                {savedMessage}
              </span>
            )}
            <Button type="submit" variant="primary" size="md" loading={saving}>
              {saving ? 'Saving...' : 'Save changes'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
