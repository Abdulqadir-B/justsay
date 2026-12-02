import { useState, useRef, useCallback, useEffect } from 'react'
import { Mic, Square, Play, Pause, RotateCcw, Send, Loader2, Volume2, AlertCircle } from 'lucide-react'
import { Button } from './ui/index.js'

const DEFAULT_MAX_SECONDS = 15
const RING_RADIUS = 52
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

const MIME_CANDIDATES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4;codecs=mp4a.40.2',
  'audio/mp4',
  'audio/ogg;codecs=opus',
  'audio/ogg',
]

function pickSupportedMimeType() {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return ''
  }
  return MIME_CANDIDATES.find((type) => MediaRecorder.isTypeSupported(type)) ?? ''
}

function getRecorderError(err) {
  const name = err?.name || ''
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
    return {
      kind: 'permission',
      title: 'Microphone permission denied',
      message: 'Allow microphone access in your browser settings, then tap Try again.',
    }
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return {
      kind: 'no-mic',
      title: 'No microphone found',
      message: 'Connect or enable a microphone on this device to leave a voice review.',
    }
  }
  if (name === 'NotSupportedError' || name === 'TypeError') {
    return {
      kind: 'unsupported',
      title: 'Browser not supported',
      message: 'This browser cannot record audio here. Try opening the link in Chrome, Safari, or Edge.',
    }
  }
  return {
    kind: 'generic',
    title: 'Could not start recording',
    message: 'Something interrupted microphone access. Please check your device and try again.',
  }
}

/**
 * Mobile-first voice recorder with circular progress, live waveform,
 * cross-browser MIME fallbacks (WebM -> MP4 -> Ogg), and explicit error states.
 */
