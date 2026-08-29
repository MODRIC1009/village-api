const jwt = require('jsonwebtoken')
const bcrypt = require('bcryptjs')
const prisma = require('../lib/prisma')
const { fail } = require('../lib/errors')

const JWT_SECRET = process.env.JWT_SECRET || 'village-api-secret-key'

// ── Verify JWT token for dashboard login ──────────────
const verifyJWT = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) {
    return fail(res, 401, 'UNAUTHORIZED', 'No token provided')
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET)
    req.user = decoded
    next()
  } catch (err) {
    return fail(res, 401, 'UNAUTHORIZED', 'Invalid token')
  }
}

// ── Verify admin role ─────────────────────────────────
const verifyAdmin = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return fail(res, 403, 'FORBIDDEN', 'Admin access required')
  }
  next()
}

// ── Verify API Key for B2B access ─────────────────────
const verifyApiKey = async (req, res, next) => {
  const apiKey = req.headers['x-api-key']

  if (!apiKey) {
    return fail(res, 401, 'INVALID_API_KEY', 'API key required')
  }

  try {
    const keyRecord = await prisma.apiKey.findUnique({
      where: { key: apiKey },
      include: { user: true }
    })

    if (!keyRecord || keyRecord.status !== 'Active') {
      return fail(res, 401, 'INVALID_API_KEY', 'Invalid or revoked API key')
    }

    if (keyRecord.user.status !== 'ACTIVE') {
      return fail(res, 403, 'ACCESS_DENIED', 'Account not approved yet')
    }

    req.apiKey = keyRecord
    req.user = keyRecord.user
    next()
  } catch (err) {
    next(err)
  }
}

module.exports = { verifyJWT, verifyAdmin, verifyApiKey }