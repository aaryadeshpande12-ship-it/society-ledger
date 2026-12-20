import { useEffect, useRef, useState } from 'react'
import societyLogoData from './assets/society-logo.png?inline'

const storageKey = 'society-ledger-v1'
const letterheadStorageKey = 'society-letterhead-v1'
const readApiJson = async (response) => {
  const text = await response.text()
  if (!text) return {}
  try {
    return JSON.parse(text)
  } catch {
    const preview = text.replace(/\s+/g, ' ').trim().slice(0, 160)
    throw new Error(
      preview
        ? `The server returned a non-JSON response (${response.status}): ${preview}`
        : `The server returned a non-JSON response (${response.status}).`,
    )
  }
}
const defaultLetterhead = {
  societyName: 'UJJWAL TERRACES “H” CO-OPERATIVE HOUSING SOCIETY LTD.',
  reference: '',
  date: '',
  address: 'S.No.19, Hissa No.6+2+7/1+2+3B, S.No.Hissa No.2/1+18/3, Dhayari, Pune-411041.',
  registration: 'Reg.No.-PNA/PNA/ (4)/HSG/ (T.C)/8818/2007-08 Dt. 31-10-2007.',
  body: '',
}

const seedResidents = [
  { id: 1, name: 'Aarav Mehta', unit: 'A-101', phone: '98765 44120', due: 2500, paid: 2500, lastPaid: '03 Dec 2026' },
  { id: 2, name: 'Neha Kapoor', unit: 'A-102', phone: '98221 11382', due: 2500, paid: 0, lastPaid: '—' },
  { id: 3, name: 'Rohan Sharma', unit: 'A-103', phone: '99876 55214', due: 2500, paid: 1500, lastPaid: '28 Nov 2026' },
  { id: 4, name: 'Priya Nair', unit: 'B-201', phone: '98902 61741', due: 2500, paid: 2500, lastPaid: '02 Dec 2026' },
  { id: 5, name: 'Vikram Singh', unit: 'B-202', phone: '97654 33910', due: 2500, paid: 0, lastPaid: '—' },
  { id: 6, name: 'Ananya Gupta', unit: 'B-203', phone: '99112 84730', due: 2500, paid: 2500, lastPaid: '01 Dec 2026' },
  { id: 7, name: 'Kabir Malhotra', unit: 'C-301', phone: '98111 24582', due: 2500, paid: 2500, lastPaid: '30 Nov 2026' },
  { id: 8, name: 'Sneha Iyer', unit: 'C-302', phone: '99303 77614', due: 2500, paid: 1000, lastPaid: '24 Nov 2026' },
]

const seedResidentProfiles = {
  1: { email: 'aarav.mehta@email.com', coOwner: 'Meera Mehta', shareCertificate: 'SC-A-101-018', shareNumbers: '01 to 05', occupation: 'Self occupied', tenant: null },
  2: { email: 'neha.kapoor@email.com', coOwner: 'Raj Kapoor', shareCertificate: 'SC-A-102-019', shareNumbers: '06 to 10', occupation: 'Self occupied', tenant: null },
  3: { email: 'rohan.sharma@email.com', coOwner: 'Anjali Sharma', shareCertificate: 'SC-A-103-020', shareNumbers: '11 to 15', occupation: 'Tenanted', tenant: { name: 'Arjun Verma', phone: '98710 48215', email: 'arjun.verma@email.com', since: '01 Apr 2026' } },
  4: { email: 'priya.nair@email.com', coOwner: 'Vivek Nair', shareCertificate: 'SC-B-201-026', shareNumbers: '26 to 30', occupation: 'Self occupied', tenant: null },
  5: { email: 'vikram.singh@email.com', coOwner: 'Kavita Singh', shareCertificate: 'SC-B-202-027', shareNumbers: '31 to 35', occupation: 'Tenanted', tenant: { name: 'Sahil Khan', phone: '99872 36094', email: 'sahil.khan@email.com', since: '15 Jun 2026' } },
  6: { email: 'ananya.gupta@email.com', coOwner: 'Ritesh Gupta', shareCertificate: 'SC-B-203-028', shareNumbers: '36 to 40', occupation: 'Self occupied', tenant: null },
  7: { email: 'kabir.malhotra@email.com', coOwner: 'Rhea Malhotra', shareCertificate: 'SC-C-301-034', shareNumbers: '51 to 55', occupation: 'Tenanted', tenant: { name: 'Nikhil Batra', phone: '98104 31876', email: 'nikhil.batra@email.com', since: '01 Sep 2026' } },
  8: { email: 'sneha.iyer@email.com', coOwner: 'Suresh Iyer', shareCertificate: 'SC-C-302-035', shareNumbers: '56 to 60', occupation: 'Self occupied', tenant: null },
}
const emptyResidentProfile = { email: '', coOwner: '', coOwnerPhone: '', shareCertificate: '', shareNumbers: '', occupation: 'Self occupied', tenant: null }

const receiptChargeHeads = [
  'Maintenance Charges', 'Repairs & Maintenance', 'Sinking Fund', 'Transfer Fee',
  'Transfer Premium', 'Vehicle Parking Charges', 'Non-Occupancy Charges',
  'Penal Interest on Arrears', 'Entrance Fee', 'Cheque Details', 'Other Details',
]

const seedTransactions = [
  { id: 1, date: '03 Dec 2026', type: 'Income', category: 'Maintenance', party: 'Aarav Mehta · A-101', amount: 2500, mode: 'UPI' },
  { id: 2, date: '02 Dec 2026', type: 'Expense', category: 'Security', party: 'SafeGuard Services', amount: -18000, mode: 'Bank transfer' },
  { id: 3, date: '02 Dec 2026', type: 'Income', category: 'Maintenance', party: 'Priya Nair · B-201', amount: 2500, mode: 'UPI' },
  { id: 4, date: '01 Dec 2026', type: 'Expense', category: 'Utilities', party: 'City Power', amount: -12740, mode: 'Bank transfer' },
  { id: 5, date: '01 Dec 2026', type: 'Income', category: 'Maintenance', party: 'Ananya Gupta · B-203', amount: 2500, mode: 'Cash' },
  { id: 6, date: '30 Nov 2026', type: 'Income', category: 'Maintenance', party: 'Kabir Malhotra · C-301', amount: 2500, mode: 'UPI' },
]

const formatMoney = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
}).format(value)

const lateFeeAmount = 100
const isLateFeeDue = (resident, today = new Date()) => Boolean(
  resident
  && !resident.lateFeePaid
  && (resident.lateFeeAssessed || (resident.paid < resident.due && today.getDate() > 11)),
)
const getMaintenanceDebit = (resident) => resident.due
  + (resident.lateFeeAssessed || isLateFeeDue(resident) ? lateFeeAmount : 0)
const getMaintenanceCredit = (resident) => resident.paid
  + (resident.lateFeePaid ? lateFeeAmount : 0)
const getMaintenanceBalance = (resident) => Math.max(
  getMaintenanceDebit(resident) - getMaintenanceCredit(resident),
  0,
)
const getReceiptChargeState = (resident) => {
  const lateFeeDue = isLateFeeDue(resident)
  return Object.fromEntries(receiptChargeHeads.map((head) => {
    const isMaintenance = head === 'Maintenance Charges'
    const isLateFee = head === 'Penal Interest on Arrears'
    return [head, {
      selected: isMaintenance || (isLateFee && lateFeeDue),
      amount: isMaintenance
        ? Math.max(0, resident.due - resident.paid)
        : isLateFee && lateFeeDue ? lateFeeAmount : '',
    }]
  }))
}

