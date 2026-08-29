function fail(res, status, code, message) {
  return res.status(status).json({
    success: false,
    error: { code, message },
    requestId: res.req?.requestId
  })
}

module.exports = { fail }
