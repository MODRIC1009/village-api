const express = require('express')
const { PrismaClient } = require('@prisma/client')
const { verifyJWT, verifyAdmin } = require('../middleware/auth')

const router = express.Router()
const prisma = new PrismaClient()

// All admin routes require JWT + admin role
router.use(verifyJWT, verifyAdmin)

// ── Dashboard Stats ───────────────────────────────────
router.get('/stats', async (req, res) => {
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
    res.status(500).json({ success: false, error: err.message })
  }
})

// ── Get All Users ─────────────────────────────────────
router.get('/users', async (req, res) => {
  try {
    const { status, plan, page = 1, limit = 20 } = req.query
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
      skip: (parseInt(page) - 1) * parseInt(limit),
      take: parseInt(limit),
      orderBy: { createdAt: 'desc' }
    })

    const total = await prisma.user.count({ where })

    res.json({ 
      success: true, 
      count: total,
      page: parseInt(page),
      data: users 
    })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// ── Approve User ──────────────────────────────────────
router.patch('/users/:id/approve', async (req, res) => {
  try {
    const user = await prisma.user.update({
      where: { id: parseInt(req.params.id) },
      data: { status: 'ACTIVE' }
    })
    res.json({ success: true, message: `${user.businessName} approved!`, data: user })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// ── Suspend User ──────────────────────────────────────
router.patch('/users/:id/suspend', async (req, res) => {
  try {
    const user = await prisma.user.update({
      where: { id: parseInt(req.params.id) },
      data: { status: 'SUSPENDED' }
    })
    res.json({ success: true, message: `${user.businessName} suspended`, data: user })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// ── Update User Plan ──────────────────────────────────
router.patch('/users/:id/plan', async (req, res) => {
  try {
    const { planType } = req.body
    const validPlans = ['Free', 'Premium', 'Pro', 'Unlimited']
    if (!validPlans.includes(planType)) {
      return res.status(400).json({ success: false, error: 'Invalid plan type' })
    }
    const user = await prisma.user.update({
      where: { id: parseInt(req.params.id) },
      data: { planType }
    })
    res.json({ success: true, message: `Plan updated to ${planType}`, data: user })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// ── Village Browser ───────────────────────────────────
router.get('/villages', async (req, res) => {
  try {
    const { stateId, districtId, q, page = 1, limit = 100 } = req.query
    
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
        where.subDistrict.districtId = parseInt(districtId)
      } else if (stateId) {
        where.subDistrict.district.stateId = parseInt(stateId)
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
        skip: (parseInt(page) - 1) * parseInt(limit),
        take: parseInt(limit),
        orderBy: { name: 'asc' }
      }),
      prisma.village.count({ where })
    ])

    res.json({ 
      success: true, 
      count: total, 
      page: parseInt(page),
      data: villages 
    })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// ── States list for admin ─────────────────────────────
router.get('/states', async (req, res) => {
  try {
    const states = await prisma.state.findMany({
      include: { _count: { select: { districts: true } } },
      orderBy: { name: 'asc' }
    })
    res.json({ success: true, data: states })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

module.exports = router

// Get districts by state for admin
router.get('/states/:id/districts', async (req, res) => {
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