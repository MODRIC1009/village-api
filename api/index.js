const express = require('express')
const cors = require('cors')
const { PrismaClient } = require('@prisma/client')
const { verifyApiKey } = require('./middleware/auth')
const { createRateLimiter } = require('./middleware/rateLimit')
const authRoutes = require('./routes/auth')
const adminRoutes = require('./routes/admin')

const app = express()
const prisma = new PrismaClient()
const rateLimiter = createRateLimiter()

app.use(cors())
app.use(express.json())

// ── Health Check ──────────────────────────────────────
app.get('/', (req, res) => {
  res.json({ 
    message: 'Village API is running!',
    version: 'v1',
    status: 'ok',
    timestamp: new Date().toISOString()
  })
})

// ── Auth Routes (no API key needed) ──────────────────
app.use('/api/auth', authRoutes)

// ── Admin Routes (JWT protected) ──────────────────────
app.use('/api/admin', adminRoutes)

// ── Public API Routes (API key required) ─────────────
app.use('/v1', verifyApiKey, rateLimiter)

// Get all states
app.get('/v1/states', async (req, res) => {
  try {
    const states = await prisma.state.findMany({ orderBy: { name: 'asc' } })
    res.json({ success: true, count: states.length, data: states })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// Get districts by state
app.get('/v1/states/:id/districts', async (req, res) => {
  try {
    const districts = await prisma.district.findMany({
      where: { stateId: parseInt(req.params.id) },
      orderBy: { name: 'asc' }
    })
    res.json({ success: true, count: districts.length, data: districts })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// Get subdistricts by district
app.get('/v1/districts/:id/subdistricts', async (req, res) => {
  try {
    const subdistricts = await prisma.subDistrict.findMany({
      where: { districtId: parseInt(req.params.id) },
      orderBy: { name: 'asc' }
    })
    res.json({ success: true, count: subdistricts.length, data: subdistricts })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// Get villages by subdistrict
app.get('/v1/subdistricts/:id/villages', async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query
    const villages = await prisma.village.findMany({
      where: { subDistrictId: parseInt(req.params.id) },
      orderBy: { name: 'asc' },
      skip: (parseInt(page) - 1) * parseInt(limit),
      take: parseInt(limit)
    })
    res.json({ success: true, count: villages.length, data: villages })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// Search villages
app.get('/v1/search', async (req, res) => {
  try {
    const { q, state, limit = 20 } = req.query
    if (!q || q.length < 2) {
      return res.status(400).json({ 
        success: false, 
        error: 'Search query must be at least 2 characters',
        code: 'INVALID_QUERY'
      })
    }

    const where = { name: { contains: q, mode: 'insensitive' } }

    const villages = await prisma.village.findMany({
      where,
      include: {
        subDistrict: {
          include: {
            district: {
              include: { state: true }
            }
          }
        }
      },
      take: parseInt(limit)
    })

    const formatted = villages.map(v => ({
      value: v.id,
      label: v.name,
      fullAddress: `${v.name}, ${v.subDistrict.name}, ${v.subDistrict.district.name}, ${v.subDistrict.district.state.name}, India`,
      hierarchy: {
        village: v.name,
        subDistrict: v.subDistrict.name,
        district: v.subDistrict.district.name,
        state: v.subDistrict.district.state.name,
        country: 'India'
      }
    }))

    res.json({ 
      success: true, 
      count: formatted.length, 
      data: formatted,
      meta: { query: q, limit: parseInt(limit) }
    })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// Autocomplete
app.get('/v1/autocomplete', async (req, res) => {
  try {
    const { q, limit = 10 } = req.query
    if (!q || q.length < 2) {
      return res.status(400).json({ 
        success: false, 
        error: 'Query must be at least 2 characters',
        code: 'INVALID_QUERY'
      })
    }

    const villages = await prisma.village.findMany({
      where: { name: { startsWith: q, mode: 'insensitive' } },
      include: {
        subDistrict: {
          include: {
            district: {
              include: { state: true }
            }
          }
        }
      },
      take: parseInt(limit)
    })

    const formatted = villages.map(v => ({
      value: v.id,
      label: v.name,
      fullAddress: `${v.name}, ${v.subDistrict.name}, ${v.subDistrict.district.name}, ${v.subDistrict.district.state.name}, India`
    }))

    res.json({ success: true, count: formatted.length, data: formatted })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// ── 404 Handler ───────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ 
    success: false, 
    error: 'Endpoint not found',
    code: 'NOT_FOUND'
  })
})

const PORT = process.env.PORT || 3000
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`))

module.exports = app