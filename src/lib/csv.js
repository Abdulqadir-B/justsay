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

  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((row) => row.map(escapeCsvCell).join(','))
      .join('\r\n')

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const slug = String(businessName || 'justsay')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'justsay'
  const dateStamp = new Date().toISOString().split('T')[0]

  const link = document.createElement('a')
  link.href = url
  link.download = `${slug}-reviews-${dateStamp}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
