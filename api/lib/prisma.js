const { PrismaClient } = require('@prisma/client')

// Reuse one client per serverless worker. Creating clients in every route module
// can exhaust the database connection pool under load.
const prisma = global.__villageApiPrisma || new PrismaClient()

if (process.env.NODE_ENV !== 'production') {
  global.__villageApiPrisma = prisma
}

module.exports = prisma
