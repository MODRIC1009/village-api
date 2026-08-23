const { Redis } = require('@upstash/redis')

const PLAN_LIMITS = {
  Free: { daily: 5000, burst: 100 },
  Premium: { daily: 50000, burst: 500 },
  Pro: { daily: 300000, burst: 2000 },
  Unlimited: { daily: 1000000, burst: 5000 }
}

const redis = process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
  ? new Redis({ url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN })
  : null
const memory = new Map()

async function increment(key, windowSeconds) {
  if (redis) {
    const count = await redis.incr(key)
    if (count === 1) await redis.expire(key, windowSeconds)
    return count
  }
  const now = Date.now()
  const item = memory.get(key)
  if (!item || item.expiresAt <= now) {
    memory.set(key, { count: 1, expiresAt: now + windowSeconds * 1000 })
    return 1
  }
  item.count += 1
  return item.count
}

function createRateLimiter() {
  return async (req, res, next) => {
    const limits = PLAN_LIMITS[req.user?.planType] || PLAN_LIMITS.Free
    const keyId = req.apiKey.id
    const day = new Date().toISOString().slice(0, 10)
    const minute = Math.floor(Date.now() / 60000)
    try {
      const [dailyCount, burstCount] = await Promise.all([
        increment(`village-api:daily:${keyId}:${day}`, 86400),
        increment(`village-api:burst:${keyId}:${minute}`, 60)
      ])
      res.setHeader('X-RateLimit-Limit', limits.daily)
      res.setHeader('X-RateLimit-Remaining', Math.max(0, limits.daily - dailyCount))
      if (dailyCount > limits.daily || burstCount > limits.burst) {
        res.setHeader('Retry-After', burstCount > limits.burst ? '60' : '86400')
        return res.status(429).json({ success: false, error: { code: 'RATE_LIMITED', message: burstCount > limits.burst ? 'Per-minute rate limit exceeded' : 'Daily rate limit exceeded' }, requestId: req.requestId })
      }
      next()
    } catch (error) {
      console.error(JSON.stringify({ level: 'error', requestId: req.requestId, message: 'Rate-limit storage unavailable' }))
      next()
    }
  }
}

module.exports = { createRateLimiter, PLAN_LIMITS }
