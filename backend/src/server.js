
import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

// Get current directory
const currentDirectory = dirname(fileURLToPath(import.meta.url))

// Load .env from backend folder
dotenv.config({
  path: resolve(currentDirectory, '../.env'),
})

// Validate JWT_SECRET
if (
  !process.env.JWT_SECRET
  || process.env.JWT_SECRET.length < 32
  || /replace|change.?me|placeholder|example/i.test(process.env.JWT_SECRET)
) {
  throw new Error(
    'JWT_SECRET must be set to a random value of at least 32 characters.'
  )
}

// Validate NODE_ENV
if (!['development', 'test', 'production'].includes(process.env.NODE_ENV)) {
  throw new Error(
    'NODE_ENV must be development, test, or production.'
  )
}

// Validate SCAN_MODE
if (
  process.env.SCAN_MODE
  && !['demo', 'zap-passive'].includes(process.env.SCAN_MODE)
) {
  throw new Error(
    'SCAN_MODE must be either demo or zap-passive.'
  )
}

// Validate database configuration
for (const name of ['DB_HOST', 'DB_USER', 'DB_NAME']) {
  if (!process.env[name]) {
    throw new Error(
      `${name} must be set in the backend .env file.`
    )
  }
}

if (
  !process.env.DB_PASSWORD
  || /replace|change.?me|placeholder/i.test(process.env.DB_PASSWORD)
) {
  throw new Error(
    'Set DB_PASSWORD to the password for your MySQL application user.'
  )
}

// Import application and database
const { app } = await import('./app.js')

const {
  pool,
  verifyDatabaseConnection,
  verifyDatabaseSchema,
} = await import('./config/database.js')

// Validate port
const port = Number(process.env.PORT || 5000)

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error(
    'PORT must be a valid TCP port from 1 to 65535.'
  )
}

// Start server
try {
  console.log('Checking MySQL connection...')

  await verifyDatabaseConnection()

  console.log('MySQL connection successful.')

  console.log('Checking database schema...')

  await verifyDatabaseSchema()

  console.log('Database schema verified.')

  await pool.execute(
    `UPDATE scans
     SET scan_status = 'failed',
         completed_at = CURRENT_TIMESTAMP
     WHERE scan_status IN ('queued', 'scanning')`
  )

  const server = app.listen(port, () => {
    console.log(
      `SecureScan API listening on http://localhost:${port}`
    )
  })

  // Graceful shutdown
  async function shutdown() {
    console.log('Shutting down server...')

    server.close(async () => {
      await pool.end()
      process.exit(0)
    })
  }

  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)

} catch (error) {
  console.error(
    'SecureScan API initialization failed:',
    error.message
  )

  await pool.end()

  process.exitCode = 1
}
