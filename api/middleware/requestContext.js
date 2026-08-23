const crypto = require('crypto')

function requestContext(req, res, next) {
  const requestId = req.headers['x-request-id'] || crypto.randomUUID()
  req.requestId = String(requestId).slice(0, 100)
  res.setHeader('X-Request-Id', req.requestId)
  next()
}

function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  next()
}

function notFound(req, res) {
  res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Endpoint not found' }, requestId: req.requestId })
}

function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  console.error(JSON.stringify({ level: 'error', requestId: req.requestId, message: err.message, path: req.path }))
  res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' }, requestId: req.requestId })
}

module.exports = { requestContext, securityHeaders, notFound, errorHandler }
