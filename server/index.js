import 'dotenv/config'
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import mysql from 'mysql2/promise'

const isMainModule = process.argv[1]
  && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
const requiredEnvironment = ['DB_HOST', 'DB_USER', 'DB_NAME', 'ADMIN_LOGIN_ID']
const missingEnvironment = requiredEnvironment.filter((key) => !process.env[key]?.trim())

if (missingEnvironment.length) {
  console.error(`Missing required environment variables: ${missingEnvironment.join(', ')}`)
  if (isMainModule) process.exit(1)
  throw new Error(`Missing required environment variables: ${missingEnvironment.join(', ')}`)
}

const databaseName = process.env.DB_NAME.trim()
const adminLoginId = process.env.ADMIN_LOGIN_ID.trim().toLowerCase()
const isLoopbackDatabase = ['127.0.0.1', 'localhost', '::1'].includes(process.env.DB_HOST.toLowerCase())

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD || '',
  database: databaseName,
  allowPublicKeyRetrieval: isLoopbackDatabase && process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true',
  waitForConnections: true,
  connectionLimit: 5,
})

const readExistingAppData = async () => {
  const [residentRows] = await pool.query(
    `SELECT r.name, r.flat, r.monthly_due, r.paid_this_month, m.last_paid, m.flat AS maintenance_flat
     FROM residents r
     LEFT JOIN maintenance m ON m.name = r.name
     ORDER BY r.name`,
  )
  const [maintenanceRows] = await pool.query(
    `SELECT id, name, flat, monthly_due, paid_this_month, last_paid
     FROM maintenance
     ORDER BY id`,
  )
  const sourceResidents = residentRows.length ? residentRows : maintenanceRows
  const residents = sourceResidents.map((resident, index) => {
    const paidDate = resident.last_paid
    const lastPaid = paidDate instanceof Date
      ? paidDate.toISOString().slice(0, 10)
      : String(paidDate || '—').slice(0, 10)
    return {
      id: index + 1,
      name: resident.name,
      unit: String(resident.flat ?? resident.maintenance_flat ?? ''),
      phone: '',
      due: Number(resident.monthly_due) || 0,
      paid: Number(resident.paid_this_month) || 0,
      lastPaid,
    }
  })

  const [receiptRows] = await pool.query(
    `SELECT receipt_number, name, flat_number, particulars, mode, amount
     FROM receipt_book
     ORDER BY receipt_number`,
  )
  const transactions = receiptRows.map((receipt) => {
    const receiptNo = String(receipt.receipt_number)
    const payerName = receipt.name || ''
    const flatNo = String(receipt.flat_number ?? '')
    const amount = Number(receipt.amount) || 0
    const category = receipt.particulars || 'Maintenance'
    return {
      id: Number(receipt.receipt_number),
      date: '',
      type: 'Income',
      category,
      party: `${payerName} · ${flatNo}`,
      payerName,
      flatNo,
      amount,
      mode: receipt.mode || '',
      receiptNo,
      chargeLines: [{ name: category, amount }],
      remark: '',
    }
  })

  const residentProfiles = Object.fromEntries(
    residents.map((resident) => [resident.id, {
      email: '',
      coOwner: '',
      shareCertificate: '',
      shareNumbers: '',
      occupation: 'Self occupied',
      tenant: null,
    }]),
  )

  return { residents, transactions, residentProfiles, maintenanceLedger: {}, letterhead: {} }
}

const toDatabaseDate = (value) => {
  if (!value || value === '—') return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10)
}