const normalizeWhatsAppNumber = (value) => {
  let digits = String(value || '').replace(/\D/g, '')
  if (digits.startsWith('00')) digits = digits.slice(2)
  if (digits.length === 10) return `91${digits}`
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`
  return digits.length >= 11 && digits.length <= 15 ? digits : ''
}

const createWhatsAppReceiptUrl = (receipt) => {
  const phone = normalizeWhatsAppNumber(receipt.contactNo)
  if (!phone) return ''

  const message = [
    'UJJWAL TERRACES ‘H’ CO-OPERATIVE HOUSING SOCIETY LTD.',
    'Payment receipt',
    `Receipt No: ${receipt.receiptNo}`,
    `Date: ${formatReceiptDate(receipt.date)}`,
    `Received from: ${receipt.payerName}`,
    `Flat / shop: ${receipt.flatNo}`,
    `Maintenance month: ${formatReceiptMonth(receipt.billingMonth)}`,
    'Particulars:',
    ...receipt.chargeLines.map((line) => `- ${line.name}: ${formatMoney(line.amount)}`),
    `Total: ${formatMoney(receipt.total)}`,
    `Payment mode: ${receipt.mode}`,
    ...(receipt.remark ? [`Remark: ${receipt.remark}`] : []),
    'Thank you.',
  ].join('\n')

  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
}

const dateLabel = () => new Intl.DateTimeFormat('en-IN', {
  day: '2-digit', month: 'short', year: 'numeric',
}).format(new Date())
const formatMaintenanceDate = (value) => (/^\d{4}-\d{2}-\d{2}$/.test(value || '')
  ? new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(`${value}T12:00:00`))
  : value || '')

const dateInputValue = () => {
  const date = new Date()
  const localOffset = date.getTimezoneOffset() * 60000
  return new Date(date.getTime() - localOffset).toISOString().slice(0, 10)
}
const formatReceiptDate = (value) => new Intl.DateTimeFormat('en-IN', {
  day: '2-digit', month: '2-digit', year: 'numeric',
}).format(new Date(`${value}T12:00:00`))
const formatReceiptMonth = (value) => {
  if (!value) return '________________'
  const [year, month] = value.split('-').map(Number)
  return new Intl.DateTimeFormat('en-IN', { month: 'short', year: '2-digit' }).format(new Date(year, month - 1, 1))
}
const getMonthValue = (value) => {
  if (!value) return ''
  if (/^\d{4}-\d{2}/.test(value)) return value.slice(0, 7)
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}
const nextReceiptNumber = (transactions) => {
  const receiptNumbers = transactions.map((item) => Number(String(item.receiptNo || '').replace(/\D/g, ''))).filter(Boolean)
  return Math.max(2900, ...receiptNumbers) + 1
}
const formatVoucherNumber = (value) => String(value)
const nextVoucherNumber = (transactions) => {
  const voucherNumbers = transactions.filter((item) => item.type === 'Expense')
    .map((item) => Number(String(item.voucherNo || '').replace(/\D/g, '')))
    .filter(Boolean)
  return Math.max(569, ...voucherNumbers) + 1
}
const addMissingVoucherNumbers = (transactions) => {
  const legacyNumber = (value) => /^V-\d+$/.test(value || '')
  const usedNumbers = new Set(transactions.filter((item) => item.type === 'Expense' && item.voucherNo && !legacyNumber(item.voucherNo))
    .map((item) => Number(String(item.voucherNo).replace(/\D/g, '')))
    .filter(Boolean))
  let nextNumber = 570
  const allocateNumber = (preferredNumber) => {
    let number = preferredNumber || nextNumber
    while (usedNumbers.has(number)) number += 1
    usedNumbers.add(number)
    nextNumber = Math.max(nextNumber, number + 1)
    return formatVoucherNumber(number)
  }
  return transactions.map((item) => {
    if (item.type !== 'Expense') return item
    if (item.voucherNo && !legacyNumber(item.voucherNo)) return item
    const previousNumber = legacyNumber(item.voucherNo) ? Number(item.voucherNo.slice(2)) + 569 : undefined
    const voucherNo = allocateNumber(previousNumber)
    return { ...item, voucherNo }
  })
}
const amountInWords = (value) => {
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
  const underThousand = (number) => {
    const parts = []
    if (number >= 100) {
      parts.push(`${ones[Math.floor(number / 100)]} Hundred`)
      number %= 100
    }
    if (number >= 20) {
      parts.push(tens[Math.floor(number / 10)])
      number %= 10
    }
    if (number > 0) parts.push(ones[number])
    return parts.join(' ')
  }
  const integerToWords = (number) => {
    if (!number) return 'Zero'
    if (number >= 10000000) return `${integerToWords(Math.floor(number / 10000000))} Crore${number % 10000000 ? ` ${integerToWords(number % 10000000)}` : ''}`
    if (number >= 100000) return `${integerToWords(Math.floor(number / 100000))} Lakh${number % 100000 ? ` ${integerToWords(number % 100000)}` : ''}`
    if (number >= 1000) return `${integerToWords(Math.floor(number / 1000))} Thousand${number % 1000 ? ` ${integerToWords(number % 1000)}` : ''}`
    return underThousand(number)
  }
  const amount = Math.max(0, Number(value) || 0)
  const rupees = Math.floor(amount)
  const paise = Math.round((amount - rupees) * 100)
  return `${integerToWords(rupees)} Rupees${paise ? ` and ${integerToWords(paise)} Paise` : ''} Only`
}
const formatVoucherDate = (value) => (/^\d{4}-\d{2}-\d{2}$/.test(value || '') ? formatReceiptDate(value) : value || '')

const loadLetterhead = () => {
  try {
    return { ...defaultLetterhead, ...JSON.parse(localStorage.getItem(letterheadStorageKey) || '{}') }
  } catch {
    return { ...defaultLetterhead }
  }
}

const normalizeAppData = (data = {}) => ({
  residents: Array.isArray(data.residents) ? data.residents : seedResidents,
  transactions: addMissingVoucherNumbers(Array.isArray(data.transactions) ? data.transactions : seedTransactions),
  residentProfiles: { ...seedResidentProfiles, ...(data.residentProfiles || {}) },
  maintenanceLedger: data.maintenanceLedger || {},
  letterhead: { ...defaultLetterhead, ...(data.letterhead || {}) },
})

const loadData = () => {
  try {
    const stored = localStorage.getItem(storageKey)
    if (!stored) return normalizeAppData({ letterhead: loadLetterhead() })
    const data = JSON.parse(stored)
    return normalizeAppData({ ...data, letterhead: data.letterhead || loadLetterhead() })
  } catch {
    return normalizeAppData({ letterhead: loadLetterhead() })
  }
}

const writeAppData = async (data) => {
  const response = await fetch('/api/state', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  const result = await readApiJson(response)
  if (!response.ok) throw new Error(result.error || 'Could not save data to MySQL.')
}

function Icon({ name, size = 20 }) {
  const icons = {
    dashboard: '▦', residents: '♙', wallet: '◫', expenses: '↙', reports: '▤', maintenance: '◉', receipt: '▧', letterhead: '▱', voucher: '◧', settings: '⚙',
    bell: '♧', plus: '+', search: '⌕', filter: '⌄', arrow: '→', chevron: '›', close: '×',
    check: '✓', warning: '!', download: '↓', calendar: '□', menu: '☰',
  }
  return <span className={`icon icon-${name}`} style={{ fontSize: size }} aria-hidden="true">{icons[name] || '•'}</span>
}

function StatusPill({ resident }) {
  const remaining = getMaintenanceBalance(resident)
  if (remaining <= 0) return <span className="pill pill-green"><Icon name="check" size={12} /> Paid</span>
  if (resident.paid > 0) return <span className="pill pill-amber">Part paid</span>
  return <span className="pill pill-red">Overdue</span>
}

function StatCard({ label, value, hint, icon, tone }) {
  return (
    <article className="stat-card">
      <div className={`stat-icon ${tone}`}><Icon name={icon} size={21} /></div>
      <div className="stat-info">
        <p>{label}</p>
        <strong>{value}</strong>
        <small className={tone === 'rose' ? 'hint negative' : 'hint'}>{hint}</small>
      </div>
    </article>
  )
}

function Modal({ title, children, onClose, wide = false }) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section className={`modal${wide ? ' modal-wide' : ''}`} role="dialog" aria-modal="true" aria-labelledby="modal-title" onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal-title"><h2 id="modal-title">{title}</h2><button className="icon-button" onClick={onClose} aria-label="Close"><Icon name="close" size={24} /></button></div>
        {children}
      </section>
    </div>
  )
}

function LoginPage({ onAuthenticated, sessionError }) {
  const [showPassword, setShowPassword] = useState(false)
  const [loginError, setLoginError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const submitLogin = async (event) => {
    event.preventDefault()
    setLoginError('')
    setIsSubmitting(true)
    const formData = new FormData(event.currentTarget)
    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          loginId: formData.get('loginId'),
          password: formData.get('password'),
        }),
      })
      const result = await readApiJson(response)
      if (!response.ok) throw new Error(result.error || 'Could not sign in.')
      onAuthenticated()
    } catch (error) {
      setLoginError(error.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-panel">
        <div className="login-brand">
          <img src={societyLogoData} alt="Ujjwal Terraces society logo" />
          <div><strong>UJJWAL TERRACE</strong><small>Society Ledger</small></div>
        </div>
        <div className="login-content">
          <p className="eyebrow">ADMIN PORTAL</p>
          <h1>Welcome back</h1>
          <p className="login-intro">Sign in to manage society records and payments.</p>
          <form className="login-form" onSubmit={submitLogin}>
            <label>Email address<input type="email" name="loginId" autoComplete="username" defaultValue="h.ujwalterraces@gmail.com" readOnly required /></label>
            <label>Password
              <span className="password-field">
                <input type={showPassword ? 'text' : 'password'} name="password" autoComplete="current-password" placeholder="Enter your password" required />
                <button type="button" onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? 'Hide' : 'Show'}</button>
              </span>
            </label>
            {(sessionError || loginError) && <p className="form-error" role="alert">{loginError || sessionError}</p>}
            <button type="submit" className="button button-primary login-submit" disabled={isSubmitting}>{isSubmitting ? 'Signing in…' : 'Sign in'}</button>
          </form>
          <p className="login-demo-note">Sign-in is verified by the society API. Sessions have no time-based expiry.</p>
        </div>
        <footer className="login-footer">Ujjwal Terraces · Society management</footer>
      </section>
      <aside className="login-visual">
        <div className="login-visual-content">
          <span className="login-visual-mark">UT</span>
          <p>ONE COMMUNITY.<br />ONE CLEAR LEDGER.</p>
          <span>Keep maintenance, receipts, and society records together.</span>
        </div>
        <div className="login-visual-ring" />
      </aside>
    </main>
  )
}

function App() {
  const [appData, setData] = useState(loadData)
  const { residents, transactions, residentProfiles, maintenanceLedger, letterhead } = appData
  const [isSignedIn, setIsSignedIn] = useState(false)
  const [sessionError, setSessionError] = useState('')
  const [page, setPage] = useState('Maintenance')
  const [query, setQuery] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [modal, setModal] = useState(null)
  const [toast, setToast] = useState('')
  const [databaseStatus, setDatabaseStatus] = useState('connecting')
  const [databaseError, setDatabaseError] = useState('')
  const [syncError, setSyncError] = useState('')
  const [connectionAttempt, setConnectionAttempt] = useState(0)
  const localDataRef = useRef(appData)
  const pendingWriteRef = useRef(Promise.resolve())

  localDataRef.current = appData

  useEffect(() => {
    let active = true
    const restoreSession = async () => {
      try {
        const response = await fetch('/api/session')
        const result = await readApiJson(response)
        if (!response.ok) throw new Error(result.error || 'Could not verify the sign-in session.')
        if (active) {
          setSessionError('')
          if (result.authenticated) setIsSignedIn(true)
        }
      } catch (error) {
        if (active) setSessionError(error.message)
      }
    }
    restoreSession()
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!isSignedIn) return undefined
    let active = true
    const connect = async () => {
      try {
        const response = await fetch('/api/state')
        const result = await readApiJson(response)
        if (!response.ok) throw new Error(result.error || 'Could not load data from MySQL.')
        if (result.state) setData(normalizeAppData(result.state))
        else await writeAppData(localDataRef.current)
        if (active) {
          setDatabaseError('')
          setDatabaseStatus('ready')
        }
      } catch (error) {
        if (active) {
          setDatabaseError(error.message)
          setDatabaseStatus('error')
        }
      }
    }
    connect()
    return () => { active = false }
  }, [connectionAttempt, isSignedIn])

  useEffect(() => {
    if (!isSignedIn || databaseStatus !== 'ready') return undefined
    let active = true
    const timer = setTimeout(() => {
      const write = pendingWriteRef.current.catch(() => undefined).then(() => writeAppData(appData))
      pendingWriteRef.current = write
      write.then(
        () => { if (active) setSyncError('') },
        (error) => { if (active) setSyncError(error.message) },
      )
    }, 300)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [appData, databaseStatus, isSignedIn])

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(''), 3200)
    return () => clearTimeout(timer)
  }, [toast])

  const retrySave = async () => {
    const write = pendingWriteRef.current.catch(() => undefined).then(() => writeAppData(appData))
    pendingWriteRef.current = write
    try {
      await write
      setSyncError('')
    } catch (error) {
      setSyncError(error.message)
    }
  }

  const signOut = async () => {
    try {
      const response = await fetch('/api/logout', { method: 'POST' })
      const result = await readApiJson(response)
      if (!response.ok) throw new Error(result.error || 'Could not sign out.')
      setIsSignedIn(false)
    } catch (error) {
      setToast(error.message)
    }
  }

  if (!isSignedIn) {
    return <LoginPage onAuthenticated={() => setIsSignedIn(true)} sessionError={sessionError} />
  }

  if (databaseStatus !== 'ready') {
    return <main className="database-gate">
      <section className="database-gate-card">
        <img src={societyLogoData} alt="" />
        <p className="eyebrow">UJJWAL TERRACE · SOCIETY LEDGER</p>
        <h1>{databaseStatus === 'connecting' ? 'Connecting to MySQL' : 'Database connection required'}</h1>
        <p>{databaseStatus === 'connecting'
          ? 'Loading your society records from the local database…'
          : databaseError}</p>
        {databaseStatus === 'error' && <button className="button button-primary" onClick={() => {
          setDatabaseStatus('connecting')
          setConnectionAttempt((attempt) => attempt + 1)
        }}>Retry connection</button>}
      </section>
    </main>
  }

  const collected = residents.reduce((sum, resident) => sum + getMaintenanceCredit(resident), 0)
  const pending = residents.reduce((sum, resident) => sum + getMaintenanceBalance(resident), 0)
  const expenditures = transactions.filter((item) => item.type === 'Expense').reduce((sum, item) => sum + Math.abs(item.amount), 0)
  const totals = { collected, pending, expenditures, balance: collected - expenditures, paidCount: residents.filter((item) => getMaintenanceBalance(item) === 0).length }

  const filteredResidents = residents.filter((resident) => `${resident.name} ${resident.unit}`.toLowerCase().includes(query.toLowerCase()))
  const nav = [
    ['Residents', 'residents'],
    ['Maintenance', 'maintenance'],
    ['Expenditure', 'expenses'],
    ['Receipt Book', 'receipt'],
    ['Letterhead', 'letterhead'],
    ['Voucher Book', 'voucher'],
  ]

  const saveReceipt = (receipt) => {
    if (!receipt.total || receipt.total <= 0) return
    const resident = residents.find((item) => item.id === receipt.residentId)
    const maintenanceAmount = receipt.chargeLines.find((line) => line.name === 'Maintenance Charges')?.amount || 0
    const paidLateFee = receipt.chargeLines.some((line) => line.name === 'Penal Interest on Arrears' && line.amount >= lateFeeAmount)
    const lateFeeWasDue = isLateFeeDue(resident)
    const paymentDate = formatReceiptDate(receipt.date)
    const whatsappUrl = createWhatsAppReceiptUrl(receipt)
    if (whatsappUrl) window.open(whatsappUrl, '_blank', 'noopener,noreferrer')
    setData((previous) => ({
      ...previous,
      residents: previous.residents.map((item) => item.id === receipt.residentId ? {
        ...item,
        paid: Math.min(item.due, item.paid + maintenanceAmount),
        lastPaid: paymentDate,
        lateFeeAssessed: item.lateFeeAssessed || lateFeeWasDue || paidLateFee,
        lateFeePaid: item.lateFeePaid || paidLateFee,
      } : item),
      transactions: [{ id: Date.now(), residentId: receipt.residentId, date: paymentDate, dateISO: receipt.date, type: 'Income', category: receipt.chargeLines.map((line) => line.name).join(', '), party: `${receipt.payerName} · ${receipt.flatNo}`, payerName: receipt.payerName, flatNo: receipt.flatNo, amount: receipt.total, mode: receipt.mode, receiptNo: String(receipt.receiptNo), chargeLines: receipt.chargeLines, remark: receipt.remark, chequeNo: receipt.chequeNo, chequeDate: receipt.chequeDate, billingMonth: receipt.billingMonth, contactNo: receipt.contactNo, email: receipt.email }, ...previous.transactions],
    }))
    setModal(null)
    setToast(whatsappUrl
      ? `Receipt saved. WhatsApp message prepared—review it and tap Send.`
      : `Receipt saved, but add a valid WhatsApp number to share it.`)
  }

  const saveExpense = (voucher) => {
    const amount = Number(voucher.amount)
    if (!amount || amount <= 0) return
    const transaction = {
      id: Date.now(),
      voucherNo: voucher.voucherNo,
      date: formatVoucherDate(voucher.date),
      dateISO: voucher.date,
      type: 'Expense',
      category: voucher.accountHead,
      party: voucher.paidTo,
      amount: -amount,
      mode: voucher.mode,
      particulars: voucher.particulars,
      chequeNo: voucher.chequeNo,
      bankDetails: voucher.bankDetails,
    }
    setData((previous) => ({
      ...previous,
      transactions: [transaction, ...previous.transactions],
    }))
    setModal({ type: 'voucher-preview', voucher: transaction })
    setToast(`Voucher ${voucher.voucherNo} saved for ${formatMoney(amount)}.`)
  }

  const resetDemo = () => {
    setData({ residents: seedResidents, transactions: seedTransactions, residentProfiles: seedResidentProfiles, maintenanceLedger: {}, letterhead })
    setToast('Demo data restored.')
  }

  const openPayment = (resident) => {
    const selectedResident = resident || residents.find((item) => getMaintenanceBalance(item) > 0) || residents[0]
    if (!selectedResident) {
      setPage('Residents')
      setToast('Add a resident before generating a receipt.')
      return
    }
    setModal({ type: 'receipt', resident: selectedResident })
  }
  const saveResidentNames = (names) => {
    setData((previous) => ({
      ...previous,
      residents: previous.residents.map((resident) => ({
        ...resident,
        name: names[resident.id] ?? resident.name,
      })),
    }))
    setToast('Resident names updated.')
  }
  const saveMaintenanceLedger = (residentId, entries) => {
    setData((previous) => ({
      ...previous,
      maintenanceLedger: {
        ...previous.maintenanceLedger,
        [residentId]: entries,
      },
    }))
    setToast('Monthly maintenance details saved.')
  }
  const saveResident = (fields, profile) => {
    if (modal.resident) {
      const currentResident = modal.resident
      setData((previous) => ({
        ...previous,
        residents: previous.residents.map((resident) => resident.id === currentResident.id
          ? { ...resident, ...fields }
          : resident),
        residentProfiles: { ...previous.residentProfiles, [currentResident.id]: profile },
        transactions: previous.transactions.map((transaction) => (
          transaction.residentId === currentResident.id
            || (!transaction.residentId && transaction.party?.endsWith(` · ${currentResident.unit}`))
            ? { ...transaction, residentId: currentResident.id }
            : transaction
        )),
      }))
      setToast(`${fields.name}’s details updated.`)
    } else {
      const id = Math.max(0, ...residents.map((resident) => resident.id)) + 1
      setData((previous) => ({
        ...previous,
        residents: [...previous.residents, { id, ...fields, paid: 0, lastPaid: '—' }],
        residentProfiles: { ...previous.residentProfiles, [id]: profile },
      }))
      setToast(`${fields.name} added to the resident list.`)
    }
    setModal(null)
  }

  const deleteResident = (resident) => {
    if (!window.confirm(`Delete ${resident.name} (${resident.unit})? Their payment history will be preserved.`)) return

    setData((previous) => {
      const residentProfiles = { ...previous.residentProfiles }
      const maintenanceLedger = { ...previous.maintenanceLedger }
      delete residentProfiles[resident.id]
      delete maintenanceLedger[resident.id]

      return {
        ...previous,
        residents: previous.residents.filter((item) => item.id !== resident.id),
        residentProfiles,
        maintenanceLedger,
        transactions: previous.transactions.map((transaction) => (
          transaction.residentId === resident.id
            ? { ...transaction, residentId: null }
            : transaction
        )),
      }
    })
    setToast(`${resident.name} deleted from the resident list.`)
  }

  return (
    <div className={`app-shell ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <button
          type="button"
          className="sidebar-collapse-button"
          onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
          aria-label={sidebarCollapsed ? 'Expand side panel' : 'Collapse side panel'}
          title={sidebarCollapsed ? 'Expand side panel' : 'Collapse side panel'}
        >
          {sidebarCollapsed ? '›' : '‹'}
        </button>
        <div className="brand"><img className="brand-logo" src={societyLogoData} alt="Ujjwal Terraces society logo" /><div><strong>UJJWAL TERRACE</strong><small>Society Ledger</small></div></div>
        <nav>
          <p className="nav-label">WORKSPACE</p>
          {nav.map(([label, icon]) => <button key={label} className={page === label ? 'nav-item active' : 'nav-item'} onClick={() => { setPage(label); setMenuOpen(false) }}><Icon name={icon} /><span>{label}</span></button>)}
          <p className="nav-label nav-spacer">SETTINGS</p>
          <button className="nav-item" onClick={() => setModal({ type: 'change-password' })}><Icon name="settings" /><span>Society settings</span></button>
        </nav>
        <div className="sidebar-footer"><div className="avatar">AM</div><div><strong>Admin Member</strong><small>Treasurer</small></div><Icon name="chevron" /></div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="mobile-title"><button className="icon-button mobile-menu" onClick={() => setMenuOpen(!menuOpen)}><Icon name="menu" size={21} /></button><strong>SocietyLedger</strong></div>
          <div className="crumb"><span>Society</span><Icon name="chevron" size={16} /><strong>{page}</strong></div>
          <div className="top-actions"><button className="notification" onClick={() => setToast('You have 3 pending payment reminders.')}><Icon name="bell" size={20} /><i /></button><div className="header-avatar">AM</div><button className="signout-button" onClick={signOut}>Sign out</button></div>
        </header>

        <div className="page-content">
          {syncError && <div className="database-save-error" role="alert">
            <span>Could not save your latest changes to MySQL: {syncError}</span>
            <button type="button" className="button button-secondary" onClick={retrySave}>Retry save</button>
          </div>}
          {page === 'Maintenance' && <Dashboard totals={totals} residents={residents} onRecord={() => openPayment()} onView={(resident) => setModal({ type: 'resident-details', resident })} />}
          {page === 'Residents' && <Residents residents={filteredResidents} allResidents={residents} query={query} setQuery={setQuery} onRecord={openPayment} onView={(resident) => setModal({ type: 'resident-details', resident })} onSaveNames={saveResidentNames} onAdd={() => setModal({ type: 'resident-form', resident: null })} onDelete={deleteResident} />}
          {page === 'Expenditure' && <Expenses transactions={transactions} onExpense={() => setModal({ type: 'voucher-editor' })} />}
          {page === 'Receipt Book' && <ReceiptBook transactions={transactions} hasResidents={residents.length > 0} onRecord={() => openPayment()} />}
          {page === 'Letterhead' && <Letterhead fields={letterhead} onUpdateField={(field, value) => setData((previous) => ({
            ...previous,
            letterhead: { ...previous.letterhead, [field]: value },
          }))} />}
          {page === 'Voucher Book' && <VoucherBook transactions={transactions} onExpense={() => setModal({ type: 'voucher-editor' })} onView={(voucher) => setModal({ type: 'voucher-preview', voucher })} />}
        </div>
      </main>

      {page !== 'Maintenance' && <button className="quick-add" onClick={() => openPayment()}><Icon name="plus" size={25} /><span>Generate receipt</span></button>}
      {toast && <div className="toast"><Icon name="check" size={17} /> {toast}</div>}

      {modal?.type === 'receipt' && <ReceiptEditor resident={modal.resident} residents={residents} residentProfiles={residentProfiles} transactions={transactions} onClose={() => setModal(null)} onSave={saveReceipt} />}
      {modal?.type === 'voucher-editor' && <VoucherEditor transactions={transactions} onClose={() => setModal(null)} onSave={saveExpense} />}
      {modal?.type === 'voucher-preview' && <VoucherPreviewModal voucher={modal.voucher} onClose={() => setModal(null)} />}
      {modal?.type === 'change-password' && <ChangePasswordModal onClose={() => setModal(null)} onChanged={() => { setModal(null); setToast('Password changed successfully.') }} />}
      {modal?.type === 'resident-details' && <ResidentDetailsModal resident={modal.resident} profile={residentProfiles[modal.resident.id] || emptyResidentProfile} transactions={transactions} maintenanceLedger={maintenanceLedger[modal.resident.id] || {}} onSaveMaintenance={(entries) => saveMaintenanceLedger(modal.resident.id, entries)} onClose={() => setModal(null)} onRecord={() => openPayment(modal.resident)} onEdit={() => setModal({ type: 'resident-form', resident: modal.resident, returnToDetails: true })} onViewReceipt={(receipt) => setModal({ type: 'saved-receipt', receipt, resident: modal.resident })} />}
      {modal?.type === 'resident-form' && <ResidentFormModal resident={modal.resident} profile={modal.resident ? residentProfiles[modal.resident.id] || emptyResidentProfile : emptyResidentProfile} residents={residents} onClose={() => setModal(modal.returnToDetails ? { type: 'resident-details', resident: modal.resident } : null)} onSave={saveResident} />}
      {modal?.type === 'saved-receipt' && <SavedReceiptModal receipt={modal.receipt} onClose={() => setModal({ type: 'resident-details', resident: modal.resident })} />}
      {menuOpen && <button className="mobile-overlay" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    </div>
  )
}

