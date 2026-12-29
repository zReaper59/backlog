// Cuentas en public/users.json. Cada usuario publica sus datos en GitHub;
// el navegador conserva una copia local para trabajar y sincroniza al iniciar sesión.
import { normalize } from './data.js'
import { merge3, same } from './merge.js'

const base = import.meta.env.BASE_URL
const get = async path => {
  const r = await fetch(base + path, { cache: 'no-store' })
  if (!r.ok) throw Object.assign(new Error('No encontrado'), { status: r.status })
  return r.json()
}
const users = () => get('users.json')
const read = k => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }
const SESSION = 'bl-session'
const find = (all, name) => Object.keys(all).find(u => u.toLowerCase() === String(name).trim().toLowerCase())

const GH = 'bl-gh'
export const ghConf = () => read(GH) || { repo: 'zReaper59/backlog', branch: 'main', token: '' }
export const setGhConf = c => localStorage.setItem(GH, JSON.stringify(c))

// --- Sincronización: public/data/<usuario>.json del repositorio es la copia buena ---
let source = null, listener = () => {}, timer, queue = Promise.resolve()
export const connect = (getState, onChange) => { source = getState; listener = onChange }

const b64 = s => btoa(unescape(encodeURIComponent(s)))
const unb64 = s => decodeURIComponent(escape(atob(s.replace(/\s/g, ''))))
const clean = p => ({ data: normalize(p?.data), tiers: p?.tiers || {} })
const localState = u => source?.() || clean({ data: read('bl-data-' + u), tiers: read('bl-tiers-' + u) })
const store = (u, s) => {
  localStorage.setItem('bl-data-' + u, JSON.stringify(s.data))
  localStorage.setItem('bl-tiers-' + u, JSON.stringify(s.tiers))
}

async function gh(user, options = {}, accept = 'application/vnd.github+json') {
  const { repo, branch, token } = ghConf()
  const url = `https://api.github.com/repos/${repo}/contents/public/data/${user}.json${options.method ? '' : '?ref=' + branch}`
  const headers = { Accept: accept, ...(token && { Authorization: `Bearer ${token}` }) }
  return fetch(url, { ...options, headers, cache: 'no-store' })
}
const fail = r => new Error(r.status === 401 || (r.status === 403 && ghConf().token) ? 'Token sin permiso o caducado' : r.status === 403 ? 'GitHub ha limitado las consultas; prueba más tarde o configura el token' : 'No se pudo conectar con GitHub')

async function fetchRemote(user) {
  const r = await gh(user)
  if (r.status === 404) return null
  if (!r.ok) throw fail(r)
  const f = await r.json()
  // Por encima de 1 MB GitHub no incluye el contenido en esta respuesta
  const text = f.content ? unb64(f.content) : await (await gh(user, {}, 'application/vnd.github.raw+json')).text()
  return { sha: f.sha, state: clean(JSON.parse(text)) }
}

async function run(retry = true) {
  const user = localStorage.getItem(SESSION)
  if (!user) return
  const remote = await fetchRemote(user)
  if (localStorage.getItem(SESSION) !== user) return
  const baseKey = 'bl-base-' + user
  const base = read(baseKey), local = localState(user)
  let next = local
  if (remote && base) next = merge3(base, local, remote.state)
  else if (remote) {
    // Primera vez en este navegador: manda GitHub, con copia de seguridad de lo que hubiera
    if (!same(local, remote.state)) localStorage.setItem('bl-backup-' + user, JSON.stringify(local))
    next = remote.state
  }
  store(user, next)
  if (remote) localStorage.setItem(baseKey, JSON.stringify(remote.state))
  if (!same(next, local)) listener(next)
  if (remote && same(next, remote.state)) return 'ok'
  if (!ghConf().token) return 'local'
  const r = await gh(user, { method: 'PUT', body: JSON.stringify({ message: `Actualiza backlog de ${user}`, content: b64(JSON.stringify(next)), branch: ghConf().branch, sha: remote?.sha }) })
  if ((r.status === 409 || r.status === 422) && retry) return run(false) // alguien subió algo entre medias
  if (!r.ok) throw fail(r)
  localStorage.setItem(baseKey, JSON.stringify(next))
  return 'ok'
}
// Una sincronización cada vez, para no pisarse entre sí
export const sync = () => (queue = queue.catch(() => {}).then(() => run()))

export async function publish() {
  if (!ghConf().token) throw new Error('Falta el token de GitHub')
  await sync()
}

export const api = {
  async me() {
    const user = localStorage.getItem(SESSION)
    if (!user) throw new Error('No autenticado')
    return { user, data: read('bl-data-' + user), tiers: read('bl-tiers-' + user) || {} }
  },
  async login(name, pass) {
    const all = await users()
    const u = find(all, name)
    if (!u || all[u] !== pass) throw new Error('Usuario o contraseña incorrectos')
    localStorage.setItem(SESSION, u)
    return { user: u }
  },
  async register() { throw new Error('Para crear una cuenta, añádela a public/users.json y vuelve a publicar') },
  async logout() { localStorage.removeItem(SESSION) },
  async save(data, tiers, onStatus) {
    const u = localStorage.getItem(SESSION)
    if (!u) return
    store(u, { data, tiers })
    const b = read('bl-base-' + u)
    if (b && same({ data, tiers }, b)) return
    onStatus?.('pending')
    clearTimeout(timer)
    timer = setTimeout(() => sync().then(onStatus, e => onStatus?.(e.message)), 3000)
  },
  async friends() {
    const me = localStorage.getItem(SESSION)
    const names = Object.keys(await users()).filter(u => u !== me)
    return Promise.all(names.map(async user => {
      const p = await get(`data/${user}.json`).catch(() => null)
      const counts = Object.fromEntries(['games', 'movies', 'series', 'music', 'books'].map(k => [k, p?.data?.[k]?.length || 0]))
      return { user, counts, published: !!p }
    }))
  },
  async names() { return Object.keys(await users()) },
  // Frases publicadas por los demás
  async phrases() {
    const me = localStorage.getItem(SESSION)
    const names = Object.keys(await users()).filter(u => u !== me)
    const all = await Promise.all(names.map(u => get(`data/${u}.json`).catch(() => null)))
    return all.flatMap(p => p?.tiers?.__phrases || [])
  },
  async goals() {
    const me = localStorage.getItem(SESSION)
    const names = Object.keys(await users()).filter(u => u !== me)
    return Promise.all(names.map(async user => {
      const p = await get(`data/${user}.json`).catch(() => null)
      return { user, goals: p?.tiers?.__goals || [], bonus: p?.tiers?.__bonus || {} }
    }))
  },
  async profile(user) {
    // Evita reutilizar una copia cacheada del despliegue anterior de GitHub Pages.
    const p = await get(`data/${encodeURIComponent(user)}.json?v=${Date.now()}`)
      .catch(() => { throw new Error(`${user} aún no ha publicado su backlog`) })
    return { user, data: p.data || {}, tiers: p.tiers || {} }
  },
}
