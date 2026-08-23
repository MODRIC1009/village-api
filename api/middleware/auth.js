const jwt = require('jsonwebtoken')
const bcrypt = require('bcryptjs')
const prisma = require('../lib/prisma')

const JWT_SECRET = process.env.JWT_SECRET

// ── Verify JWT token for dashboard login ──────────────
const verifyJWT = (req, res, next) => {
  if (!JWT_SECRET) return res.status(503).json({ success: false, error: { code: 'SERVICE_MISCONFIGURED', message: 'Authentication is not configured' }, requestId: req.requestId })
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) {
    return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'No token provided' }, requestId: req.requestId })
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET)
    req.user = decoded
    next()
  } catch (err) {
    return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Invalid or expired token' }, requestId: req.requestId })
  }
}

// ── Verify admin role ─────────────────────────────────
const verifyAdmin = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Admin access required' }, requestId: req.requestId })
  }
  next()
}

// ── Verify API Key for B2B access ─────────────────────
const verifyApiKey = async (req, res, next) => {
  const apiKey = req.headers['x-api-key']
  const apiSecret = req.headers['x-api-secret']

  if (!apiKey || !apiSecret || typeof apiKey !== 'string' || typeof apiSecret !== 'string') {
    return res.status(401).json({ 
      success: false, 
      error: { code: 'INVALID_API_CREDENTIALS', message: 'X-API-Key and X-API-Secret headers are required' },
      requestId: req.requestId
    })
  }

  try {
    const keyRecord = await prisma.apiKey.findUnique({
      where: { key: apiKey },
      include: { user: true }
    })

    const validSecret = keyRecord && await bcrypt.compare(apiSecret, keyRecord.secretHash)
    if (!keyRecord || !validSecret || keyRecord.status !== 'Active' || (keyRecord.expiresAt && keyRecord.expiresAt <= new Date())) {
      return res.status(401).json({ 
        success: false, 
        error: { code: 'INVALID_API_CREDENTIALS', message: 'Invalid, expired, or revoked API credentials' },
        requestId: req.requestId
      })
    }

    if (keyRecord.user.status !== 'ACTIVE') {
      return res.status(403).json({ 
        success: false, 
        error: { code: 'ACCESS_DENIED', message: 'Account is not active' },
        requestId: req.requestId
      })
    }

    req.apiKey = keyRecord
    req.user = keyRecord.user
    prisma.apiKey.update({ where: { id: keyRecord.id }, data: { lastUsedAt: new Date() } }).catch(() => {})
    next()
  } catch (err) {
    return next(err)
  }
}

module.exports = { verifyJWT, verifyAdmin, verifyApiKey }
