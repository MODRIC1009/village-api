const express = require('express')
const cors = require('cors')
const { verifyApiKey } = require('./middleware/auth')
const { createRateLimiter } = require('./middleware/rateLimit')
const { requestContext, securityHeaders, notFound, errorHandler } = require('./middleware/requestContext')
const { apiUsage } = require('./middleware/apiUsage')
const prisma = require('./lib/prisma')
const { pageParameters, positiveInteger, requiredString } = require('./lib/validation')
const authRoutes = require('./routes/auth')
const adminRoutes = require('./routes/admin')

const app = express()
const rateLimiter = createRateLimiter()

const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173').split(',').map(origin => origin.trim()).filter(Boolean)
app.set('trust proxy', 1)
app.use(requestContext)
app.use(securityHeaders)
app.use(cors({ origin(origin, callback) { return !origin || allowedOrigins.includes(origin) ? callback(null, true) : callback(new Error('Origin not allowed')) }, methods: ['GET', 'POST', 'PATCH', 'DELETE'], allowedHeaders: ['Authorization', 'Content-Type', 'X-API-Key', 'X-API-Secret', 'X-Request-Id'], maxAge: 86400 }))
app.use(express.json({ limit: '100kb' }))

// ── Health Check ──────────────────────────────────────
app.get('/', (req, res) => {
  res.json({ 
    message: 'Village API is running!',
    version: 'v1',
    status: 'ok',
    timestamp: new Date().toISOString(),
    requestId: req.requestId
  })
})

// ── Auth Routes (no API key needed) ──────────────────
app.use('/api/auth', authRoutes)

// ── Admin Routes (JWT protected) ──────────────────────
app.use('/api/admin', adminRoutes)

// ── Public API Routes (API key required) ─────────────
app.use('/v1', verifyApiKey, rateLimiter, apiUsage)

// Get all states
app.get('/v1/states', async (req, res, next) => {
  try {
    const states = await prisma.state.findMany({ orderBy: { name: 'asc' } })
    res.json({ success: true, count: states.length, data: states })
  } catch (err) {
    next(err)
  }
})

// Get districts by state
app.get('/v1/states/:id/districts', async (req, res, next) => {
  try {
    const stateId = positiveInteger(req.params.id, null)
    if (!stateId) return res.status(400).json({ success: false, error: { code: 'INVALID_INPUT', message: 'Invalid state id' }, requestId: req.requestId })
    const districts = await prisma.district.findMany({
      where: { stateId },
      orderBy: { name: 'asc' }
    })
    res.json({ success: true, count: districts.length, data: districts })
  } catch (err) {
    next(err)
  }
})

// Get subdistricts by district
app.get('/v1/districts/:id/subdistricts', async (req, res, next) => {
  try {
    const districtId = positiveInteger(req.params.id, null)
    if (!districtId) return res.status(400).json({ success: false, error: { code: 'INVALID_INPUT', message: 'Invalid district id' }, requestId: req.requestId })
    const subdistricts = await prisma.subDistrict.findMany({
      where: { districtId },
      orderBy: { name: 'asc' }
    })
    res.json({ success: true, count: subdistricts.length, data: subdistricts })
  } catch (err) {
    next(err)
  }
})

// Get villages by subdistrict
app.get('/v1/subdistricts/:id/villages', async (req, res, next) => {
  try {
    const subDistrictId = positiveInteger(req.params.id, null)
    const pagination = pageParameters(req.query, { defaultLimit: 50 })
    if (!subDistrictId || !pagination) return res.status(400).json({ success: false, error: { code: 'INVALID_PAGINATION', message: 'Use positive page and limit values; maximum limit is 100' }, requestId: req.requestId })
    const { page, limit } = pagination
    const villages = await prisma.village.findMany({
      where: { subDistrictId },
      orderBy: { name: 'asc' },
      skip: (page - 1) * limit,
      take: limit
    })
    res.json({ success: true, count: villages.length, data: villages })
  } catch (err) {
    next(err)
  }
})

// Search villages
app.get('/v1/search', async (req, res, next) => {
  try {
    const q = requiredString(req.query.q, { min: 2, max: 100 })
    const limit = positiveInteger(req.query.limit, 20, 100)
    if (!q || !limit) {
      return res.status(400).json({ 
        success: false, 
        error: { code: 'INVALID_QUERY', message: 'Search query must be 2–100 characters and limit must be 1–100' },
        requestId: req.requestId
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
      take: limit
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
      meta: { query: q, limit }
    })
  } catch (err) {
    next(err)
  }
})

// Autocomplete
app.get('/v1/autocomplete', async (req, res, next) => {
  try {
    const q = requiredString(req.query.q, { min: 2, max: 100 })
    const limit = positiveInteger(req.query.limit, 10, 50)
    if (!q || !limit) {
      return res.status(400).json({ 
        success: false, 
        error: { code: 'INVALID_QUERY', message: 'Query must be 2–100 characters and limit must be 1–50' },
        requestId: req.requestId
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
      take: limit
    })

    const formatted = villages.map(v => ({
      value: v.id,
      label: v.name,
      fullAddress: `${v.name}, ${v.subDistrict.name}, ${v.subDistrict.district.name}, ${v.subDistrict.district.state.name}, India`
    }))

    res.json({ success: true, count: formatted.length, data: formatted })
  } catch (err) {
    next(err)
  }
})

// ── 404 Handler ───────────────────────────────────────
app.use(notFound)
app.use(errorHandler)

const PORT = process.env.PORT || 3000
if (require.main === module) {
  app.listen(PORT, () => console.log(`Village API listening on port ${PORT}`))
}

module.exports = app
