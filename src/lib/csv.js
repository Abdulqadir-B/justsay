const FORMULA_PREFIX = /^[=+\-@\t\r]/

/**
 * Escapes a single CSV cell, guarding against formula injection in spreadsheets.
 */
function escapeCsvCell(value) {
  let str = value == null ? '' : String(value)
  if (FORMULA_PREFIX.test(str)) {
    str = `'${str}`
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

/**
 * Serializes headers + rows into a UTF-8 BOM CSV file and triggers a browser download.
 */
function downloadCsv(headers, rows, filename) {
  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((row) => row.map(escapeCsvCell).join(','))
      .join('\r\n')

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function slugifyName(name, fallback = 'justsay') {
  return (
    String(name || fallback)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || fallback
  )
}

/**
 * Converts an array of review rows into a UTF-8 BOM CSV string and downloads it.
 */
export function exportReviewsToCsv(reviews, businessName = 'justsay') {
  const headers = [
    'Date',
    'Star Rating',
    'Sentiment',
    'Sentiment Score',
    'Keywords',
    'Transcript',
  ]

  const rows = reviews.map((r) => [
    r.created_at ? new Date(r.created_at).toISOString() : '',
    r.star_rating ?? '',
    r.sentiment ?? '',
    typeof r.sentiment_score === 'number' ? r.sentiment_score.toFixed(2) : '',
    Array.isArray(r.keywords) ? r.keywords.join('; ') : '',
    r.transcript ?? '',
  ])

  const slug = slugifyName(businessName)
  const dateStamp = new Date().toISOString().split('T')[0]
  downloadCsv(headers, rows, `${slug}-reviews-${dateStamp}.csv`)
}

/**
 * Exports admin platform businesses summary rows to a UTF-8 BOM CSV file.
 */
export function exportAdminBusinessesToCsv(businesses) {
  const headers = [
    'Business Name',
    'Owner Email',
    'Type',
    'Created At',
    'Total Reviews',
    'Avg Star Rating',
    'Positive %',
    'Logo Configured',
    'Custom Prompt Configured',
    'Review Length (s)',
    'Last Review At',
  ]

  const rows = businesses.map((b) => [
    b.name ?? '',
    b.owner_email ?? '',
    b.is_demo ? 'Demo' : 'Live',
    b.created_at ? new Date(b.created_at).toISOString() : '',
    b.total_reviews ?? 0,
    Number(b.average_star_rating ?? 0).toFixed(2),
    `${Number(b.positive_pct ?? 0).toFixed(1)}%`,
    b.has_logo ? 'Yes' : 'No',
    b.has_custom_prompt ? 'Yes' : 'No',
    b.review_length_seconds ?? 15,
    b.last_review_at ? new Date(b.last_review_at).toISOString() : '',
  ])

  const dateStamp = new Date().toISOString().split('T')[0]
  downloadCsv(headers, rows, `justsay-admin-businesses-${dateStamp}.csv`)
}