function Dashboard({ totals, residents, onRecord, onView }) {
  const pending = residents.filter((resident) => getMaintenanceBalance(resident) > 0)
  return <>
    <section className="page-heading"><div><p className="eyebrow">SOCIETY PAYMENTS</p><h1>Maintenance</h1><p className="subheading">Track resident dues, payments, and account history.</p></div><button className="button button-primary" onClick={onRecord}><Icon name="plus" /> Record payment</button></section>
    <section className="stats-grid maintenance-summary">
      <StatCard label="Maintenance collected" value={formatMoney(totals.collected)} hint="Total payments received" icon="wallet" tone="teal" />
      <StatCard label="Outstanding dues" value={formatMoney(totals.pending)} hint={`${pending.length} homes with a balance`} icon="warning" tone="amber" />
    </section>
    <section className="panel maintenance-history-panel"><div className="panel-heading"><div><h2>Resident payment status</h2><p>Debit is the amount charged; credit is the amount received.</p></div><span className="maintenance-total">{residents.length} flats</span></div><div className="responsive-table"><table><thead><tr><th>Resident / owner</th><th>Flat</th><th>Debit (charged)</th><th>Credit (received)</th><th>Outstanding</th><th>Last payment</th><th>Status</th><th /></tr></thead><tbody>{residents.map((resident) => { const lateFeeDue = isLateFeeDue(resident); const debit = getMaintenanceDebit(resident); const credit = getMaintenanceCredit(resident); const balance = getMaintenanceBalance(resident); return <tr key={resident.id}><td><div className="resident-cell"><div className="resident-avatar">{resident.name.split(' ').map((word) => word[0]).join('')}</div><div><button className="resident-name" onClick={() => onView(resident)}>{resident.name}</button>{lateFeeDue ? <small className="late-fee-indicator">₹100 late fee due</small> : <small>Open monthly account details</small>}</div></div></td><td>{resident.unit}</td><td>{formatMoney(debit)}</td><td className="positive">{formatMoney(credit)}</td><td className={balance ? 'negative-text' : 'positive'}>{formatMoney(balance)}</td><td>{resident.lastPaid}</td><td><StatusPill resident={resident} /></td><td><button className="small-button" onClick={() => onView(resident)}>View history</button></td></tr>})}</tbody></table></div></section>
  </>
}