export default function VoiceRecorder({ onSubmit, isSubmitting, maxSeconds = DEFAULT_MAX_SECONDS }) {
  const maxRecordingSeconds = Number(maxSeconds) > 0 ? Number(maxSeconds) : DEFAULT_MAX_SECONDS
  const maxRecordingMs = maxRecordingSeconds * 1000
  const [state, setState] = useState('idle') // 'idle' | 'requesting' | 'recording' | 'recorded' | 'error'
  const [elapsedMs, setElapsedMs] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [playbackTime, setPlaybackTime] = useState(0)
  const [audioDuration, setAudioDuration] = useState(0)
  const [errorInfo, setErrorInfo] = useState(null)
  const [audioLevels, setAudioLevels] = useState([0.2, 0.3, 0.45, 0.6, 0.6, 0.45, 0.3, 0.2])

  const mediaRecorderRef = useRef(null)
  const streamRef = useRef(null)
  const chunksRef = useRef([])
  const audioBlobRef = useRef(null)
  const mimeTypeRef = useRef('audio/webm')
  const audioElementRef = useRef(null)
  const audioUrlRef = useRef(null)
  const progressIntervalRef = useRef(null)
  const recordingTimeoutRef = useRef(null)
  const recordStartTimeRef = useRef(0)
  const audioContextRef = useRef(null)
  const analyserRef = useRef(null)
  const animFrameRef = useRef(null)

  const stopAudioAnalyser = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current)
      animFrameRef.current = null
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(() => {})
      audioContextRef.current = null
    }
    analyserRef.current = null
  }, [])

  const revokeAudioUrl = useCallback(() => {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current)
      audioUrlRef.current = null
    }
  }, [])

  const cleanup = useCallback(() => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current)
      progressIntervalRef.current = null
    }
    if (recordingTimeoutRef.current) {
      clearTimeout(recordingTimeoutRef.current)
      recordingTimeoutRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    if (audioElementRef.current) {
      audioElementRef.current.pause()
      audioElementRef.current = null
    }
    revokeAudioUrl()
    stopAudioAnalyser()
  }, [revokeAudioUrl, stopAudioAnalyser])

  useEffect(() => {
    return cleanup
  }, [cleanup])

  const stopRecording = useCallback(() => {
    stopAudioAnalyser()

    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop()
    }
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current)
      progressIntervalRef.current = null
    }
    if (recordingTimeoutRef.current) {
      clearTimeout(recordingTimeoutRef.current)
      recordingTimeoutRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
  }, [stopAudioAnalyser])

  const startRecording = useCallback(async () => {
    setErrorInfo(null)
    chunksRef.current = []

    const supportsMedia =
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== 'undefined'

    if (!supportsMedia) {
      setErrorInfo({
        kind: 'unsupported',
        title: 'Browser not supported',
        message: 'This browser cannot record audio here. Try opening the link in Chrome, Safari, or Edge.',
      })
      setState('error')
      return
    }

    setState('requesting')

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream

      const selectedMimeType = pickSupportedMimeType()
      let mediaRecorder
      try {
        mediaRecorder = selectedMimeType
          ? new MediaRecorder(stream, { mimeType: selectedMimeType })
          : new MediaRecorder(stream)
      } catch {
        mediaRecorder = new MediaRecorder(stream)
      }

      const resolvedMimeType = selectedMimeType || mediaRecorder.mimeType || 'audio/mp4'
      mimeTypeRef.current = resolvedMimeType
      mediaRecorderRef.current = mediaRecorder

      // Start real-time audio analyser for live waveform
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext
        if (AudioContextClass) {
          const audioCtx = new AudioContextClass()
          const source = audioCtx.createMediaStreamSource(stream)
          const analyser = audioCtx.createAnalyser()
          analyser.fftSize = 32
          analyser.smoothingTimeConstant = 0.7
          source.connect(analyser)

          audioContextRef.current = audioCtx
          analyserRef.current = analyser

          const dataArray = new Uint8Array(analyser.frequencyBinCount)
          const renderLoop = () => {
            if (!analyserRef.current) return
            analyserRef.current.getByteFrequencyData(dataArray)
            const levels = [
              Math.max(0.18, (dataArray[1] || 0) / 255),
              Math.max(0.24, (dataArray[2] || 0) / 255),
              Math.max(0.3, (dataArray[3] || 0) / 255),
              Math.max(0.36, (dataArray[4] || 0) / 255),
              Math.max(0.36, (dataArray[5] || 0) / 255),
              Math.max(0.3, (dataArray[6] || 0) / 255),
              Math.max(0.24, (dataArray[7] || 0) / 255),
              Math.max(0.18, (dataArray[8] || 0) / 255),
            ]
            setAudioLevels(levels)
            animFrameRef.current = requestAnimationFrame(renderLoop)
          }
          renderLoop()
        }
      } catch {
        // Waveform gracefully remains static if AudioContext is restricted
      }

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data)
        }
      }

      mediaRecorder.onstop = () => {
        const blobType = resolvedMimeType.split(';')[0] || 'audio/webm'
        const blob = new Blob(chunksRef.current, { type: blobType })
        audioBlobRef.current = blob

        const measuredElapsedSec = Math.min(
          maxRecordingSeconds,
          Math.max(0.5, (Date.now() - recordStartTimeRef.current) / 1000)
        )
        setAudioDuration(measuredElapsedSec)
        setState('recorded')

        revokeAudioUrl()
        const url = URL.createObjectURL(blob)
        audioUrlRef.current = url
        const tempAudio = new Audio(url)
        tempAudio.onloadedmetadata = () => {
          if (Number.isFinite(tempAudio.duration) && tempAudio.duration > 0) {
            setAudioDuration(Math.min(maxRecordingSeconds, tempAudio.duration))
          }
        }
      }

      recordStartTimeRef.current = Date.now()
      setElapsedMs(0)
      mediaRecorder.start()
      setState('recording')

      progressIntervalRef.current = setInterval(() => {
        const nextElapsed = Math.min(maxRecordingMs, Date.now() - recordStartTimeRef.current)
        setElapsedMs(nextElapsed)
        if (nextElapsed >= maxRecordingMs && progressIntervalRef.current) {
          clearInterval(progressIntervalRef.current)
        }
      }, 100)

      recordingTimeoutRef.current = setTimeout(() => {
        stopRecording()
      }, maxRecordingMs)
    } catch (err) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop())
        streamRef.current = null
      }
      setErrorInfo(getRecorderError(err))
      setState('error')
    }
  }, [maxRecordingMs, maxRecordingSeconds, revokeAudioUrl, stopRecording])

  const handlePlayPause = useCallback(() => {
    if (!audioBlobRef.current) return

    if (isPlaying && audioElementRef.current) {
      audioElementRef.current.pause()
      setIsPlaying(false)
      return
    }

    if (!audioUrlRef.current) {
      audioUrlRef.current = URL.createObjectURL(audioBlobRef.current)
    }

    // Reuse the existing audio element if it hasn't ended; only create a new
    // one on first play or after the previous playback reached its end.
    if (!audioElementRef.current || audioElementRef.current.ended) {
      const audio = new Audio(audioUrlRef.current)
      audioElementRef.current = audio

      audio.ontimeupdate = () => {
        setPlaybackTime(audio.currentTime)
      }

      audio.onended = () => {
        setIsPlaying(false)
        setPlaybackTime(0)
      }
    }

    audioElementRef.current.play().catch(() => {
      setIsPlaying(false)
    })
    setIsPlaying(true)
  }, [isPlaying])

  const handleRerecord = useCallback(() => {
    audioBlobRef.current = null
    if (audioElementRef.current) {
      audioElementRef.current.pause()
      audioElementRef.current = null
    }
    revokeAudioUrl()
    setIsPlaying(false)
    setPlaybackTime(0)
    setAudioDuration(0)
    setElapsedMs(0)
    setErrorInfo(null)
    setState('idle')
  }, [revokeAudioUrl])

  const handleSubmit = useCallback(async () => {
    if (!audioBlobRef.current) return
    const cleanType = (mimeTypeRef.current || 'audio/webm').split(';')[0].trim()
    await onSubmit(audioBlobRef.current, cleanType)
  }, [onSubmit])

  const remainingSeconds = Math.max(0, Math.ceil((maxRecordingMs - elapsedMs) / 1000))
  const progressRatio = Math.min(1, Math.max(0, elapsedMs / maxRecordingMs))
  const dashOffset = RING_CIRCUMFERENCE * (1 - progressRatio)

  // Processing state takes precedence while submitting
  if (isSubmitting) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col items-center gap-4 py-8 text-center animate-fade-in"
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-card border border-line bg-surface-elevated text-accent">
          <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
        </div>
        <div>
          <p className="text-body-lg font-medium text-ink-primary">Processing your review</p>
          <p className="mt-1 text-body text-ink-secondary">
            Transcribing speech and extracting insights...
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center">
      {/* STATE 1: IDLE */}
      {state === 'idle' && (
        <div className="flex flex-col items-center gap-5 py-2">
          <button
            type="button"
            onClick={startRecording}
            disabled={isSubmitting}
            aria-label={`Start ${maxRecordingSeconds}-second voice review recording`}
            className="group relative flex h-28 w-28 cursor-pointer items-center justify-center rounded-full border border-accent/30 bg-accent text-accent-foreground shadow-elevated transition-transform duration-base ease-smooth hover:scale-[1.03] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-surface-card"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-2 rounded-full border border-accent-foreground/20"
            />
            <Mic className="relative z-10 h-9 w-9" aria-hidden="true" />
          </button>

          <div className="text-center">
            <p className="text-body-lg font-semibold text-ink-primary">Tap to record</p>
            <p className="mt-1 text-body text-ink-secondary">
              Speak naturally for up to {maxRecordingSeconds} seconds
            </p>
          </div>
        </div>
      )}

      {/* STATE 2: REQUESTING MICROPHONE PERMISSION */}
      {state === 'requesting' && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col items-center gap-5 py-4 text-center animate-fade-in"
        >
          <div className="flex h-24 w-24 items-center justify-center rounded-full border border-line bg-surface-elevated text-accent">
            <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
          </div>
          <div>
            <p className="text-body-lg font-semibold text-ink-primary">Requesting microphone</p>
            <p className="mt-1 text-body text-ink-secondary">
              Allow access when prompted by your browser
            </p>
          </div>
        </div>
      )}

      {/* STATE 3: RECORDING WITH CIRCULAR COUNTDOWN & LIVE WAVEFORM */}
      {state === 'recording' && (
        <div
          role="region"
          aria-label="Active voice recording"
          className="flex w-full max-w-xs flex-col items-center gap-5 animate-fade-in"
        >
          <div className="relative flex h-32 w-32 items-center justify-center">
            <svg
              aria-hidden="true"
              viewBox="0 0 120 120"
              className="h-32 w-32 -rotate-90"
            >
              <circle
                cx="60"
                cy="60"
                r={RING_RADIUS}
                fill="none"
                stroke="#27272a"
                strokeWidth="5"
              />
              <circle
                cx="60"
                cy="60"
                r={RING_RADIUS}
                fill="none"
                stroke="#10b981"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-100 ease-linear"
              />
            </svg>

            <button
              type="button"
              onClick={stopRecording}
              aria-label={`Stop recording (${remainingSeconds} seconds remaining)`}
              className="absolute flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-full border border-line-strong bg-surface-elevated text-ink-primary transition-transform duration-fast hover:bg-surface-hover active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <Square className="h-5 w-5 fill-sentiment-negative text-sentiment-negative" aria-hidden="true" />
              <span className="text-caption font-semibold">Stop</span>
            </button>
          </div>

          <div className="text-center" aria-live="polite">
            <span className="font-mono text-heading-md font-semibold tabular-nums text-ink-primary">
              {remainingSeconds}s
            </span>
            <p className="mt-1 text-body text-ink-secondary">Tap Stop when you finish speaking</p>
          </div>

          {/* Live Waveform */}
          <div
            aria-hidden="true"
            className="flex h-12 w-full items-center justify-center gap-1.5 rounded-control border border-line bg-surface px-4"
          >
            {audioLevels.map((lvl, index) => (
              <div
                key={index}
                className="w-1.5 rounded-full bg-accent transition-all duration-75"
                style={{
                  height: `${Math.round(lvl * 100)}%`,
                  minHeight: '6px',
                  maxHeight: '34px',
                }}
              />
            ))}
          </div>

          <div className="flex items-center gap-2 text-caption font-medium text-accent">
            <span className="h-2 w-2 rounded-full bg-accent animate-pulse-live" aria-hidden="true" />
            <span>Listening</span>
          </div>
        </div>
      )}

      {/* STATE 4: RECORDED & PREVIEW */}
      {state === 'recorded' && (
        <div className="flex w-full max-w-sm flex-col items-center gap-5 animate-fade-in">
          <div className="w-full space-y-3 rounded-card border border-line bg-surface p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-body font-medium text-ink-primary">
                <Volume2 className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>Preview recording</span>
              </div>
              <span className="font-mono text-caption tabular-nums text-ink-secondary">
                {playbackTime.toFixed(1)}s / {(audioDuration || maxRecordingSeconds).toFixed(1)}s
              </span>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-elevated">
              <div
                className="h-full bg-accent transition-all duration-100"
                style={{
                  width: `${audioDuration > 0 ? Math.min(100, (playbackTime / audioDuration) * 100) : 0}%`,
                }}
              />
            </div>

            <div className="pt-1">
              <Button
                variant="secondary"
                size="md"
                fullWidth
                onClick={handlePlayPause}
                aria-label={isPlaying ? 'Pause recorded review' : 'Play recorded review'}
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-4 w-4" aria-hidden="true" />
                    Pause preview
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" aria-hidden="true" />
                    Listen to preview
                  </>
                )}
              </Button>
            </div>
          </div>

          <div className="grid w-full grid-cols-2 gap-3">
            <Button
              variant="secondary"
              size="lg"
              onClick={handleRerecord}
              aria-label="Discard and record again"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Re-record
            </Button>
            <Button
              variant="primary"
              size="lg"
              onClick={handleSubmit}
              aria-label="Submit voice review"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Submit
            </Button>
          </div>
        </div>
      )}

      {/* STATE 5: ERROR */}
      {state === 'error' && errorInfo && (
        <div
          role="alert"
          className="flex w-full max-w-sm flex-col items-center gap-4 py-4 text-center animate-fade-in"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-card border border-sentiment-negative/30 bg-sentiment-negative/10 text-rose-300">
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-body-lg font-semibold text-ink-primary">{errorInfo.title}</p>
            <p className="mt-1.5 text-body text-ink-secondary">{errorInfo.message}</p>
          </div>
          <Button variant="secondary" size="lg" onClick={handleRerecord} className="min-w-[140px]">
            Try again
          </Button>
        </div>
      )}
    </div>
  )
}
