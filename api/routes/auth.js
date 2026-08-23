const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const crypto = require('crypto')
const { verifyJWT } = require('../middleware/auth')
const prisma = require('../lib/prisma')
const { email: validEmail, requiredString, positiveInteger } = require('../lib/validation')
const { PLAN_LIMITS } = require('../middleware/rateLimit')

const router = express.Router()
const JWT_SECRET = process.env.JWT_SECRET

// ── Admin Login ───────────────────────────────────────
router.post('/admin/login', async (req, res, next) => {
  try {
    const { email, password } = req.body
    if (!JWT_SECRET || !process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
      return res.status(503).json({ success: false, error: { code: 'SERVICE_MISCONFIGURED', message: 'Admin authentication is not configured' }, requestId: req.requestId })
    }

    const adminEmail = process.env.ADMIN_EMAIL
    const adminPassword = process.env.ADMIN_PASSWORD

    if (typeof email !== 'string' || typeof password !== 'string' || email.trim().toLowerCase() !== adminEmail.trim().toLowerCase() || password !== adminPassword) {
      return res.status(401).json({ 
        success: false, 
        error: { code: 'INVALID_CREDENTIALS', message: 'Invalid credentials' },
        requestId: req.requestId
      })
    }

    const token = jwt.sign(
      { email, role: 'admin' },
      JWT_SECRET,
      { expiresIn: '24h' }
    )

    res.json({ 
      success: true, 
      token,
      user: { email, role: 'admin' }
    })
  } catch (err) {
    next(err)
  }
})

// ── B2B User Registration ─────────────────────────────
router.post('/register', async (req, res, next) => {
  try {
    const { password } = req.body
    const email = validEmail(req.body.email)
    const businessName = requiredString(req.body.businessName, { min: 2, max: 120 })

    if (!email || typeof password !== 'string' || password.length < 12 || !businessName) {
      return res.status(400).json({ 
        success: false, 
        error: { code: 'INVALID_INPUT', message: 'Provide a valid email, business name, and password of at least 12 characters' },
        requestId: req.requestId
      })
    }

    // Check if user exists
    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
      return res.status(409).json({ success: false, error: { code: 'EMAIL_EXISTS', message: 'Email already registered' }, requestId: req.requestId })
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        businessName,
        planType: 'Free',
        status: 'PENDING'
      }
    })

    res.status(201).json({ 
      success: true, 
      message: 'Registration successful! Awaiting admin approval.',
      user: { 
        id: user.id, 
        email: user.email, 
        businessName: user.businessName,
        status: user.status 
      }
    })
  } catch (err) {
    next(err)
  }
})

// ── B2B User Login ────────────────────────────────────
router.post('/login', async (req, res, next) => {
  try {
    const email = validEmail(req.body.email)
    const { password } = req.body
    if (!email || typeof password !== 'string') return res.status(400).json({ success: false, error: { code: 'INVALID_INPUT', message: 'Email and password are required' }, requestId: req.requestId })

    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) {
      return res.status(401).json({ success: false, error: { code: 'INVALID_CREDENTIALS', message: 'Invalid credentials' }, requestId: req.requestId })
    }

    const valid = await bcrypt.compare(password, user.password)
    if (!valid) {
      return res.status(401).json({ success: false, error: { code: 'INVALID_CREDENTIALS', message: 'Invalid credentials' }, requestId: req.requestId })
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: 'user', plan: user.planType },
      JWT_SECRET,
      { expiresIn: '24h' }
    )

    res.json({ 
      success: true, 
      token,
      user: { 
        id: user.id, 
        email: user.email, 
        businessName: user.businessName,
        planType: user.planType,
        status: user.status
      }
    })
  } catch (err) {
    next(err)
  }
})

// ── Generate API Key ──────────────────────────────────
router.post('/apikeys', verifyJWT, async (req, res, next) => {
  try {
    const name = requiredString(req.body.name || 'My API Key', { min: 1, max: 80 })
    const userId = req.user.id

    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user || user.status !== 'ACTIVE') {
      return res.status(403).json({ 
        success: false, 
        error: { code: 'ACCOUNT_INACTIVE', message: 'Account must be approved before generating API keys' },
        requestId: req.requestId
      })
    }

    // Check max 5 keys
    const keyCount = await prisma.apiKey.count({ 
      where: { userId, status: 'Active' } 
    })
    if (keyCount >= 5) {
      return res.status(400).json({ 
        success: false, 
        error: { code: 'KEY_LIMIT_REACHED', message: 'Maximum 5 active API keys allowed' },
        requestId: req.requestId
      })
    }

    // Generate key and secret
    const key = 'ak_' + crypto.randomBytes(16).toString('hex')
    const secret = 'as_' + crypto.randomBytes(16).toString('hex')
    const secretHash = await bcrypt.hash(secret, 10)

    const apiKey = await prisma.apiKey.create({
      data: { key, secretHash, name, userId, status: 'Active' }
    })

    res.status(201).json({
      success: true,
      message: 'API key created! Save your secret — it will not be shown again.',
      data: {
        id: apiKey.id,
        name: apiKey.name,
        key: apiKey.key,
        secret: secret, // Only shown once!
        createdAt: apiKey.createdAt
      }
    })
  } catch (err) {
    next(err)
  }
})

// ── Get My API Keys ───────────────────────────────────
router.get('/apikeys', verifyJWT, async (req, res, next) => {
  try {
    const keys = await prisma.apiKey.findMany({
      where: { userId: req.user.id },
      select: {
        id: true,
        name: true,
        key: true,
        status: true,
        createdAt: true,
        lastUsedAt: true,
        expiresAt: true
      }
    })
    res.json({ success: true, data: keys })
  } catch (err) {
    next(err)
  }
})

// ── My Usage Summary ─────────────────────────────────
router.get('/usage', verifyJWT, async (req, res, next) => {
  try {
    const startOfDay = new Date()
    startOfDay.setUTCHours(0, 0, 0, 0)
    const [todayRequests, recent] = await Promise.all([
      prisma.apiLog.count({ where: { userId: req.user.id, createdAt: { gte: startOfDay } } }),
      prisma.apiLog.groupBy({
        by: ['endpoint'], where: { userId: req.user.id, createdAt: { gte: startOfDay } },
        _count: { endpoint: true }, _avg: { responseTime: true }, orderBy: { _count: { endpoint: 'desc' } }, take: 10
      })
    ])
    const user = await prisma.user.findUnique({ where: { id: req.user.id }, select: { planType: true } })
    const limit = PLAN_LIMITS[user?.planType]?.daily || PLAN_LIMITS.Free.daily
    res.json({ success: true, data: { todayRequests, dailyLimit: limit, remaining: Math.max(0, limit - todayRequests), topEndpoints: recent } })
  } catch (err) {
    next(err)
  }
})

// ── Revoke API Key ────────────────────────────────────
router.delete('/apikeys/:id', verifyJWT, async (req, res, next) => {
  try {
    const id = positiveInteger(req.params.id, null)
    if (!id) return res.status(400).json({ success: false, error: { code: 'INVALID_INPUT', message: 'Invalid API key id' }, requestId: req.requestId })
    const result = await prisma.apiKey.updateMany({
      where: { id, userId: req.user.id, status: 'Active' },
      data: { status: 'Revoked' }
    })
    if (!result.count) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Active API key not found' }, requestId: req.requestId })
    res.json({ success: true, message: 'API key revoked' })
  } catch (err) {
    next(err)
  }
})

module.exports = router
