import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'dist')
const DB_FILE = path.join(ROOT, 'data', 'db.json')
const PORT = +process.env.PORT || 5173
const HOST = process.env.HOST || '127.0.0.1'
const MAX_BODY = 8 * 1024 * 1024
const EMPTY = () => ({ games: [], movies: [], series: [], music: [], books: [] })

fs.mkdirSync(path.dirname(DB_FILE), { recursive: true })
let db = { users: {}, sessions: {} }
try { db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) } catch { /* primera ejecución */ }
db.users ||= {}; db.sessions ||= {}

let writing = false, dirty = false
function persist() {
  dirty = true
  if (writing) return
  writing = true
  setTimeout(() => {
    dirty = false
    const tmp = DB_FILE + '.tmp'
    fs.writeFile(tmp, JSON.stringify(db), err => {
      if (!err) fs.rename(tmp, DB_FILE, () => { writing = false; if (dirty) persist() })
      else writing = false
    })
  }, 200)
}

const hash = (pass, salt) => crypto.scryptSync(pass, salt, 64).toString('hex')
function makeUser(name, pass, data) {
  const salt = crypto.randomBytes(16).toString('hex')
  return { name, salt, hash: hash(pass, salt), data, tiers: {}, friends: [] }
}
const checkPass = (u, pass) => {
  const a = Buffer.from(hash(pass, u.salt), 'hex'), b = Buffer.from(u.hash, 'hex')
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}
// Cuenta inicial; sus datos (null) se rellenan con los que ya hubiera en el navegador
if (!db.users.reaper) { db.users.reaper = makeUser('reaper', '12345', null); persist() }

const fails = new Map()
const locked = key => (fails.get(key)?.until || 0) > Date.now()
function fail(key) {
  const f = fails.get(key) || { n: 0 }
  f.n++
  if (f.n >= 8) { f.until = Date.now() + 15 * 60_000; f.n = 0 }
  fails.set(key, f)
}

const send = (res, code, body, headers = {}) => {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers })
  res.end(JSON.stringify(body))
}
const body = req => new Promise((resolve, reject) => {
  let n = 0; const chunks = []
  req.on('data', c => { n += c.length; if (n > MAX_BODY) { reject(new Error('big')); req.destroy() } else chunks.push(c) })
  req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString() || '{}')) } catch { reject(new Error('json')) } })
})
const cookie = req => Object.fromEntries((req.headers.cookie || '').split(';').map(c => c.trim().split('=')).filter(p => p[0]))
const authed = req => { const n = db.sessions[cookie(req).sid]; return n && db.users[n] }
const sessionCookie = (sid, age) => `sid=${sid}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}`
const login = (res, u) => {
  const sid = crypto.randomBytes(32).toString('hex')
  db.sessions[sid] = u.name.toLowerCase(); persist()
  send(res, 200, { user: u.name }, { 'Set-Cookie': sessionCookie(sid, 31536000) })
}
const payload = u => ({ user: u.name, data: u.data, tiers: u.tiers })
const summary = u => ({ user: u.name, counts: Object.fromEntries(Object.entries(u.data || EMPTY()).map(([k, v]) => [k, Array.isArray(v) ? v.length : 0])) })

async function api(req, res, url) {
  const route = `${req.method} ${url.pathname}`
  const ip = req.socket.remoteAddress

  if (route === 'POST /api/login' || route === 'POST /api/register') {
    const { user = '', pass = '' } = await body(req)
    const key = ip + '|' + String(user).toLowerCase()
    if (locked(key)) return send(res, 429, { error: 'Demasiados intentos. Espera unos minutos.' })
    const id = String(user).trim().toLowerCase()
    if (url.pathname.endsWith('login')) {
      const u = db.users[id]
      if (!u || !checkPass(u, String(pass))) { fail(key); return send(res, 401, { error: 'Usuario o contraseña incorrectos' }) }
      return login(res, u)
    }
    if (!/^[a-z0-9_.-]{3,20}$/i.test(String(user).trim())) return send(res, 400, { error: 'Usuario: 3-20 caracteres (letras, números, _ . -)' })
    if (String(pass).length < 4 || String(pass).length > 100) return send(res, 400, { error: 'La contraseña debe tener al menos 4 caracteres' })
    if (db.users[id]) return send(res, 409, { error: 'Ese usuario ya existe' })
    const u = db.users[id] = makeUser(String(user).trim(), String(pass), EMPTY())
    return login(res, u)
  }
  if (route === 'POST /api/logout') {
    delete db.sessions[cookie(req).sid]; persist()
    return send(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie('', 0) })
  }

  const me = authed(req)
  if (!me) return send(res, 401, { error: 'No autenticado' })

  if (route === 'GET /api/me') return send(res, 200, payload(me))
  if (route === 'PUT /api/me') {
    const b = await body(req)
    if (b.data && typeof b.data === 'object') me.data = b.data
    if (b.tiers && typeof b.tiers === 'object') me.tiers = b.tiers
    persist()
    return send(res, 200, { ok: true })
  }
  if (route === 'GET /api/friends') {
    return send(res, 200, me.friends.map(f => db.users[f]).filter(Boolean).map(summary))
  }
  if (route === 'POST /api/friends') {
    const { user = '' } = await body(req)
    const id = String(user).trim().toLowerCase()
    const f = db.users[id]
    if (!f) return send(res, 404, { error: 'No existe ese usuario' })
    if (f === me) return send(res, 400, { error: 'No puedes añadirte a ti mismo' })
    if (!me.friends.includes(id)) { me.friends.push(id); persist() }
    return send(res, 200, summary(f))
  }
  let m
  if ((m = url.pathname.match(/^\/api\/friends\/([^/]+)$/)) && req.method === 'DELETE') {
    me.friends = me.friends.filter(f => f !== decodeURIComponent(m[1]).toLowerCase()); persist()
    return send(res, 200, { ok: true })
  }
  if ((m = url.pathname.match(/^\/api\/users\/([^/]+)$/)) && req.method === 'GET') {
    const id = decodeURIComponent(m[1]).toLowerCase()
    const u = db.users[id]
    if (!u || !me.friends.includes(id)) return send(res, 404, { error: 'No encontrado' })
    return send(res, 200, { user: u.name, data: u.data || EMPTY(), tiers: u.tiers })
  }
  send(res, 404, { error: 'No encontrado' })
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json', '.woff2': 'font/woff2' }
function serve(req, res, url) {
  let file = path.join(DIST, decodeURIComponent(url.pathname))
  if (!file.startsWith(DIST)) { res.writeHead(403); return res.end() }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DIST, 'index.html')
  const ext = path.extname(file)
  res.writeHead(200, { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': file.includes('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache', 'X-Content-Type-Options': 'nosniff' })
  fs.createReadStream(file).pipe(res)
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x')
  try {
    if (url.pathname.startsWith('/api/')) {
      // Protección CSRF: las peticiones que modifican datos deben ser del mismo origen
      const o = req.headers.origin
      if (req.method !== 'GET' && o && new URL(o).host !== req.headers.host) return send(res, 403, { error: 'Origen no permitido' })
      return await api(req, res, url)
    }
    serve(req, res, url)
  } catch (e) {
    send(res, e.message === 'big' ? 413 : 400, { error: 'Petición no válida' })
  }
}).listen(PORT, HOST, () => console.log(`backlog en http://${HOST}:${PORT}`))
