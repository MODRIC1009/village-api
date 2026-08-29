const rateLimit = require('express-rate-limit')

// Plan limits
const PLAN_LIMITS = {
  Free: 5000,
  Premium: 50000,
  Pro: 300000,
  Unlimited: 1000000
}

// Basic rate limiter per API key
const createRateLimiter = () => {
  return rateLimit({
    windowMs: 24 * 60 * 60 * 1000, // 24 hours
    max: (req) => {
      const plan = req.user?.planType || 'Free'
      return PLAN_LIMITS[plan] || 5000
    },
    keyGenerator: (req) => {
      return req.headers['x-api-key'] || req.ip
    },
    handler: (req, res) => {
      res.status(429).json({
        success: false,
        error: 'Daily rate limit exceeded',
        code: 'RATE_LIMITED',
        meta: {
          limit: PLAN_LIMITS[req.user?.planType || 'Free'],
          reset: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
        }
      })
    },
    skip: (req) => {
      // Skip rate limiting for admin routes
      return req.path.startsWith('/api/admin')
    }
  })
}

module.exports = { createRateLimiter, PLAN_LIMITS }