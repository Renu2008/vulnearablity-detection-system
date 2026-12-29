import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { errorHandler } from './middleware/httpError.js'
import authRoutes from './routes/authRoutes.js'
import scanRoutes from './routes/scanRoutes.js'
import recommendationRoutes from './routes/recommendationRoutes.js'
import reportRoutes from './routes/reportRoutes.js'
import dashboardRoutes from './routes/dashboardRoutes.js'

const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

export const app = express()

app.disable('x-powered-by')
app.use(helmet())
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true)
    return callback(new Error('This browser origin is not allowed by the API.'))
  },
}))
app.use(express.json({ limit: '32kb' }))
app.get('/api/health', (request, response) => response.json({ status: 'ok' }))
app.use('/api/auth', authRoutes)
app.use('/api/scans', scanRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/recommendations', recommendationRoutes)
app.use('/api/scans', reportRoutes)
app.use((request, response) => response.status(404).json({ error: 'API route not found.' }))
app.use(errorHandler)
