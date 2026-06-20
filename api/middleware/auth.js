const jwt = require('jsonwebtoken')
const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()
const JWT_SECRET = process.env.JWT_SECRET || 'village-api-secret-key'

// ── Verify JWT token for dashboard login ──────────────
const verifyJWT = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) {
    return res.status(401).json({ success: false, error: 'No token provided' })
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET)
    req.user = decoded
    next()
  } catch (err) {
    return res.status(401).json({ success: false, error: 'Invalid token' })
  }
}

// ── Verify admin role ─────────────────────────────────
const verifyAdmin = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'Admin access required' })
  }
  next()
}

// ── Verify API Key for B2B access ─────────────────────
const verifyApiKey = async (req, res, next) => {
  const apiKey = req.headers['x-api-key']
  const apiSecret = req.headers['x-api-secret']

  if (!apiKey) {
    return res.status(401).json({ 
      success: false, 
      error: 'API key required',
      code: 'INVALID_API_KEY'
    })
  }

  try {
    const keyRecord = await prisma.apiKey.findUnique({
      where: { key: apiKey },
      include: { user: true }
    })

    if (!keyRecord || keyRecord.status !== 'Active') {
      return res.status(401).json({ 
        success: false, 
        error: 'Invalid or revoked API key',
        code: 'INVALID_API_KEY'
      })
    }

    if (keyRecord.user.status !== 'ACTIVE') {
      return res.status(403).json({ 
        success: false, 
        error: 'Account not approved yet',
        code: 'ACCESS_DENIED'
      })
    }

    req.apiKey = keyRecord
    req.user = keyRecord.user
    next()
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message })
  }
}

module.exports = { verifyJWT, verifyAdmin, verifyApiKey }