// Cuentas en public/users.json. Cada usuario publica sus datos en GitHub;
// el navegador conserva una copia local para trabajar y sincroniza al iniciar sesión.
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

// Sube public/data/<usuario>.json al repositorio (el workflow lo publica después)
export async function publish() {
  const { repo, branch, token } = ghConf()
  const user = localStorage.getItem(SESSION)
  if (!token || !user) throw new Error('Falta el token de GitHub')
  const url = `https://api.github.com/repos/${repo}/contents/public/data/${user}.json`
  const h = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' }
  const body = JSON.stringify({ data: read('bl-data-' + user), tiers: read('bl-tiers-' + user) || {} })
  const cur = await fetch(`${url}?ref=${branch}`, { headers: h })
  const sha = cur.ok ? (await cur.json()).sha : undefined
  const r = await fetch(url, { method: 'PUT', headers: h, body: JSON.stringify({ message: `Actualiza backlog de ${user}`, content: btoa(unescape(encodeURIComponent(body))), branch, sha }) })
  if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? 'Token sin permiso o caducado' : r.status === 404 ? 'Repositorio no encontrado' : 'No se pudo publicar')
}
let timer
const autoPublish = () => {
  if (!ghConf().token) return
  clearTimeout(timer)
  timer = setTimeout(() => publish().catch(() => {}), 60_000)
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
  async save(data, tiers) {
    const u = localStorage.getItem(SESSION)
    if (!u) return
    localStorage.setItem('bl-data-' + u, JSON.stringify(data))
    localStorage.setItem('bl-tiers-' + u, JSON.stringify(tiers))
    autoPublish()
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
