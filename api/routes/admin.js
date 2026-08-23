const express = require('express')
const { verifyJWT, verifyAdmin } = require('../middleware/auth')
const prisma = require('../lib/prisma')
const { pageParameters, positiveInteger, requiredString } = require('../lib/validation')

const router = express.Router()
// All admin routes require JWT + admin role
router.use(verifyJWT, verifyAdmin)

// ── Dashboard Stats ───────────────────────────────────
router.get('/stats', async (req, res, next) => {
  try {
    const [villages, states, districts, subdistricts, users, apiKeys] = 
      await Promise.all([
        prisma.village.count(),
        prisma.state.count(),
        prisma.district.count(),
        prisma.subDistrict.count(),
        prisma.user.count(),
        prisma.apiKey.count({ where: { status: 'Active' } })
      ])

    const usersByPlan = await prisma.user.groupBy({
      by: ['planType'],
      _count: { planType: true }
    })

    const usersByStatus = await prisma.user.groupBy({
      by: ['status'],
      _count: { status: true }
    })

    res.json({
      success: true,
      data: {
        villages,
        states,
        districts,
        subdistricts,
        users,
        activeApiKeys: apiKeys,
        usersByPlan,
        usersByStatus
      }
    })
  } catch (err) {
    next(err)
  }
})

// ── Get All Users ─────────────────────────────────────
router.get('/users', async (req, res, next) => {
  try {
    const { status, plan } = req.query
    const pagination = pageParameters(req.query)
    if (!pagination) return res.status(400).json({ success: false, error: { code: 'INVALID_PAGINATION', message: 'Use positive page and limit values; maximum limit is 100' }, requestId: req.requestId })
    const { page, limit } = pagination
    const where = {}
    if (status) where.status = status
    if (plan) where.planType = plan

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        businessName: true,
        planType: true,
        status: true,
        createdAt: true,
        _count: { select: { apiKeys: true } }
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' }
    })

    const total = await prisma.user.count({ where })

    res.json({ 
      success: true, 
      count: total,
      page,
      data: users 
    })
  } catch (err) {
    next(err)
  }
})

// ── Approve User ──────────────────────────────────────
router.patch('/users/:id/approve', async (req, res, next) => {
  try {
    const id = positiveInteger(req.params.id, null)
    if (!id) return res.status(400).json({ success: false, error: { code: 'INVALID_INPUT', message: 'Invalid user id' }, requestId: req.requestId })
    const user = await prisma.user.update({
      where: { id }, data: { status: 'ACTIVE' }, select: { id: true, email: true, businessName: true, status: true }
    })
    res.json({ success: true, message: `${user.businessName} approved!`, data: user })
  } catch (err) {
    next(err)
  }
})

// ── Suspend User ──────────────────────────────────────
router.patch('/users/:id/suspend', async (req, res, next) => {
  try {
    const id = positiveInteger(req.params.id, null)
    if (!id) return res.status(400).json({ success: false, error: { code: 'INVALID_INPUT', message: 'Invalid user id' }, requestId: req.requestId })
    const user = await prisma.user.update({
      where: { id }, data: { status: 'SUSPENDED' }, select: { id: true, email: true, businessName: true, status: true }
    })
    res.json({ success: true, message: `${user.businessName} suspended`, data: user })
  } catch (err) {
    next(err)
  }
})

// ── Update User Plan ──────────────────────────────────
router.patch('/users/:id/plan', async (req, res, next) => {
  try {
    const { planType } = req.body
    const id = positiveInteger(req.params.id, null)
    if (!id) return res.status(400).json({ success: false, error: { code: 'INVALID_INPUT', message: 'Invalid user id' }, requestId: req.requestId })
    const validPlans = ['Free', 'Premium', 'Pro', 'Unlimited']
    if (!validPlans.includes(planType)) {
      return res.status(400).json({ success: false, error: { code: 'INVALID_INPUT', message: 'Invalid plan type' }, requestId: req.requestId })
    }
    const user = await prisma.user.update({
      where: { id }, data: { planType }, select: { id: true, email: true, businessName: true, planType: true, status: true }
    })
    res.json({ success: true, message: `Plan updated to ${planType}`, data: user })
  } catch (err) {
    next(err)
  }
})

// ── Village Browser ───────────────────────────────────
router.get('/villages', async (req, res, next) => {
  try {
    const { stateId, districtId } = req.query
    const q = req.query.q ? requiredString(req.query.q, { min: 1, max: 100 }) : null
    const pagination = pageParameters(req.query, { defaultLimit: 100 })
    if (!pagination || (req.query.q && !q)) return res.status(400).json({ success: false, error: { code: 'INVALID_INPUT', message: 'Invalid search or pagination parameters' }, requestId: req.requestId })
    const { page, limit } = pagination
    
    const where = {}

    // Filter by village name (partial match)
    if (q) {
      where.name = { contains: q, mode: 'insensitive' }
    }

    // Filter by state — go through subDistrict → district → state
    if (stateId || districtId) {
      where.subDistrict = {
        district: {}
      }
      if (districtId) {
        const id = positiveInteger(districtId, null)
        if (!id) return res.status(400).json({ success: false, error: { code: 'INVALID_INPUT', message: 'Invalid district id' }, requestId: req.requestId })
        where.subDistrict.districtId = id
      } else if (stateId) {
        const id = positiveInteger(stateId, null)
        if (!id) return res.status(400).json({ success: false, error: { code: 'INVALID_INPUT', message: 'Invalid state id' }, requestId: req.requestId })
        where.subDistrict.district.stateId = id
      }
    }

    const [villages, total] = await Promise.all([
      prisma.village.findMany({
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
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { name: 'asc' }
      }),
      prisma.village.count({ where })
    ])

    res.json({ 
      success: true, 
      count: total, 
      page,
      data: villages 
    })
  } catch (err) {
    next(err)
  }
})

// ── States list for admin ─────────────────────────────
router.get('/states', async (req, res, next) => {
  try {
    const states = await prisma.state.findMany({
      include: { _count: { select: { districts: true } } },
      orderBy: { name: 'asc' }
    })
    res.json({ success: true, data: states })
  } catch (err) {
    next(err)
  }
})

module.exports = router

// Get districts by state for admin
router.get('/states/:id/districts', async (req, res, next) => {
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