function Residents({ residents, allResidents, query, setQuery, onRecord, onView, onSaveNames, onAdd, onDelete }) {
  const [editingNames, setEditingNames] = useState(false)
  const [nameDrafts, setNameDrafts] = useState({})

  const startEditingNames = () => {
    setNameDrafts(Object.fromEntries(allResidents.map((resident) => [resident.id, resident.name])))
    setEditingNames(true)
  }
  const cancelEditingNames = () => {
    setEditingNames(false)
    setNameDrafts({})
  }
  const saveNames = () => {
    onSaveNames(Object.fromEntries(allResidents.map((resident) => [
      resident.id,
      nameDrafts[resident.id].trim(),
    ])))
    setEditingNames(false)
  }
  const namesAreValid = allResidents.every((resident) => nameDrafts[resident.id]?.trim())

  return <>
    <section className="page-heading"><div><p className="eyebrow">MEMBER DIRECTORY</p><h1>Residents & maintenance</h1><p className="subheading">Track monthly dues and payment history for every home.</p></div><div className="heading-actions">{editingNames ? <><button className="button button-secondary" onClick={cancelEditingNames}>Cancel</button><button className="button button-primary" onClick={saveNames} disabled={!namesAreValid}>Save names</button></> : <><button className="button button-secondary" onClick={startEditingNames}>Edit names</button><button className="button button-primary" onClick={onAdd}><Icon name="plus" /> Add resident</button></>}</div></section>
    <section className="panel directory-panel"><div className="directory-toolbar"><div className="search-box"><Icon name="search" size={21} /><input placeholder="Search resident or flat number" value={query} onChange={(event) => setQuery(event.target.value)} /></div><button className="button button-secondary"><Icon name="filter" /> Filter status</button></div><div className="responsive-table"><table><thead><tr><th>Resident</th><th>Flat</th><th>Monthly due</th><th>Paid this month</th><th>Balance</th><th>Status</th><th>Actions</th></tr></thead><tbody>{residents.map((resident) => <tr key={resident.id}><td><div className="resident-cell"><div className="resident-avatar">{(editingNames ? nameDrafts[resident.id] : resident.name).split(' ').map((word) => word[0]).join('')}</div><div>{editingNames ? <input className="resident-name-input" aria-label={`Resident name for ${resident.unit}`} value={nameDrafts[resident.id] ?? ''} onChange={(event) => setNameDrafts((previous) => ({ ...previous, [resident.id]: event.target.value }))} /> : <button className="resident-name" onClick={() => onView(resident)}>{resident.name}</button>}{isLateFeeDue(resident) ? <small className="late-fee-indicator">₹100 late fee due</small> : <small>{resident.phone}</small>}</div></div></td><td>{resident.unit}</td><td>{formatMoney(resident.due)}</td><td className="positive">{formatMoney(resident.paid)}</td><td className={getMaintenanceBalance(resident) ? 'negative-text' : ''}>{formatMoney(getMaintenanceBalance(resident))}</td><td><StatusPill resident={resident} /></td><td><div className="resident-actions">{getMaintenanceBalance(resident) > 0 && <button className="small-button" onClick={() => onRecord(resident)}>Record payment</button>}{!editingNames && <button className="small-button delete-resident-button" onClick={() => onDelete(resident)}>Delete</button>}</div></td></tr>)}</tbody></table></div>{!residents.length && <div className="empty-state">No residents match “{query}”.</div>}</section>
  </>
}

