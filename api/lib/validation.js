const MAX_PAGE_SIZE = 100

function positiveInteger(value, fallback, maximum = Number.MAX_SAFE_INTEGER) {
  if (value === undefined || value === '') return fallback
  if (!/^\d+$/.test(String(value))) return null
  const parsed = Number(value)
  return parsed >= 1 && parsed <= maximum ? parsed : null
}

function pageParameters(query, { defaultLimit = 20, maxLimit = MAX_PAGE_SIZE } = {}) {
  const page = positiveInteger(query.page, 1)
  const limit = positiveInteger(query.limit, defaultLimit, maxLimit)
  return page && limit ? { page, limit } : null
}

function requiredString(value, { min = 1, max = 255 } = {}) {
  if (typeof value !== 'string') return null
  const cleaned = value.trim()
  return cleaned.length >= min && cleaned.length <= max ? cleaned : null
}

function email(value) {
  const cleaned = requiredString(value, { min: 3, max: 254 })
  return cleaned && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned) ? cleaned.toLowerCase() : null
}

module.exports = { MAX_PAGE_SIZE, positiveInteger, pageParameters, requiredString, email }