const saveAppData = async (data) => {
  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()
    await connection.execute(
      `INSERT INTO society_app_state (id, payload)
       VALUES (1, ?)
       ON DUPLICATE KEY UPDATE payload = VALUES(payload)`,
      [JSON.stringify(data)],
    )

    const [existingMaintenance] = await connection.query('SELECT id, name FROM maintenance')
    const maintenanceIdByName = new Map(existingMaintenance.map((row) => [row.name, Number(row.id)]))
    let nextMaintenanceId = existingMaintenance.reduce((maxId, row) => Math.max(maxId, Number(row.id)), 0) + 1

    for (const resident of data.residents) {
      if (!resident || typeof resident.name !== 'string' || !resident.name.trim()) {
        throw new Error('Every resident must have a name before saving.')
      }
      const due = Number(resident.due) || 0
      const paid = Number(resident.paid) || 0
      const unit = String(resident.unit || '')
      const numericFlat = /^\d+$/.test(unit) ? Number(unit) : null
      const status = paid >= due ? 'Paid' : paid > 0 ? 'Part paid' : 'Overdue'
      await connection.execute(
        `INSERT INTO residents (name, flat, monthly_due, paid_this_month, balance, \`STATUS\`)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE flat = VALUES(flat), monthly_due = VALUES(monthly_due),
           paid_this_month = VALUES(paid_this_month), balance = VALUES(balance), \`STATUS\` = VALUES(\`STATUS\`)`,
        [resident.name.trim(), numericFlat, due, paid, Math.max(due - paid, 0), status],
      )

      const maintenanceId = maintenanceIdByName.get(resident.name) || nextMaintenanceId++
      maintenanceIdByName.set(resident.name, maintenanceId)
      await connection.execute(
        `INSERT INTO maintenance (id, name, flat, monthly_due, paid_this_month, balance, status, last_paid)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), flat = VALUES(flat),
           monthly_due = VALUES(monthly_due), paid_this_month = VALUES(paid_this_month),
           balance = VALUES(balance), status = VALUES(status), last_paid = VALUES(last_paid)`,
        [maintenanceId, resident.name.trim(), unit, due, paid, Math.max(due - paid, 0), status, toDatabaseDate(resident.lastPaid)],
      )
    }

    for (const transaction of data.transactions) {
      if (transaction?.type !== 'Income' || !/^\d+$/.test(String(transaction.receiptNo || ''))) continue
      const payerName = transaction.payerName || String(transaction.party || '').split(' · ')[0]
      const flat = transaction.flatNo || String(transaction.party || '').split(' · ')[1] || ''
      const numericFlat = /^\d+$/.test(String(flat)) ? Number(flat) : null
      await connection.execute(
        `INSERT INTO receipt_book (receipt_number, name, flat_number, particulars, mode, amount)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), flat_number = VALUES(flat_number),
           particulars = VALUES(particulars), mode = VALUES(mode), amount = VALUES(amount)`,
        [Number(transaction.receiptNo), payerName, numericFlat, transaction.category || '', transaction.mode || '', Number(transaction.amount) || 0],
      )
    }

    await connection.commit()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

const app = express()
app.set('trust proxy', 1)
const host = process.env.API_HOST || '0.0.0.0'
const port = Number(process.env.PORT || process.env.API_PORT || 3001)
const sessionCookieName = 'society_session'
const sessionSecret = createHash('sha256')
  .update(process.env.SESSION_SECRET || adminLoginId)
  .digest()
const distDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '../dist')

app.use(express.json({ limit: '5mb' }))

const allowedOrigin = process.env.CORS_ALLOWED_ORIGIN?.trim()
app.use('/api', (request, response, next) => {
  if (!allowedOrigin) {
    next()
    return
  }

  response.setHeader('Access-Control-Allow-Origin', allowedOrigin)
  response.setHeader('Vary', 'Origin')
  response.setHeader('Access-Control-Allow-Credentials', 'true')
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  response.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,OPTIONS')
  if (request.method === 'OPTIONS') {
    response.sendStatus(204)
    return
  }
  if (request.headers.origin && request.headers.origin !== allowedOrigin) {
    response.status(403).json({ error: 'This origin is not allowed.' })
    return
  }
  next()
})

const getSessionToken = (request) => {
  const cookiePrefix = `${sessionCookieName}=`
  const cookie = (request.headers.cookie || '').split(';').map((part) => part.trim())
    .find((part) => part.startsWith(cookiePrefix))
  return cookie ? cookie.slice(cookiePrefix.length) : ''
}

const hasValidSession = (request) => {
  const token = getSessionToken(request)
  if (!token) return false

  const [payloadPart, signaturePart, ...extra] = token.split('.')
  if (!payloadPart || !signaturePart || extra.length) return false

  const expectedSignature = createHmac('sha256', sessionSecret).update(payloadPart).digest()
  let providedSignature
  try {
    providedSignature = Buffer.from(signaturePart, 'base64url')
  } catch {
    return false
  }
  if (providedSignature.length !== expectedSignature.length
    || !timingSafeEqual(providedSignature, expectedSignature)) return false

  try {
    const payload = JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf8'))
    return payload.loginId === adminLoginId
  } catch {
    return false
  }
}

const createSessionToken = () => {
  const payloadPart = Buffer.from(JSON.stringify({ loginId: adminLoginId }), 'utf8').toString('base64url')
  const signature = createHmac('sha256', sessionSecret).update(payloadPart).digest('base64url')
  return `${payloadPart}.${signature}`
}

