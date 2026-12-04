'use client'

import { useEffect, useState } from 'react'
import { ArrowLeft, CheckCircle2, Eye, EyeOff } from 'lucide-react'
import BrandLogo from './BrandLogo.jsx'
import { Button, Card, Input, SegmentedControl } from './ui/index.js'

function GoogleMark() {
  return (
    <svg aria-hidden="true" className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
      <path
        fill="#EA4335"
        d="M12 10.2v4.1h5.8c-.25 1.32-1.75 3.87-5.8 3.87A6.17 6.17 0 1 1 12 5.83c2.35 0 3.93 1 4.83 1.85l3.3-3.2C18.02 2.5 15.27 1.3 12 1.3a10.7 10.7 0 1 0 0 21.4c6.18 0 10.3-4.34 10.3-10.45 0-.7-.08-1.23-.17-1.75H12Z"
      />
      <path
        fill="#4285F4"
        d="M22.3 10.5H12v4.1h5.8c-.28 1.37-1.17 2.53-2.46 3.3l3.53 2.74c2.1-1.94 3.43-4.8 3.43-8.39 0-.7-.08-1.23-.17-1.75Z"
      />
      <path
        fill="#FBBC05"
        d="M5.05 14.28a6.43 6.43 0 0 1 0-4.56L1.4 6.9a10.7 10.7 0 0 0 0 10.2l3.65-2.82Z"
      />
      <path
        fill="#34A853"
        d="M12 22.7c3.27 0 6.02-1.08 8.03-2.93l-3.53-2.74c-.98.66-2.23 1.14-4.5 1.14-3.45 0-6.37-2.33-7.42-5.47L.9 15.52A10.7 10.7 0 0 0 12 22.7Z"
      />
    </svg>
  )
}

function validateEmail(value) {
  const trimmed = value.trim()
  if (!trimmed) return 'Enter your email address.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return 'Enter a valid email address.'
  return null
}

function validateSignupPassword(value) {
  if (value.length < 6) return 'Use at least 6 characters.'
  if (!/[a-z]/.test(value) || !/[A-Z]/.test(value) || !/[0-9]/.test(value)) {
    return 'Include a lowercase letter, an uppercase letter, and a number.'
  }
  return null
}

