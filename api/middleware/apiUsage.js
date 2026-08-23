const prisma = require('../lib/prisma')

function apiUsage(req, res, next) {
  const startedAt = Date.now()
  res.on('finish', () => {
    if (!req.apiKey || res.statusCode >= 500) return
    prisma.apiLog.create({
      data: {
        endpoint: req.baseUrl + req.path,
        responseTime: Date.now() - startedAt,
        statusCode: res.statusCode,
        userId: req.user.id,
        apiKeyId: req.apiKey.id
      }
    }).catch(() => {})
  })
  next()
}

module.exports = { apiUsage }
