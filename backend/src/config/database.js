
import mysql from 'mysql2/promise'

const missingDatabaseValues = ['DB_HOST', 'DB_USER', 'DB_NAME']
  .filter((name) => !process.env[name])

if (missingDatabaseValues.length) {
  console.warn(
    `Using local development defaults for: ${missingDatabaseValues.join(', ')}. Configure these in the project .env before deployment.`
  )
}

const host = process.env.DB_HOST || '127.0.0.1'
const isLocalDatabase = ['localhost', '127.0.0.1', '::1'].includes(host.toLowerCase())
const sslEnabled = process.env.DB_SSL === 'true'

if (!isLocalDatabase && !sslEnabled) {
  throw new Error('DB_SSL=true is required when connecting to a remote MySQL server.')
}

export const pool = mysql.createPool({
  host,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'securescan_app',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'securescan_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  decimalNumbers: true,
  ssl: sslEnabled ? { rejectUnauthorized: true } : undefined,
  allowPublicKeyRetrieval: isLocalDatabase || sslEnabled,
})

const requiredColumns = {
  users: ['id', 'full_name', 'email', 'password_hash', 'created_at'],
  scans: [
    'id', 'user_id', 'target_url', 'scan_type', 'scan_mode', 'authorization_confirmed',
    'scan_status', 'total_vulnerabilities', 'critical_count', 'high_count',
    'medium_count', 'low_count', 'informational_count', 'security_score',
    'started_at', 'completed_at',
  ],
  vulnerabilities: [
    'id', 'scan_id', 'vulnerability_name', 'severity', 'affected_url',
    'description', 'potential_impact', 'recommended_fix', 'detection_status', 'created_at',
  ],
}

export async function verifyDatabaseConnection() {
  const connection = await pool.getConnection()

  try {
    await connection.ping()
  } finally {
    connection.release()
  }

}

export async function verifyDatabaseSchema() {
  const [rows] = await pool.execute(
    `SELECT TABLE_NAME, COLUMN_NAME
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME IN ('users', 'scans', 'vulnerabilities')`,
  )
  const available = new Map()
  for (const row of rows) {
    if (!available.has(row.TABLE_NAME)) available.set(row.TABLE_NAME, new Set())
    available.get(row.TABLE_NAME).add(row.COLUMN_NAME)
  }

  const missing = Object.entries(requiredColumns).flatMap(([table, columns]) =>
    columns.filter((column) => !available.get(table)?.has(column)).map((column) => `${table}.${column}`),
  )
  if (missing.length) {
    throw new Error(
      `Database schema is missing required tables or columns: ${missing.join(', ')}. Run the root database.sql in MySQL Workbench, then restart the API.`,
    )
  }
}