const isHttpsRequest = (request) => request.secure
  || String(request.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https'

const sessionCookieAttributes = (request) => {
  const origin = String(request.headers.origin || '').trim()
  const requestHost = request.get('host') || ''
  let originHost = ''
  try {
    originHost = new URL(origin).host
  } catch {
    originHost = ''
  }
  const crossOrigin = Boolean(allowedOrigin && origin && originHost !== requestHost)
  if (crossOrigin) {
    return 'HttpOnly; SameSite=None; Secure; Path=/api'
  }
  return `HttpOnly; SameSite=Strict; Path=/api${isHttpsRequest(request) ? '; Secure' : ''}`
}

const requireAuthentication = (request, response, next) => {
  if (!hasValidSession(request)) {
    response.status(401).json({ error: 'Please sign in to access society records.' })
    return
  }
  next()
}

const credentialsMatch = (received, expected) => {
  const receivedDigest = createHash('sha256').update(received).digest()
  const expectedDigest = createHash('sha256').update(expected).digest()
  return timingSafeEqual(receivedDigest, expectedDigest)
}

app.get('/api/session', (request, response) => {
  response.json({ authenticated: hasValidSession(request) })
})

app.post('/api/login', (request, response) => {
  const { loginId } = request.body || {}
  const receivedLoginId = typeof loginId === 'string' ? loginId.trim().toLowerCase() : ''
  const loginIdMatches = credentialsMatch(receivedLoginId, adminLoginId)

  if (!loginIdMatches) {
    response.status(401).json({ error: 'The login ID is incorrect.' })
    return
  }

  const token = createSessionToken()
  response.setHeader(
    'Set-Cookie',
    `${sessionCookieName}=${token}; ${sessionCookieAttributes(request)}`,
  )
  response.json({ authenticated: true })
})

app.post('/api/logout', (request, response) => {
  response.setHeader(
    'Set-Cookie',
    `${sessionCookieName}=; HttpOnly; SameSite=Strict; Path=/api; Max-Age=0${isHttpsRequest(request) ? '; Secure' : ''}`,
  )
  response.json({ loggedOut: true })
})

app.get('/api/health', async (_request, response, next) => {
  try {
    await pool.query('SELECT 1')
    response.json({ status: 'ok' })
  } catch (error) {
    next(error)
  }
})

app.get('/api/state', requireAuthentication, async (_request, response, next) => {
  try {
    const [rows] = await pool.execute('SELECT payload FROM society_app_state WHERE id = 1')
    let payload = rows[0]?.payload ?? null
    if (payload == null) {
      const importedState = await readExistingAppData()
      await saveAppData(importedState)
      payload = importedState
    }
    response.json({ state: typeof payload === 'string' ? JSON.parse(payload) : payload })
  } catch (error) {
    next(error)
  }
})

app.put('/api/state', requireAuthentication, async (request, response, next) => {
  const { residents, transactions, residentProfiles, maintenanceLedger, letterhead } = request.body || {}
  if (
    !Array.isArray(residents)
    || !Array.isArray(transactions)
    || !residentProfiles || typeof residentProfiles !== 'object' || Array.isArray(residentProfiles)
    || !maintenanceLedger || typeof maintenanceLedger !== 'object'
    || !letterhead || typeof letterhead !== 'object' || Array.isArray(letterhead)
  ) {
    response.status(400).json({ error: 'Invalid application state.' })
    return
  }

  try {
    await saveAppData({ residents, transactions, residentProfiles, maintenanceLedger, letterhead })
    response.json({ saved: true })
  } catch (error) {
    next(error)
  }
})

app.use('/api', (request, response) => {
  response.status(404).json({
    error: `API route not found: ${request.method} ${request.originalUrl}`,
  })
})

app.use(express.static(distDirectory))
app.use((request, response, next) => {
  if (request.method === 'GET' && request.accepts('html')) {
    response.sendFile(resolve(distDirectory, 'index.html'))
    return
  }
  next()
})

app.use((error, _request, response, _next) => {
  console.error('MySQL API request failed:', error.message)
  response.status(500).json({ error: 'The MySQL database request failed. Check the API logs and database connection.' })
})

try {
  await pool.query('SELECT 1')
  await pool.execute(
    `CREATE TABLE IF NOT EXISTS society_app_state (
      id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
      payload JSON NOT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
    )`,
  )
  await pool.execute(
    `CREATE TABLE IF NOT EXISTS residents (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(191) NOT NULL,
        flat VARCHAR(64) NULL,
        monthly_due DECIMAL(12,2) NOT NULL DEFAULT 0,
        paid_this_month DECIMAL(12,2) NOT NULL DEFAULT 0,
        balance DECIMAL(12,2) NOT NULL DEFAULT 0,
        \`STATUS\` VARCHAR(32) NOT NULL DEFAULT 'Overdue',
        UNIQUE KEY residents_name_unique (name)
    )`,
  )
  await pool.execute(
    `CREATE TABLE IF NOT EXISTS maintenance (
        id INT UNSIGNED NOT NULL PRIMARY KEY,
        name VARCHAR(191) NOT NULL,
        flat VARCHAR(64) NULL,
        monthly_due DECIMAL(12,2) NOT NULL DEFAULT 0,
        paid_this_month DECIMAL(12,2) NOT NULL DEFAULT 0,
        balance DECIMAL(12,2) NOT NULL DEFAULT 0,
        status VARCHAR(32) NOT NULL DEFAULT 'Overdue',
        last_paid DATE NULL,
        UNIQUE KEY maintenance_name_unique (name)
    )`,
  )
  await pool.execute(
    `CREATE TABLE IF NOT EXISTS receipt_book (
        receipt_number INT UNSIGNED NOT NULL PRIMARY KEY,
        name VARCHAR(191) NOT NULL,
        flat_number VARCHAR(64) NULL,
        particulars VARCHAR(255) NULL,
        mode VARCHAR(64) NULL,
        amount DECIMAL(12,2) NOT NULL DEFAULT 0
    )`,
  )
  if (isMainModule) {
    app.listen(port, host, () => {
      console.log(`Society Ledger API listening on http://${host}:${port}`)
    })
  }
} catch (error) {
  console.error('Could not start the API. Check the MySQL service, database, and credentials:', error.message)
  await pool.end()
  if (isMainModule) process.exit(1)
  throw error
}

export default app