function ChangePasswordModal({ onClose, onChanged }) {
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const submitChangePassword = async (event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const currentPassword = String(form.get('currentPassword') || '')
    const newPassword = String(form.get('newPassword') || '')
    const confirmPassword = String(form.get('confirmPassword') || '')

    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.')
      return
    }
    setIsSubmitting(true)
    setError('')
    try {
      const response = await fetch('/api/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      })
      const result = await readApiJson(response)
      if (!response.ok) throw new Error(result.error || 'Could not change password.')
      onChanged()
    } catch (changeError) {
      setError(changeError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Modal title="Change password" onClose={onClose}>
      <form className="resident-form" onSubmit={submitChangePassword}>
        <div className="form-row">
          <label>Current password<input type="password" name="currentPassword" autoComplete="current-password" required /></label>
          <label>New password<input type="password" name="newPassword" autoComplete="new-password" minLength={8} required /></label>
        </div>
        <label>Confirm new password<input type="password" name="confirmPassword" autoComplete="new-password" minLength={8} required /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="resident-form-actions"><button type="button" className="button button-secondary" onClick={onClose}>Cancel</button><button type="submit" className="button button-primary" disabled={isSubmitting}>{isSubmitting ? 'Changing…' : 'Change password'}</button></div>
      </form>
    </Modal>
  )
}

function ResidentFormModal({ resident, profile, residents, onClose, onSave }) {
  const [occupation, setOccupation] = useState(profile.occupation || 'Self occupied')
  const [error, setError] = useState('')

  const submitResident = (event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const unit = String(form.get('unit')).trim()
    const duplicateUnit = residents.some((item) => item.id !== resident?.id && item.unit.toLowerCase() === unit.toLowerCase())
    if (duplicateUnit) {
      setError('That flat number is already assigned to another resident.')
      return
    }

    const fields = {
      name: String(form.get('name')).trim(),
      unit,
      phone: String(form.get('phone')).trim(),
      due: Number(form.get('due')),
    }
    const details = {
      coOwner: String(form.get('coOwner')).trim(),
      coOwnerPhone: String(form.get('coOwnerPhone')).trim(),
      email: String(form.get('email')).trim(),
      shareCertificate: String(form.get('shareCertificate')).trim(),
      shareNumbers: String(form.get('shareNumbers')).trim(),
      occupation,
      tenant: occupation === 'Tenanted' ? {
        name: String(form.get('tenantName')).trim(),
        phone: String(form.get('tenantPhone')).trim(),
        email: String(form.get('tenantEmail')).trim(),
        since: String(form.get('tenantSince')).trim(),
      } : null,
    }
    onSave(fields, details)
  }

  return <Modal title={resident ? `Edit resident · ${resident.unit}` : 'Add a resident'} onClose={onClose} wide>
    <form className="form resident-form" onSubmit={submitResident}>
      <div className="resident-form-section"><h3>Owner & flat details</h3><div className="form-row">
        <label>Owner name<input name="name" defaultValue={resident?.name || ''} placeholder="Full name" required /></label>
        <label>Flat number<input name="unit" defaultValue={resident?.unit || ''} placeholder="e.g. A-104" required /></label>
        <label>Contact number<input name="phone" defaultValue={resident?.phone || ''} placeholder="Phone number" /></label>
        <label>Monthly maintenance (₹)<input name="due" type="number" min="0" step="1" defaultValue={resident?.due ?? 2500} required /></label>
        <label>Co-owner name<input name="coOwner" defaultValue={profile.coOwner || ''} placeholder="Optional" /></label>
        <label>Co-owner phone number<input name="coOwnerPhone" type="tel" defaultValue={profile.coOwnerPhone || ''} placeholder="Optional" /></label>
        <label>Email address<input name="email" type="email" defaultValue={profile.email || ''} placeholder="name@example.com" /></label>
        <label>Share certificate no.<input name="shareCertificate" defaultValue={profile.shareCertificate || ''} placeholder="Optional" /></label>
        <label>Share numbers<input name="shareNumbers" defaultValue={profile.shareNumbers || ''} placeholder="Optional" /></label>
      </div></div>
      <div className="resident-form-section"><h3>Occupancy & tenant</h3>
        <label>Occupancy<select value={occupation} onChange={(event) => setOccupation(event.target.value)}><option>Self occupied</option><option>Tenanted</option></select></label>
        {occupation === 'Tenanted' && <div className="form-row tenant-form-row">
          <label>Tenant name<input name="tenantName" defaultValue={profile.tenant?.name || ''} required /></label>
          <label>Tenant contact number<input name="tenantPhone" defaultValue={profile.tenant?.phone || ''} /></label>
          <label>Tenant email<input name="tenantEmail" type="email" defaultValue={profile.tenant?.email || ''} /></label>
          <label>Occupancy since<input name="tenantSince" defaultValue={profile.tenant?.since || ''} placeholder="e.g. 01 Apr 2026" /></label>
        </div>}
      </div>
      {error && <p className="form-error">{error}</p>}
      <div className="form-actions"><button type="button" className="button button-secondary" onClick={onClose}>Cancel</button><button type="submit" className="button button-primary">{resident ? 'Save resident' : 'Add resident'}</button></div>
    </form>
  </Modal>
}

function ResidentDetailsModal({ resident, profile, transactions, maintenanceLedger = {}, onSaveMaintenance, onClose, onRecord, onEdit, onViewReceipt }) {
  const residentTransactions = transactions.filter((transaction) => transaction.type === 'Income'
    && (transaction.residentId === resident.id || transaction.party?.endsWith(` · ${resident.unit}`)))
  const savedReceipts = residentTransactions
    .filter((transaction) => transaction.receiptNo && Array.isArray(transaction.chargeLines))
    .map((transaction) => {
      const [payerName, flatNo] = transaction.party.split(' · ')
      return { ...transaction, payerName: transaction.payerName || payerName, flatNo: transaction.flatNo || flatNo, total: transaction.amount }
    })
  const emptyLedgerRow = () => ({
    debitDate: '', debitParticular: '', debitAmount: '',
    creditDate: '', creditParticular: '', creditAmount: '',
    receiptDate: '', receiptNo: '', paymentMode: '', remark: '',
  })
  const savedLedgerRows = Array.isArray(maintenanceLedger) ? maintenanceLedger : []
  const [editingMaintenance, setEditingMaintenance] = useState(false)
  const [maintenanceDrafts, setMaintenanceDrafts] = useState([])
  const [maintenanceError, setMaintenanceError] = useState('')
  const outstanding = getMaintenanceBalance(resident)
  const startEditingMaintenance = () => {
    setMaintenanceDrafts(savedLedgerRows.length ? savedLedgerRows.map((row) => ({ ...emptyLedgerRow(), ...row })) : Array.from({ length: 12 }, emptyLedgerRow))
    setMaintenanceError('')
    setEditingMaintenance(true)
  }
  const updateMaintenanceDraft = (index, field, value) => {
    setMaintenanceDrafts((previous) => previous.map((row, rowIndex) => rowIndex === index ? { ...row, [field]: value } : row))
  }
  const saveMaintenanceDrafts = (event) => {
    event.preventDefault()
    const invalidEntry = maintenanceDrafts.some((entry) => (
      (entry.debitAmount !== '' && (!Number.isFinite(Number(entry.debitAmount)) || Number(entry.debitAmount) < 0))
      || (entry.creditAmount !== '' && (!Number.isFinite(Number(entry.creditAmount)) || Number(entry.creditAmount) < 0))
    ))
    if (invalidEntry) {
      setMaintenanceError('Amounts must be valid non-negative numbers.')
      return
    }
    const entries = maintenanceDrafts
      .filter((entry) => Object.values(entry).some((value) => String(value).trim()))
      .map((entry) => ({
        ...entry,
        debitAmount: entry.debitAmount === '' ? '' : Number(entry.debitAmount),
        creditAmount: entry.creditAmount === '' ? '' : Number(entry.creditAmount),
      }))
    onSaveMaintenance(entries)
    setEditingMaintenance(false)
    setMaintenanceDrafts([])
    setMaintenanceError('')
  }
  const cancelMaintenanceEdit = () => {
    setEditingMaintenance(false)
    setMaintenanceDrafts([])
    setMaintenanceError('')
  }

  const addMaintenanceRow = () => setMaintenanceDrafts((previous) => [...previous, emptyLedgerRow()])
  const totalsRows = editingMaintenance ? maintenanceDrafts : savedLedgerRows
  const debitTotal = totalsRows.reduce((sum, row) => sum + (Number(row.debitAmount) || 0), 0)
  const creditTotal = totalsRows.reduce((sum, row) => sum + (Number(row.creditAmount) || 0), 0)

  return <Modal title={`Flat account · ${resident.unit}`} onClose={onClose} wide>
    <div className="flat-account">
      <section className="account-summary">
        <div className="account-person"><div className="profile-avatar">{resident.name.split(' ').map((word) => word[0]).join('')}</div><div><span>OWNER ACCOUNT</span><h3>{resident.name}</h3><p>{resident.unit} · {profile.occupation}</p>{isLateFeeDue(resident) && <small className="late-fee-indicator">₹100 late fee due</small>}</div></div>
        <div className="account-balance"><span>Current outstanding</span><strong className={outstanding ? 'negative-text' : 'income-text'}>{formatMoney(outstanding)}</strong><button className="button button-secondary" onClick={onEdit}>Edit resident</button><button className="button button-primary" onClick={onRecord}><Icon name="plus" /> Record payment</button></div>
      </section>

      <section className="details-block">
        <div className="details-heading"><h3>Owner & flat details</h3><span>Personal and membership records</span></div>
        <div className="details-grid">
          <Detail label="Flat number" value={resident.unit} /><Detail label="Owner name" value={resident.name} />
          <Detail label="Co-owner name" value={profile.coOwner} /><Detail label="Co-owner phone" value={profile.coOwnerPhone} />
          <Detail label="Contact number" value={resident.phone} />
          <Detail label="Email address" value={profile.email} /><Detail label="Occupancy" value={profile.occupation} />
          <Detail label="Share certificate no." value={profile.shareCertificate} /><Detail label="Share numbers" value={profile.shareNumbers} />
        </div>
      </section>

      <section className="details-block tenant-block">
        <div className="details-heading"><h3>Tenant details</h3><span>{profile.tenant ? 'Current tenant on record' : 'No tenant recorded for this flat'}</span></div>
        {profile.tenant ? <div className="details-grid tenant-grid"><Detail label="Tenant name" value={profile.tenant.name} /><Detail label="Contact number" value={profile.tenant.phone} /><Detail label="Email address" value={profile.tenant.email} /><Detail label="Occupancy since" value={profile.tenant.since} /></div> : <div className="no-tenant"><Icon name="check" size={16} /> This flat is marked as self occupied. Add tenant details when the occupancy changes.</div>}
      </section>

      <section className="details-block receipt-history-block">
        <div className="details-heading"><h3>Saved receipts</h3><span>{savedReceipts.length} receipt{savedReceipts.length === 1 ? '' : 's'} for this flat</span></div>
        {savedReceipts.length ? <div className="receipt-history-list">{savedReceipts.map((receipt) => <div className="receipt-history-row" key={receipt.id}><div><strong>Receipt no. {receipt.receiptNo}</strong><span>{receipt.date} · {receipt.category}</span></div><strong className="income-text">{formatMoney(receipt.amount)}</strong><button className="small-button" onClick={() => onViewReceipt(receipt)}>View receipt</button></div>)}</div> : <div className="no-saved-receipts">Receipts generated for this flat will appear here.</div>}
      </section>

      <section className="account-ledger-section">
        <div className="ledger-title"><div><h3>Maintenance account ledger</h3><p>Add entries in the blank table; new rows can be added whenever needed.</p></div><div className="ledger-title-actions"><span className="ledger-flat">Flat {resident.unit}</span>{editingMaintenance ? <><button type="button" className="small-button" onClick={cancelMaintenanceEdit}>Cancel</button>{maintenanceDrafts.length > 0 && <button type="button" className="small-button" onClick={addMaintenanceRow}>Add row</button>}<button type="submit" form="maintenance-ledger-form" className="small-button ledger-save-button">Save changes</button></> : <button type="button" className="small-button" onClick={startEditingMaintenance}>Edit details</button>}</div></div>
        <form id="maintenance-ledger-form" onSubmit={saveMaintenanceDrafts}>
          <div className="account-table-wrap">
            <table className={`account-ledger${editingMaintenance ? ' editing' : ''}`}>
              <thead>
                <tr><th rowSpan="2">Sr.<br />no.</th><th colSpan="3">Debit</th><th colSpan="3">Credit</th><th colSpan="4">Payment details</th></tr>
                <tr><th>Date</th><th>Particular</th><th>Amount</th><th>Date</th><th>Particular</th><th>Amount</th><th>Receipt date</th><th>Receipt no.</th><th>Mode of payment</th><th>Remark, if any</th></tr>
              </thead>
              {editingMaintenance && <tbody>
                {maintenanceDrafts.map((row, index) => <tr key={index}>
                  <td>{index + 1}</td>
                  <td><input aria-label={`Row ${index + 1} debit date`} className="account-ledger-input" type="date" value={row.debitDate} onChange={(event) => updateMaintenanceDraft(index, 'debitDate', event.target.value)} /></td>
                  <td><input aria-label={`Row ${index + 1} debit particular`} className="account-ledger-input" list="maintenance-particular-options" value={row.debitParticular} onChange={(event) => updateMaintenanceDraft(index, 'debitParticular', event.target.value)} /></td>
                  <td><input aria-label={`Row ${index + 1} debit amount`} className="account-ledger-input account-ledger-amount" type="number" min="0" step="1" value={row.debitAmount} onChange={(event) => updateMaintenanceDraft(index, 'debitAmount', event.target.value)} /></td>
                  <td><input aria-label={`Row ${index + 1} credit date`} className="account-ledger-input" type="date" value={row.creditDate} onChange={(event) => updateMaintenanceDraft(index, 'creditDate', event.target.value)} /></td>
                  <td><input aria-label={`Row ${index + 1} credit particular`} className="account-ledger-input" list="maintenance-particular-options" value={row.creditParticular} onChange={(event) => updateMaintenanceDraft(index, 'creditParticular', event.target.value)} /></td>
                  <td><input aria-label={`Row ${index + 1} credit amount`} className="account-ledger-input account-ledger-amount" type="number" min="0" step="1" value={row.creditAmount} onChange={(event) => updateMaintenanceDraft(index, 'creditAmount', event.target.value)} /></td>
                  <td><input aria-label={`Row ${index + 1} receipt date`} className="account-ledger-input" type="date" value={row.receiptDate} onChange={(event) => updateMaintenanceDraft(index, 'receiptDate', event.target.value)} /></td>
                  <td><input aria-label={`Row ${index + 1} receipt number`} className="account-ledger-input" value={row.receiptNo} onChange={(event) => updateMaintenanceDraft(index, 'receiptNo', event.target.value)} /></td>
                  <td><input aria-label={`Row ${index + 1} payment mode`} className="account-ledger-input" value={row.paymentMode} onChange={(event) => updateMaintenanceDraft(index, 'paymentMode', event.target.value)} /></td>
                  <td><input aria-label={`Row ${index + 1} remark`} className="account-ledger-input" value={row.remark} onChange={(event) => updateMaintenanceDraft(index, 'remark', event.target.value)} /></td>
                </tr>)}
              </tbody>}
              {!editingMaintenance && savedLedgerRows.length > 0 && <tbody>
                {savedLedgerRows.map((row, index) => <tr key={index}>
                  <td>{index + 1}</td><td>{row.debitDate ? formatMaintenanceDate(row.debitDate) : ''}</td><td>{row.debitParticular}</td><td>{row.debitAmount === '' ? '' : formatMoney(row.debitAmount)}</td>
                  <td>{row.creditDate ? formatMaintenanceDate(row.creditDate) : ''}</td><td>{row.creditParticular}</td><td>{row.creditAmount === '' ? '' : formatMoney(row.creditAmount)}</td>
                  <td>{row.receiptDate ? formatMaintenanceDate(row.receiptDate) : ''}</td><td>{row.receiptNo}</td><td>{row.paymentMode}</td><td>{row.remark}</td>
                </tr>)}
              </tbody>}
              <tfoot><tr>
                <td colSpan="3">Total debit</td><td className="debit-value">{formatMoney(debitTotal)}</td>
                <td colSpan="2">Total credit</td><td className="credit-value">{formatMoney(creditTotal)}</td>
                <td colSpan="3">Grand total</td><td>{formatMoney(debitTotal + creditTotal)}</td>
              </tr></tfoot>
            </table>
          </div>
          <datalist id="maintenance-particular-options">
            {receiptChargeHeads.map((head) => <option key={head} value={head} />)}
          </datalist>
          {maintenanceError && <p className="form-error maintenance-ledger-error" role="alert">{maintenanceError}</p>}
        </form>
      </section>
    </div>
  </Modal>
}

function Detail({ label, value }) {
  return <div className="detail-item"><span>{label}</span><strong>{value}</strong></div>
}

function TransactionRows({ transactions }) {
  return <div className="transaction-list">{transactions.map((item) => <div className="transaction-row" key={item.id}><div className={`transaction-icon ${item.type === 'Income' ? 'income' : 'expense'}`}><Icon name={item.type === 'Income' ? 'wallet' : 'expenses'} /></div><div className="transaction-main"><strong>{item.party}</strong><span>{item.category} · {item.date}</span></div><div className="transaction-mode">{item.mode}</div><strong className={item.type === 'Income' ? 'amount income-text' : 'amount expense-text'}>{item.type === 'Income' ? '+' : '−'}{formatMoney(Math.abs(item.amount))}</strong></div>)}</div>
}

function ReceiptPaper({ receipt, chargeState, onToggleCharge, onPrint }) {
  const chargeLines = receipt.chargeLines || []
  const total = receipt.total ?? receipt.amount ?? chargeLines.reduce((sum, line) => sum + line.amount, 0)
  const dateValue = receipt.dateISO || receipt.date || ''
  const displayDate = /^\d{4}-\d{2}-\d{2}$/.test(dateValue) ? formatReceiptDate(dateValue) : dateValue
  const chequeDate = /^\d{4}-\d{2}-\d{2}$/.test(receipt.chequeDate || '') ? formatReceiptDate(receipt.chequeDate) : receipt.chequeDate

  return <section className="receipt-paper" aria-label="Receipt preview">
    <img className="receipt-logo" src={societyLogoData} alt="Ujjwal Terraces society logo" />
    <div className="receipt-brand">
      <strong>UJJWAL TERRACES ‘H’</strong>
      <span>CO-OPERATIVE HOUSING SOCIETY LTD.</span>
      <small>S. No. 19, Hissa No. 6+2+7/1+2+3 B, S. No. 18, Hissa No. 2/1+18/3, Dhayari, Pune – 411 041.<br />PNA / PNA / (4) / HSG / (T.C.) / B818 / 2007-08 DL. 31/10/2007</small>
    </div>
    <h2>RECEIPT</h2>
    <div className="receipt-id"><span>Receipt No. <strong>{receipt.receiptNo}</strong></span><span>Date: <strong>{displayDate}</strong></span></div>
    <p className="receipt-line">Received from Shri / Smt. <strong>{receipt.payerName || '________________'}</strong></p>
    <p className="receipt-context">towards amount due as per details shown here in respect of Flat / Shop No. <strong>{receipt.flatNo || '____'}</strong> in the Society’s Building, subject to usual conditions on tenancy for the month of <strong>{formatReceiptMonth(receipt.billingMonth)}</strong>.</p>
    <p className="receipt-contact">Contact: {receipt.contactNo || '—'} {receipt.email ? ` · ${receipt.email}` : ''}</p>
    <table className="receipt-preview-table"><thead><tr><th>Particulars</th><th>Rs.</th><th>Ps.</th></tr></thead><tbody>{receiptChargeHeads.map((head) => {
      const line = chargeLines.find((item) => item.name === head)
      const selected = chargeState ? chargeState[head].selected : Boolean(line)
      return <tr key={head}><td>{onToggleCharge ? <button type="button" className={`receipt-tick-toggle${selected ? ' selected' : ''}`} aria-label={`${selected ? 'Unmark' : 'Mark'} ${head}`} aria-pressed={selected} onClick={() => onToggleCharge(head)}>{selected ? '✓' : ''}</button> : <span className={`receipt-tick-toggle${selected ? ' selected' : ''}`} aria-hidden="true">{selected ? '✓' : ''}</span>}{head}</td><td>{line?.amount ? line.amount.toLocaleString('en-IN') : ''}</td><td>{line ? '00' : ''}</td></tr>
    })}</tbody><tfoot><tr><td>TOTAL</td><td>{total.toLocaleString('en-IN')}</td><td>00</td></tr></tfoot></table>
    <div className="receipt-mode-line"><span>{receipt.mode === 'Cash' ? '☑' : '☐'} Cash</span><span>{receipt.mode === 'Cheque' ? '☑' : '☐'} Cheque</span><span>{receipt.mode === 'Bank transfer' ? '☑' : '☐'} Bank transfer</span><span>{receipt.mode === 'UPI' ? '☑' : '☐'} UPI</span>{receipt.mode === 'Cheque' && <span>Cheque no. {receipt.chequeNo || '—'} · {chequeDate || '—'}</span>}</div>
    <p className="receipt-note">{receipt.remark || 'Subject to realisation of cheque.'}</p><div className="receipt-signature">For UJJWAL TERRACES ‘H’ CO-OPERATIVE HOUSING SOCIETY LTD.<br /><span>Authorised signatory</span></div>
    <button type="button" className="button button-secondary print-receipt" onClick={onPrint}><Icon name="download" /> Print receipt</button>
  </section>
}

function SavedReceiptModal({ receipt, onClose }) {
  return <Modal title={`Saved receipt · ${receipt.receiptNo}`} onClose={onClose} wide>
    <div className="saved-receipt-preview"><ReceiptPaper receipt={receipt} onPrint={() => window.print()} /></div>
  </Modal>
}

function ReceiptBook({ transactions, hasResidents, onRecord }) {
  const receipts = transactions.filter((item) => item.type === 'Income')
  const total = receipts.reduce((sum, item) => sum + item.amount, 0)
  return <><section className="page-heading"><div><p className="eyebrow">MAINTENANCE COLLECTIONS</p><h1>Receipt book</h1><p className="subheading">Every generated receipt and money received.</p></div><div className="heading-actions"><button className="button button-secondary" onClick={() => window.print()}><Icon name="download" /> Print book</button><button className="button button-primary" onClick={onRecord}><Icon name="plus" /> Generate receipt</button></div></section><section className="expense-overview receipt-overview"><div><span>Receipts this month</span><strong>{receipts.length}</strong></div><div><span>Total collected</span><strong className="income-text">{formatMoney(total)}</strong></div><div><span>Next receipt no.</span><strong>{nextReceiptNumber(transactions)}</strong></div></section><section className="panel ledger-panel"><div className="ledger-summary"><span>Showing {receipts.length} payment receipts</span><span>December 2026 <Icon name="calendar" /></span></div><div className="responsive-table"><table className="receipt-book-table"><thead><tr><th>Receipt no.</th><th>Date</th><th>Received from</th><th>Flat</th><th>Particulars</th><th>Mode</th><th>Amount</th></tr></thead><tbody>{receipts.map((receipt) => { const [payer, flat] = receipt.party.split(' · '); return <tr key={receipt.id}><td><strong>{receipt.receiptNo || '—'}</strong></td><td>{receipt.date}</td><td>{payer}</td><td>{flat || '—'}</td><td>{receipt.category}</td><td>{receipt.mode}</td><td className="positive">{formatMoney(receipt.amount)}</td></tr> })}</tbody></table></div>{!receipts.length && <div className="empty-state">{hasResidents ? 'No receipts yet. Generate a receipt to add the first entry.' : 'Add a resident before generating a receipt. Open Residents to add one.'}</div>}</section></>
}

function Expenses({ transactions, onExpense }) {
  const expenses = transactions.filter((item) => item.type === 'Expense')
  const total = expenses.reduce((sum, item) => sum + Math.abs(item.amount), 0)
  const [book, setBook] = useState('cash')
  const cashCredits = transactions.filter((item) => item.type === 'Income' && item.mode === 'Cash')
  const cashDebits = expenses.filter((item) => item.mode === 'Cash')
  const chequeDebits = expenses.filter((item) => item.mode === 'Cheque')
  return <><section className="page-heading"><div><p className="eyebrow">COST MANAGEMENT</p><h1>Expenditure</h1><p className="subheading">Maintain separate cash and cheque books with balances and totals.</p></div><button className="button button-primary" onClick={onExpense}><Icon name="plus" /> Add expenditure</button></section><section className="expense-overview"><div><span>Total expenditure this month</span><strong>{formatMoney(total)}</strong></div><div><span>Cash entries</span><strong>{cashCredits.length + cashDebits.length}</strong></div><div><span>Cheque payments</span><strong>{chequeDebits.length}</strong></div></section><section className="panel accounting-book"><div className="book-header"><div><h2>{book === 'cash' ? 'Cash book' : 'Cheque issue details'}</h2><p>{book === 'cash' ? 'Cash credit and debit details · Apr 2026 to Mar 2027' : 'Cheque payments issued · Apr 2026 to Mar 2027'}</p></div><div className="book-switcher"><button className={book === 'cash' ? 'active' : ''} onClick={() => setBook('cash')}>Cash book</button><button className={book === 'cheque' ? 'active' : ''} onClick={() => setBook('cheque')}>Cheque book</button></div></div>{book === 'cash' ? <CashBook credits={cashCredits} debits={cashDebits} /> : <ChequeBook cheques={chequeDebits} />}</section></>
}

function CashBook({ credits, debits }) {
  const rows = Array.from({ length: Math.max(3, credits.length, debits.length) }, (_, index) => ({ credit: credits[index], debit: debits[index] }))
  const creditTotal = credits.reduce((sum, item) => sum + item.amount, 0)
  const debitTotal = debits.reduce((sum, item) => sum + Math.abs(item.amount), 0)
  const closingBalance = creditTotal - debitTotal
  return <div className="account-book-wrap"><table className="account-book cash-book"><colgroup><col className="cash-col-no" /><col className="cash-col-date" /><col className="cash-col-particulars" /><col className="cash-col-amount" /><col className="cash-col-date" /><col className="cash-col-voucher" /><col className="cash-col-particulars" /><col className="cash-col-amount" /><col className="cash-col-remark" /></colgroup><thead><tr><th rowSpan="2">Sr. no.</th><th colSpan="3">Cash credit details</th><th colSpan="4">Cash debit details</th><th rowSpan="2">Remark</th></tr><tr><th>Date</th><th>Particulars</th><th>Amount</th><th>Date</th><th>Debit voucher no.</th><th>Particulars</th><th>Amount</th></tr></thead><tbody>{rows.map(({ credit, debit }, index) => <tr key={index}><td>{index + 1}</td><td>{credit?.date || ''}</td><td className="book-particulars">{credit?.party || ''}</td><td className="credit-value book-amount">{credit ? formatMoney(credit.amount) : ''}</td><td>{debit?.date || ''}</td><td>{debit ? `CV-${String(index + 1).padStart(4, '0')}` : ''}</td><td className="book-particulars">{debit?.party || ''}</td><td className="debit-value book-amount">{debit ? formatMoney(Math.abs(debit.amount)) : ''}</td><td className="book-particulars">{credit ? 'Cash received' : debit ? debit.category : ''}</td></tr>)}</tbody><tfoot><tr><td colSpan="2">Total cash credit</td><td colSpan="2" className="credit-value book-amount">{formatMoney(creditTotal)}</td><td colSpan="3">Total cash debit</td><td className="debit-value book-amount">{formatMoney(debitTotal)}</td><td /></tr><tr className="closing-row"><td colSpan="7">Closing cash balance</td><td className={closingBalance < 0 ? 'negative-text' : 'credit-value'}>{formatMoney(closingBalance)}</td><td>Carried forward</td></tr></tfoot></table>{!credits.length && !debits.length && <p className="book-empty">No cash entries yet. Add an expense or payment with “Cash” as its payment mode to fill this book.</p>}</div>
}

function ChequeBook({ cheques }) {
  const total = cheques.reduce((sum, item) => sum + Math.abs(item.amount), 0)
  return <div className="account-book-wrap"><table className="account-book cheque-book"><colgroup><col className="cheque-col-no" /><col className="cheque-col-date" /><col className="cheque-col-cheque" /><col className="cheque-col-payee" /><col className="cheque-col-amount" /><col className="cheque-col-invoice" /><col className="cheque-col-reason" /></colgroup><thead><tr><th>Sr. no.</th><th>Date</th><th>Cheque no.</th><th>Name of payee</th><th>Amount</th><th>Invoice no.</th><th>Reason</th></tr></thead><tbody>{cheques.length ? cheques.map((cheque, index) => <tr key={cheque.id}><td>{index + 1}</td><td>{cheque.date}</td><td>CH-{String(368701 + index).padStart(6, '0')}</td><td className="book-particulars">{cheque.party}</td><td className="debit-value book-amount">{formatMoney(Math.abs(cheque.amount))}</td><td>—</td><td className="book-particulars">{cheque.category} expenditure</td></tr>) : <tr className="blank-book-row"><td>1</td><td /><td /><td /><td /><td /><td /></tr>}</tbody><tfoot><tr><td colSpan="4">Total cheque payments</td><td className="debit-value book-amount">{formatMoney(total)}</td><td colSpan="2" /></tr></tfoot></table>{!cheques.length && <p className="book-empty">No cheque payments yet. Choose “Cheque” while recording an expenditure to create a cheque-book entry.</p>}</div>
}

function Letterhead({ fields, onUpdateField }) {
  const updateField = (field, value) => onUpdateField(field, value)

  const download = () => {
    const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[character])
    const body = fields.body.split(/\r?\n/).map((line) => `<p>${escapeHtml(line) || '&nbsp;'}</p>`).join('')
    const formattedDate = fields.date ? new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(`${fields.date}T12:00:00`)) : ''
    const documentHtml = `<!doctype html><html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>Society Letterhead</title><style>@page{size:A4;margin:0}body{margin:0;font-family:Arial,sans-serif;color:#111}.page{width:210mm;min-height:297mm;box-sizing:border-box;padding:12mm 10mm 20mm;position:relative;overflow:hidden}.top{height:8mm;margin:-12mm -10mm 8mm;background:linear-gradient(167deg,#4b4bf4 0 19%,#ffbf00 19% 76%,#fff 76%);border-bottom:3px solid #c59d7e}.head{display:flex;align-items:center;justify-content:center;min-height:25mm;border-bottom:2px solid #ffca17;color:#3620ae}.mark{position:absolute;top:15mm;left:18mm;width:28mm;height:22mm;color:#172fc6;font-size:21pt;font-weight:bold;text-align:center}.title{text-align:center;font-size:15pt;font-weight:500}.ref{display:flex;justify-content:space-between;margin:5mm 11mm;font-size:12pt}.writing{position:relative;z-index:1;min-height:177mm;padding:4mm 10mm;font-size:12pt;line-height:1.55}.writing p{margin:0 0 4mm}.bottom{position:absolute;left:4mm;right:4mm;bottom:40mm;padding:2mm 5mm;background:#ffbf00;border:2px solid #172fc6;border-radius:4mm;text-align:center;font-size:11pt;font-weight:bold;line-height:1.5}.watermark{position:absolute;right:-65mm;bottom:-76mm;width:175mm;height:175mm;border:3mm solid #2299e9;border-radius:50%;box-shadow:0 0 0 4mm #eee}.house{position:absolute;right:13mm;bottom:15mm;width:80mm;height:65mm;opacity:.12}.address{display:block}</style></head><body><main class="page"><div class="top"></div><div class="head"><div class="mark">⌂<br>UTH</div><div class="title">${escapeHtml(fields.societyName)}</div></div><div class="ref"><span>Ref. No: - ${escapeHtml(fields.reference)}</span><span>Date: - ${escapeHtml(formattedDate)}</span></div><section class="writing">${body}</section><div class="watermark"></div><svg class="house" viewBox="0 0 200 160" aria-hidden="true"><path d="M15 75 100 8l85 67M35 67v82h130V67M83 149v-48h34v48M132 91h16v16h-16zM132 115h16v16h-16z" fill="none" stroke="#111" stroke-width="8"/></svg><footer class="bottom"><span class="address">${escapeHtml(fields.address)}</span>${escapeHtml(fields.registration)}</footer></main></body></html>`
    const wordDocumentHtml = documentHtml
      .replace('<div class="mark">⌂<br>UTH</div>', `<img class="mark" src="${societyLogoData}" alt="Society logo">`)
      .replace('<div class="title">', '<div class="title" style="width:142mm;margin-left:48mm;box-sizing:border-box;font-size:13pt">')
    const blob = new Blob([wordDocumentHtml], { type: 'application/msword;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'Ujjwal-Terraces-Letterhead.doc'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return <>
    <section className="page-heading">
      <div><p className="eyebrow">SOCIETY DOCUMENTS</p><h1>Official letterhead</h1><p className="subheading">Edit the official society details and draft your correspondence.</p></div>
      <div className="heading-actions"><button className="button button-secondary" onClick={() => window.print()}><Icon name="download" /> Print</button><button className="button button-primary" onClick={download}><Icon name="download" /> Download editable .doc</button></div>
    </section>
    <section className="letterhead-workspace">
      <article className="letterhead-document" aria-label="Editable society letterhead">
        <div className="letterhead-top-stripe" />
        <header className="letterhead-document-header">
          <img className="letterhead-logo" src={societyLogoData} alt="Ujjwal Terraces society logo" />
          <textarea aria-label="Society name" rows="3" value={fields.societyName} onChange={(event) => updateField('societyName', event.target.value)} />
        </header>
        <div className="letterhead-reference">
          <label>Ref. No: - <input aria-label="Reference number" value={fields.reference} onChange={(event) => updateField('reference', event.target.value)} /></label>
          <label>Date: - <input aria-label="Letter date" type="date" value={fields.date} onChange={(event) => updateField('date', event.target.value)} /></label>
        </div>
        <textarea className="letterhead-body" aria-label="Letter body" placeholder="Type your letter here..." value={fields.body} onChange={(event) => updateField('body', event.target.value)} />
        <div className="letterhead-watermark" aria-hidden="true"><div className="watermark-house"><i /><b /><span /></div></div>
        <footer className="letterhead-address">
          <input aria-label="Society address" value={fields.address} onChange={(event) => updateField('address', event.target.value)} />
          <input aria-label="Society registration details" value={fields.registration} onChange={(event) => updateField('registration', event.target.value)} />
        </footer>
      </article>
      <aside className="letterhead-controls">
        <div className="document-icon"><Icon name="letterhead" size={32} /></div>
        <h2>Letterhead template</h2>
        <p>Changes are saved automatically on this device. Download the completed letter as an editable Word document or print it on A4 paper.</p>
        <label>Society name<input value={fields.societyName} onChange={(event) => updateField('societyName', event.target.value)} /></label>
        <label>Reference number<input value={fields.reference} onChange={(event) => updateField('reference', event.target.value)} placeholder="Enter reference number" /></label>
        <label>Date<input type="date" value={fields.date} onChange={(event) => updateField('date', event.target.value)} /></label>
        <label>Address<input value={fields.address} onChange={(event) => updateField('address', event.target.value)} /></label>
        <label>Registration details<input value={fields.registration} onChange={(event) => updateField('registration', event.target.value)} /></label>
      </aside>
    </section>
  </>
}

function VoucherBook({ transactions, onExpense, onView }) {
  const vouchers = transactions.filter((item) => item.type === 'Expense')
  const total = vouchers.reduce((sum, item) => sum + Math.abs(item.amount), 0)
  return <><section className="page-heading"><div><p className="eyebrow">PAYMENT VOUCHERS</p><h1>Voucher book</h1><p className="subheading">A numbered record of all authorised expenditure payments.</p></div><div className="heading-actions"><button className="button button-secondary" onClick={() => window.print()}><Icon name="download" /> Print book</button><button className="button button-primary" onClick={onExpense}><Icon name="plus" /> Create voucher</button></div></section><section className="expense-overview"><div><span>Vouchers recorded</span><strong>{vouchers.length}</strong></div><div><span>Total voucher value</span><strong className="expense-text">{formatMoney(total)}</strong></div><div><span>Next voucher number</span><strong>{formatVoucherNumber(nextVoucherNumber(transactions))}</strong></div></section><section className="panel ledger-panel"><div className="ledger-summary"><span>Showing {vouchers.length} expense vouchers</span><span>All vouchers <Icon name="calendar" /></span></div><div className="responsive-table"><table className="voucher-book-table"><thead><tr><th>Voucher no.</th><th>Date</th><th>Being paid to</th><th>Account head</th><th>Payment mode</th><th>Amount</th><th /></tr></thead><tbody>{vouchers.map((voucher) => <tr key={voucher.id}><td><strong>{voucher.voucherNo || '—'}</strong></td><td>{voucher.date}</td><td>{voucher.party}</td><td>{voucher.category}</td><td>{voucher.mode}</td><td className="negative-text">{formatMoney(Math.abs(voucher.amount))}</td><td><button className="small-button" onClick={() => onView(voucher)}>View voucher</button></td></tr>)}</tbody></table></div>{!vouchers.length && <div className="empty-state">No vouchers yet. Create a debit voucher to record an expenditure.</div>}</section></>
}

function VoucherPaper({ voucher, onPrint }) {
  const amount = Math.abs(Number(voucher.amount) || 0)
  const rupees = Math.floor(amount)
  const paise = Math.round((amount - rupees) * 100)

  return <section className="voucher-paper" aria-label="Debit voucher">
    <header className="voucher-header">
      <img src={societyLogoData} alt="" />
      <div className="voucher-society"><strong>UJJWAL TERRACES ‘H’</strong><span>CO-OPERATIVE HOUSING SOCIETY LTD.</span><small>S. No. 19, Hissa No. 6+2+7/1+2+3 B, S. No. Hissa No. 2/1+18/3, Dhayari, Pune – 411 041.<br />Reg. No. PNA/PNA/(4)/HSG/(T.C)/8818/2007-08 Dt. 31-10-2007</small></div>
      <h2>DEBIT VOUCHER</h2>
    </header>
    <div className="voucher-meta"><span>Voucher No. <strong>{voucher.voucherNo || '—'}</strong></span><span>Date: <strong>{formatVoucherDate(voucher.dateISO || voucher.date)}</strong></span></div>
    <table className="voucher-details-table">
      <thead><tr><th>PARTICULARS</th><th>Rs.</th><th>Ps.</th></tr></thead>
      <tbody>
        <tr className="voucher-paid-row"><td><strong>Being Paid To:</strong><span>{voucher.party || ' '}</span></td><td colSpan="2" /></tr>
        <tr className="voucher-account-row"><td><strong>Account Head:</strong><span>{voucher.category || ' '}</span></td><td colSpan="2" /></tr>
        <tr className="voucher-particulars-row"><td><strong>Particulars</strong><span>{voucher.particulars || voucher.category || ' '}</span></td><td>{rupees.toLocaleString('en-IN')}</td><td>{String(paise).padStart(2, '0')}</td></tr>
        <tr className="voucher-words-row"><td colSpan="3"><strong>In Words (Rupees):</strong> {amountInWords(amount)}</td></tr>
        <tr className="voucher-mode-row"><td colSpan="3"><strong>{voucher.mode === 'Cheque' ? 'Cash / Cheque No.' : voucher.mode === 'Bank transfer' ? 'Bank Details:' : 'Cash / Cheque No.'}</strong> {voucher.mode === 'Cheque' ? (voucher.chequeNo || '________________') : voucher.mode === 'Bank transfer' ? (voucher.bankDetails || '________________') : 'Cash'} <span><strong>Bank:</strong> {voucher.mode === 'Cheque' ? (voucher.bankDetails || '________________') : '________________'}</span></td></tr>
        <tr className="voucher-total-row"><td><strong>Total</strong></td><td><strong>{rupees.toLocaleString('en-IN')}</strong></td><td><strong>{String(paise).padStart(2, '0')}</strong></td></tr>
      </tbody>
    </table>
    <footer className="voucher-signatures">{['Chairman', 'Secretary', 'Treasurer', 'Receiver’s Signature'].map((role) => <div key={role}><span /><strong>{role}</strong></div>)}</footer>
    <button type="button" className="button button-secondary print-voucher" onClick={onPrint}><Icon name="download" /> Print voucher</button>
  </section>
}

function VoucherEditor({ transactions, onClose, onSave }) {
  const [voucher, setVoucher] = useState({
    voucherNo: formatVoucherNumber(nextVoucherNumber(transactions)),
    date: dateInputValue(),
    paidTo: '',
    accountHead: '',
    particulars: '',
    amount: '',
    mode: 'Cash',
    chequeNo: '',
    bankDetails: '',
  })
  const update = (field, value) => setVoucher((previous) => ({ ...previous, [field]: value }))
  const save = (event) => {
    event.preventDefault()
    onSave({ ...voucher, amount: Number(voucher.amount) })
  }

  return <Modal title={`Create debit voucher · ${voucher.voucherNo}`} onClose={onClose} wide>
    <div className="receipt-editor voucher-editor">
      <form className="receipt-form" onSubmit={save}>
        <div className="receipt-form-heading"><h3>Voucher details</h3><p>Fill in the payment information; the voucher preview updates as you type.</p></div>
        <div className="receipt-fields"><label>Voucher number<input value={voucher.voucherNo} readOnly /></label><label>Date<input type="date" value={voucher.date} onChange={(event) => update('date', event.target.value)} required /></label></div>
        <label>Being paid to<input value={voucher.paidTo} onChange={(event) => update('paidTo', event.target.value)} placeholder="Payee or vendor name" required /></label>
        <label>Account head<input value={voucher.accountHead} onChange={(event) => update('accountHead', event.target.value)} placeholder="e.g. Repairs & maintenance" required /></label>
        <label>Particulars<textarea value={voucher.particulars} onChange={(event) => update('particulars', event.target.value)} placeholder="Describe the expense" rows="3" required /></label>
        <div className="receipt-fields"><label>Amount (₹)<input type="number" min="0.01" step="0.01" value={voucher.amount} onChange={(event) => update('amount', event.target.value)} placeholder="0.00" required /></label><label>Payment mode<select value={voucher.mode} onChange={(event) => update('mode', event.target.value)}><option>Cash</option><option>Cheque</option><option>Bank transfer</option></select></label></div>
        {voucher.mode === 'Cheque' && <div className="receipt-fields"><label>Cheque number<input value={voucher.chequeNo} onChange={(event) => update('chequeNo', event.target.value)} /></label><label>Bank<input value={voucher.bankDetails} onChange={(event) => update('bankDetails', event.target.value)} placeholder="Bank name / branch" /></label></div>}
        {voucher.mode === 'Bank transfer' && <label>Bank / transfer details<input value={voucher.bankDetails} onChange={(event) => update('bankDetails', event.target.value)} placeholder="Bank, transaction reference, etc." /></label>}
        <div className="voucher-words-preview"><span>Amount in words</span><strong>{amountInWords(voucher.amount)}</strong></div>
        <div className="form-actions"><button type="button" className="button button-secondary" onClick={onClose}>Cancel</button><button type="submit" className="button button-primary">Save voucher</button></div>
      </form>
      <VoucherPaper voucher={{ ...voucher, party: voucher.paidTo, category: voucher.accountHead }} onPrint={() => window.print()} />
    </div>
  </Modal>
}

function VoucherPreviewModal({ voucher, onClose }) {
  return <Modal title={`Saved voucher · ${voucher.voucherNo}`} onClose={onClose} wide>
    <div className="saved-voucher-preview"><VoucherPaper voucher={voucher} onPrint={() => window.print()} /></div>
  </Modal>
}

function ReceiptEditor({ resident, residents, residentProfiles, transactions, onClose, onSave }) {
  const initialResident = resident || residents[0]
  const initialProfile = residentProfiles[initialResident.id] || emptyResidentProfile
  const [residentId, setResidentId] = useState(initialResident.id)
  const [payerName, setPayerName] = useState(initialResident.name)
  const [flatNo, setFlatNo] = useState(initialResident.unit)
  const [contactNo, setContactNo] = useState(initialResident.phone)
  const [email, setEmail] = useState(initialProfile.email)
  const [date, setDate] = useState(dateInputValue())
  const [billingMonth, setBillingMonth] = useState(dateInputValue().slice(0, 7))
  const [mode, setMode] = useState('Cash')
  const [chequeNo, setChequeNo] = useState('')
  const [chequeDate, setChequeDate] = useState(dateInputValue())
  const [remark, setRemark] = useState('')
  const [error, setError] = useState('')
  const [chargeState, setChargeState] = useState(() => getReceiptChargeState(initialResident))
  const selectedResident = residents.find((item) => item.id === Number(residentId)) || initialResident
  const receiptNo = nextReceiptNumber(transactions)
  const chargeLines = receiptChargeHeads.filter((head) => chargeState[head]?.selected).map((head) => ({ name: head, amount: Number(chargeState[head].amount) || 0 }))
  const total = chargeLines.reduce((sum, line) => sum + line.amount, 0)

  const chooseResident = (value) => {
    const nextResident = residents.find((item) => item.id === Number(value))
    const profile = residentProfiles[nextResident.id] || emptyResidentProfile
    setResidentId(nextResident.id)
    setPayerName(nextResident.name)
    setFlatNo(nextResident.unit)
    setContactNo(nextResident.phone)
    setEmail(profile.email)
    setChargeState(getReceiptChargeState(nextResident))
  }

  const toggleCharge = (head) => setChargeState((current) => ({ ...current, [head]: { ...current[head], selected: !current[head].selected } }))
  const changeChargeAmount = (head, value) => setChargeState((current) => ({ ...current, [head]: { ...current[head], amount: value } }))
  const save = (event) => {
    event.preventDefault()
    if (total <= 0) { setError('Select at least one charge and enter an amount greater than zero.'); return }
    onSave({ residentId: Number(residentId), payerName, flatNo, contactNo, email, date, billingMonth, mode, chequeNo, chequeDate, chargeLines, total, remark, receiptNo })
  }

  return <Modal title={`Generate receipt · ${receiptNo}`} onClose={onClose} wide>
    <div className="receipt-editor">
      <form className="receipt-form" onSubmit={save}>
        <div className="receipt-form-heading"><h3>Receipt details</h3><p>All fields remain editable before you save the receipt.</p></div>
        <label>Resident / owner<select value={residentId} onChange={(event) => chooseResident(event.target.value)}>{residents.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.unit}</option>)}</select></label>
        <div className="receipt-fields"><label>Received from<input value={payerName} onChange={(event) => setPayerName(event.target.value)} required /></label><label>Flat / shop no.<input value={flatNo} onChange={(event) => setFlatNo(event.target.value)} required /></label><label>Contact number<input value={contactNo} onChange={(event) => setContactNo(event.target.value)} /></label><label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label></div>
        <div className="receipt-fields"><label>Receipt number<input value={receiptNo} readOnly /></label><label>Receipt date<input type="date" value={date} onChange={(event) => setDate(event.target.value)} required /></label></div>
        <label>Maintenance month<input type="month" value={billingMonth} onChange={(event) => setBillingMonth(event.target.value)} required /></label>
        <fieldset className="charges-fieldset"><legend>Tick applicable particulars and enter the amount</legend><div className="charge-list">{receiptChargeHeads.map((head) => <div className={chargeState[head].selected ? 'charge-row checked' : 'charge-row'} key={head}><label><input type="checkbox" checked={chargeState[head].selected} onChange={() => toggleCharge(head)} /><span>{head}</span></label><input aria-label={`${head} amount`} type="number" min="0" step="1" value={chargeState[head].amount} disabled={!chargeState[head].selected} onChange={(event) => changeChargeAmount(head, event.target.value)} placeholder="₹ 0" /></div>)}</div></fieldset>
        <fieldset className="payment-fieldset"><legend>Payment mode</legend><div className="payment-options">{['Cash', 'Cheque', 'Bank transfer', 'UPI'].map((option) => <label key={option} className={mode === option ? 'active' : ''}><input type="radio" name="receipt-mode" value={option} checked={mode === option} onChange={(event) => setMode(event.target.value)} />{option}</label>)}</div>{mode === 'Cheque' && <div className="receipt-fields cheque-fields"><label>Cheque number<input value={chequeNo} onChange={(event) => setChequeNo(event.target.value)} placeholder="Cheque number" /></label><label>Cheque date<input type="date" value={chequeDate} onChange={(event) => setChequeDate(event.target.value)} /></label></div>}</fieldset>
        <label>Remark / other details<textarea value={remark} onChange={(event) => setRemark(event.target.value)} placeholder="Optional note to appear on the receipt" rows="2" /></label>
        {error && <p className="form-error">{error}</p>}
        <div className="receipt-form-total"><span>Total receipt amount</span><strong>{formatMoney(total)}</strong></div>
        <p className="receipt-form-heading">Saving prepares a WhatsApp message for the contact number above. Review it and tap Send in WhatsApp.</p>
        <div className="form-actions"><button type="button" className="button button-secondary" onClick={onClose}>Cancel</button><button type="submit" className="button button-primary">Save &amp; share on WhatsApp</button></div>
      </form>
      <ReceiptPaper receipt={{ receiptNo, dateISO: date, payerName, flatNo, contactNo, email, billingMonth, chargeLines, total, mode, chequeNo, chequeDate, remark }} chargeState={chargeState} onToggleCharge={toggleCharge} onPrint={() => window.print()} />
    </div>
  </Modal>
}

export default App