export default function LoginPageContent({ LinkComponent, navigate, createSupabaseClient, isDev }) {
  const Link = LinkComponent
  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [touched, setTouched] = useState({ email: false, password: false, confirm: false })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [signUpSuccess, setSignUpSuccess] = useState(false)

  useEffect(() => {
    let active = true
    const supabase = createSupabaseClient()

    supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) navigate('/dashboard', { replace: true })
    })

    return () => {
      active = false
    }
  }, [createSupabaseClient, navigate])

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('authError') === 'callback') {
      setError('We could not complete sign-in. Please try again.')
    }
  }, [])

  function switchMode(next) {
    setMode(next)
    setError(null)
    setEmail('')
    setPassword('')
    setConfirmPassword('')
    setTouched({ email: false, password: false, confirm: false })
    setShowPassword(false)
    setShowConfirmPassword(false)
    setSignUpSuccess(false)
  }

  const emailError = touched.email ? validateEmail(email) : null
  const passwordError =
    touched.password && mode === 'signup'
      ? validateSignupPassword(password)
      : touched.password && !password
        ? 'Enter your password.'
        : null
  const confirmError =
    touched.confirm && mode === 'signup' && password !== confirmPassword
      ? 'Passwords do not match.'
      : null

  async function handleGoogleSignIn() {
    setError(null)
    setLoading(true)

    try {
      const supabase = createSupabaseClient()
      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin + '/auth/callback',
        },
      })

      if (authError) setError(authError.message)
    } catch (err) {
      if (isDev) {
        console.error('Google authentication error:', err)
      }
      setError(err?.message || 'Unable to continue with Google. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    setTouched({ email: true, password: true, confirm: true })

    const emailMsg = validateEmail(email)
    if (emailMsg) {
      setError(emailMsg)
      return
    }

    if (mode === 'signin' && !password) {
      setError('Enter your password.')
      return
    }

    if (mode === 'signup') {
      const pwdMsg = validateSignupPassword(password)
      if (pwdMsg) {
        setError(pwdMsg)
        return
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.')
        return
      }
    }

    setLoading(true)

    try {
      const supabase = createSupabaseClient()
      const cleanEmail = email.trim().toLowerCase()

      if (mode === 'signin') {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        })
        if (authError) {
          setError(authError.message)
          return
        }
        navigate('/dashboard')
      } else {
        const { data, error: authError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: window.location.origin + '/auth/callback',
          },
        })
        if (authError) {
          setError(authError.message)
          return
        }

        if (data?.session) {
          navigate('/dashboard')
          return
        }

        if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          setError('An account with this email already exists. Switch to Sign in instead.')
          return
        }

        setSignUpSuccess(true)
      }
    } catch (err) {
      if (isDev) {
        console.error('Authentication error:', err)
      }
      setError(err?.message || 'An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-7 flex flex-col items-center gap-3 text-center">
          <Link to="/" aria-label="JustSay home" className="rounded-control">
            <BrandLogo size="lg" showName={false} />
          </Link>
          <div>
            <h1 className="text-heading-md font-semibold tracking-tight text-ink-primary">
              {mode === 'signin' ? 'Sign in to JustSay' : 'Create your JustSay account'}
            </h1>
            <p className="mt-1.5 text-body text-ink-secondary">
              {mode === 'signin'
                ? 'Access your business dashboard and live voice reviews.'
                : 'Set up your free review link and QR code in under a minute.'}
            </p>
          </div>
        </div>

        <Card variant="default" padding="lg">
          <SegmentedControl
            ariaLabel="Authentication mode"
            value={mode}
            onChange={switchMode}
            fullWidth
            className="mb-5"
            options={[
              { value: 'signin', label: 'Sign in' },
              { value: 'signup', label: 'Create account' },
            ]}
          />

          <Button
            variant="secondary"
            size="lg"
            fullWidth
            onClick={handleGoogleSignIn}
            disabled={loading}
          >
            <GoogleMark />
            Continue with Google
          </Button>

          <div className="my-5 flex items-center gap-3 text-caption uppercase tracking-wider text-ink-muted">
            <div className="h-px flex-1 bg-line" />
            <span>or with email</span>
            <div className="h-px flex-1 bg-line" />
          </div>

          {signUpSuccess ? (
            <div className="flex flex-col items-center gap-3 rounded-card border border-accent/25 bg-accent/10 px-4 py-6 text-center animate-fade-in">
              <CheckCircle2 className="h-8 w-8 text-accent" aria-hidden="true" />
              <div>
                <p className="text-body-lg font-semibold text-ink-primary">Check your email</p>
                <p className="mt-1.5 text-body text-ink-secondary">
                  We sent a confirmation link to{' '}
                  <span className="font-medium text-ink-primary">{email}</span>. Click it to verify your email and finish creating your account.
                </p>
              </div>
              <Button variant="secondary" size="md" className="mt-2" onClick={() => switchMode('signin')}>
                Back to Sign in
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <Input
                id="email"
                label="Work email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                placeholder="name@business.com"
                error={emailError}
                required
              />

              <Input
                id="password"
                label="Password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                placeholder="Enter your password"
                hint={
                  mode === 'signup' && !passwordError
                    ? 'At least 6 characters with uppercase, lowercase, and a number.'
                    : undefined
                }
                error={passwordError}
                required
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-control text-ink-muted transition-colors hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
              />

              {mode === 'signup' && (
                <Input
                  id="confirmPassword"
                  label="Confirm password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  onBlur={() => setTouched((prev) => ({ ...prev, confirm: true }))}
                  placeholder="Re-enter your password"
                  error={confirmError}
                  required
                  rightElement={
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((visible) => !visible)}
                      aria-label={
                        showConfirmPassword
                          ? 'Hide confirmation password'
                          : 'Show confirmation password'
                      }
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-control text-ink-muted transition-colors hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  }
                />
              )}

              {error && (
                <div
                  role="alert"
                  className="rounded-control border border-sentiment-negative/30 bg-sentiment-negative/10 px-3.5 py-2.5 text-body text-rose-200 animate-fade-in"
                >
                  {error}
                </div>
              )}

              <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
                {loading
                  ? mode === 'signin'
                    ? 'Signing in...'
                    : 'Creating account...'
                  : mode === 'signin'
                    ? 'Sign in'
                    : 'Create account'}
              </Button>
            </form>
          )}
        </Card>

        <div className="mt-5 text-center">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-control px-3 text-body text-ink-secondary transition-colors hover:text-ink-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to home
          </Link>
        </div>
      </div>
    </main>
  )
}
