const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const crypto = require('crypto')
const { PrismaClient } = require('@prisma/client')
const { verifyJWT } = require('../middleware/auth')

const router = express.Router()
const prisma = new PrismaClient()
const JWT_SECRET = process.env.JWT_SECRET || 'village-api-secret-key'

// ── Admin Login ───────────────────────────────────────
router.post('/admin/login', async (req, res) => {
  try {
    const { email, password } = req.body

    const adminEmail = process.env.ADMIN_EMAIL || 'admin@villageapi.com'
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123'

    console.log('Login attempt:', email)
    console.log('Expected:', adminEmail)
    console.log('Password match:', password === adminPassword)

    if (email.trim() !== adminEmail.trim() || password !== adminPassword) {
      return res.status(401).json({ 
        success: false, 
        error: 'Invalid credentials',
        debug: {
          emailMatch: email === adminEmail,
          receivedEmail: email,
          expectedEmail: adminEmail
        }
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
    res.status(500).json({ success: false, error: err.message })
  }
})

// ── B2B User Registration ─────────────────────────────
router.post('/register', async (req, res) => {
  try {
    const { email, password, businessName, phone } = req.body

    if (!email || !password || !businessName) {
      return res.status(400).json({ 
        success: false, 
        error: 'Email, password and business name are required' 
      })
    }

    // Check if user exists
    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
      return res.status(400).json({ success: false, error: 'Email already registered' })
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
    res.status(500).json({ success: false, error: err.message })
  }
})

// ── B2B User Login ────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body

    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' })
    }

    const valid = await bcrypt.compare(password, user.password)
    if (!valid) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' })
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
    res.status(500).json({ success: false, error: err.message })
  }
})

// ── Generate API Key ──────────────────────────────────
router.post('/apikeys', verifyJWT, async (req, res) => {
  try {
    const { name } = req.body
    const userId = req.user.id

    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (user.status !== 'ACTIVE') {
      return res.status(403).json({ 
        success: false, 
        error: 'Account must be approved before generating API keys' 
      })
    }

    // Check max 5 keys
    const keyCount = await prisma.apiKey.count({ 
      where: { userId, status: 'Active' } 
    })
    if (keyCount >= 5) {
      return res.status(400).json({ 
        success: false, 
        error: 'Maximum 5 active API keys allowed' 
      })
    }

    // Generate key and secret
    const key = 'ak_' + crypto.randomBytes(16).toString('hex')
    const secret = 'as_' + crypto.randomBytes(16).toString('hex')
    const secretHash = await bcrypt.hash(secret, 10)

    const apiKey = await prisma.apiKey.create({
      data: { key, secretHash, name: name || 'My API Key', userId, status: 'Active' }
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
    res.status(500).json({ success: false, error: err.message })
  }
})

// ── Get My API Keys ───────────────────────────────────
router.get('/apikeys', verifyJWT, async (req, res) => {
  try {
    const keys = await prisma.apiKey.findMany({
      where: { userId: req.user.id },
      select: {
        id: true,
        name: true,
        key: true,
        status: true,
        createdAt: true
      }
    })
    res.json({ success: true, data: keys })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// ── Revoke API Key ────────────────────────────────────
router.delete('/apikeys/:id', verifyJWT, async (req, res) => {
  try {
    await prisma.apiKey.update({
      where: { id: parseInt(req.params.id) },
      data: { status: 'Revoked' }
    })
    res.json({ success: true, message: 'API key revoked' })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

module.exports = router