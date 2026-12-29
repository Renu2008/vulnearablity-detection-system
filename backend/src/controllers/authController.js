import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { pool } from '../config/database.js'
import { HttpError } from '../middleware/httpError.js'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateCredentials({ full_name: fullName, email, password }, includeName = false) {
  if (includeName && (typeof fullName !== 'string' || fullName.trim().length < 2 || fullName.trim().length > 120)) {
    throw new HttpError(400, 'Full name must be between 2 and 120 characters.')
  }
  if (typeof email !== 'string' || email.length > 254 || !emailPattern.test(email.trim())) {
    throw new HttpError(400, 'Enter a valid email address.')
  }
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new HttpError(400, 'Password must be between 8 and 72 characters.')
  }
}

function issueToken(user) {
  return jwt.sign(
    { email: user.email },
    process.env.JWT_SECRET,
    { subject: String(user.id), expiresIn: process.env.JWT_EXPIRES_IN || '8h' },
  )
}

function publicUser(user) {
  return { id: user.id, fullName: user.full_name, email: user.email }
}

export async function register(request, response) {
  const { full_name: fullName, email, password } = request.body || {}
  if (typeof password !== 'string' || !password) {
    throw new HttpError(400, 'Password is required.')
  }
  validateCredentials({ full_name: fullName, email, password }, true)

  const passwordHash = await bcrypt.hash(password, 12)
  const [result] = await pool.execute(
    'INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)',
    [fullName.trim(), email.trim().toLowerCase(), passwordHash],
  )
  const user = { id: result.insertId, full_name: fullName.trim(), email: email.trim().toLowerCase() }
  return response.status(201).json({ token: issueToken(user), user: publicUser(user) })
}

export async function login(request, response) {
  const { email, password } = request.body || {}
  if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
    throw new HttpError(400, 'Email and password are required.')
  }
  validateCredentials({ email, password })
  const [users] = await pool.execute(
    'SELECT id, full_name, email, password_hash FROM users WHERE email = ? LIMIT 1',
    [email.trim().toLowerCase()],
  )
  const user = users[0]
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new HttpError(401, 'Email or password is incorrect.')
  }
  return response.json({ token: issueToken(user), user: publicUser(user) })
}

export async function profile(request, response) {
  const [users] = await pool.execute(
    'SELECT id, full_name, email, created_at FROM users WHERE id = ? LIMIT 1',
    [request.user.id],
  )
  if (!users[0]) throw new HttpError(404, 'User account was not found.')
  return response.json({ user: { ...publicUser(users[0]), createdAt: users[0].created_at } })
}

export async function updateProfile(request, response) {
  const { full_name: fullName, email } = request.body || {}
  if (typeof fullName !== 'string' || fullName.trim().length < 2 || fullName.trim().length > 120) {
    throw new HttpError(400, 'Full name must be between 2 and 120 characters.')
  }
  if (typeof email !== 'string' || email.length > 254 || !emailPattern.test(email.trim())) {
    throw new HttpError(400, 'Enter a valid email address.')
  }

  await pool.execute(
    'UPDATE users SET full_name = ?, email = ? WHERE id = ?',
    [fullName.trim(), email.trim().toLowerCase(), request.user.id],
  )
  return response.json({
    user: { id: request.user.id, fullName: fullName.trim(), email: email.trim().toLowerCase() },
  })
}
