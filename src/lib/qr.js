import QRCode from 'qrcode'

/**
 * Generates a PNG data URL locally using `qrcode` (no external requests).
 */
export async function generateQrPngDataUrl(text, size = 600) {
  if (!text) return ''
  return QRCode.toDataURL(text, {
    width: size,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#09090b',
      light: '#ffffff',
    },
  })
}

/**
 * Generates an SVG string locally using `qrcode` (no external requests).
 */
export async function generateQrSvgString(text) {
  if (!text) return ''
  return QRCode.toString(text, {
    type: 'svg',
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#09090b',
      light: '#ffffff',
    },
  })
}

/**
 * Triggers a browser file download from a URL or Blob.
 */
export function triggerDownload(href, filename) {
  const link = document.createElement('a')
  link.href = href
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

/**
 * Slugifies a business name for clean download filenames.
 */
export function slugifyFilename(name, fallback = 'justsay') {
  const slug = String(name || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || fallback
}
