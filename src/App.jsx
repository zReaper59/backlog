import { useEffect, useRef, useState } from 'react'
import { KEYS, extractHue, loadData, normalize, uid } from './data.js'
import { api, publish, ghConf, setGhConf } from './api.js'
import { go, useRoute } from './route.js'
import Header from './components/Header.jsx'
import Home from './components/Home.jsx'
import Category from './components/Category.jsx'
import Friends from './components/Friends.jsx'
import Phrases from './components/Phrases.jsx'
import Auth from './components/Auth.jsx'

const readJSON = key => { try { return JSON.parse(localStorage.getItem(key)) } catch { return null } }

export default function App() {
  const [boot, setBoot] = useState({ state: 'loading' })
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'))
  const refresh = () => api.me().then(me => setBoot({ state: 'in', me })).catch(() => setBoot({ state: 'out' }))

  useEffect(() => { refresh() }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
  }, [theme])

  if (boot.state === 'loading') return null
  if (boot.state === 'out') return <Auth onDone={refresh} />
  return <Backlog me={boot.me} theme={theme} setTheme={setTheme} onLogout={() => setBoot({ state: 'out' })} />
}

function Backlog({ me, theme, setTheme, onLogout }) {
  // Cuenta con datos aún sin subir: se importa lo que hubiera guardado en este navegador
  const [db, setDb] = useState(() => (me.data ? normalize(me.data) : loadData()))
  const [tiers, setTiers] = useState(() => (me.data ? me.tiers || {} : readJSON('backlog-tiers') || {}))
  const [ready, setReady] = useState(false)
  const [page, a, b, c] = useRoute()
  const tab = KEYS.includes(page) || page === 'phrases' || page === 'friends' ? page : 'home'
  const tried = useRef(new Set())
  const latest = useRef({ db, tiers })
  latest.current = { db, tiers }

  useEffect(() => {
    // No guardes la copia local antigua mientras se está descargando la versión de GitHub.
    if (!ready) return
    const t = setTimeout(() => api.save(db, tiers).catch(() => {}), 500)
    return () => clearTimeout(t)
  }, [db, tiers, ready])
  useEffect(() => {
    if (!ready) return
    const flush = () => api.save(latest.current.db, latest.current.tiers, { keepalive: true }).catch(() => {})
    addEventListener('pagehide', flush)
    return () => removeEventListener('pagehide', flush)
  }, [ready])

  // En cada navegador/dispositivo, GitHub es la fuente central al iniciar sesión.
  // Se conserva una copia de seguridad local por si había cambios aún no publicados.
  useEffect(() => {
    let cancelled = false
    const sync = async () => {
      try {
        const p = await api.profile(me.user)
        const dataKey = `bl-data-${me.user}`
        const tiersKey = `bl-tiers-${me.user}`
        const localData = readJSON(dataKey)
        const localTiers = readJSON(tiersKey) || {}
        const remoteData = normalize(p.data)
        const remoteTiers = p.tiers || {}

        if (localData && (
          JSON.stringify(normalize(localData)) !== JSON.stringify(remoteData) ||
          JSON.stringify(localTiers) !== JSON.stringify(remoteTiers)
        )) {
          localStorage.setItem(`bl-backup-${me.user}`, JSON.stringify({
            savedAt: new Date().toISOString(), data: localData, tiers: localTiers
          }))
        }

        if (!cancelled) {
          setDb(remoteData)
          setTiers(remoteTiers)
        }
      } catch {
        // Si el usuario todavía no ha publicado, conserva los datos locales existentes.
      } finally {
        if (!cancelled) setReady(true)
      }
    }
    sync()
    return () => { cancelled = true }
  }, [me.user])

  const publishNow = async () => {
    const c = ghConf()
    if (!c.token) {
      const repo = prompt('Repositorio de GitHub (usuario/nombre):', c.repo)
      if (!repo) return
      const token = prompt('Pega tu token de GitHub (fine-grained, solo este repo, permiso Contents: lectura y escritura):')
      if (!token) return
      setGhConf({ ...c, repo: repo.trim().replace(/^https:\/\/github.com\//, ''), token: token.trim() })
    }
    try { await api.save(db, tiers); await publish(); alert('Publicado. Los amigos lo verán en cuanto termine el despliegue (~1 min).') }
    catch (e) { alert(e.message); if (/token|permiso/i.test(e.message)) setGhConf({ ...ghConf(), token: '' }) }
  }

  const logout = async () => {
    try { await api.save(db, tiers) } catch { /* se cierra igualmente */ }
    await api.logout().catch(() => {})
    onLogout()
  }

  const patch = (k, id, p) => setDb(d => ({ ...d, [k]: d[k].map(i => (i.id === id ? { ...i, ...p } : i)) }))

  // Color dominante de cada portada para teñir la interfaz
  useEffect(() => {
    KEYS.forEach(k => db[k].forEach(i => {
      if (!i.img || i.hue != null || tried.current.has(i.id + i.img)) return
      tried.current.add(i.id + i.img)
      extractHue(i.img).then(r => r && patch(k, i.id, r))
    }))
  }, [db])

  const save = k => item => {
    const saved = item.id ? item : { ...item, id: uid() }
    setDb(d => ({ ...d, [k]: item.id ? d[k].map(i => (i.id === item.id ? saved : i)) : [saved, ...d[k]] }))
    return saved
  }
  const remove = k => id => setDb(d => ({ ...d, [k]: d[k].filter(i => i.id !== id) }))

  return (
    <>
      <Header tab={tab} setTab={t => go(t === 'home' ? '' : t)} theme={theme} setTheme={setTheme} user={me.user} onLogout={logout} onPublish={publishNow} />
      {tab === 'home' ? <Home key="home" user={me.user} db={db} tiers={tiers} setTiers={setTiers} />
        : tab === 'friends' ? <Friends key="friends" friend={a} sub={b} view={c} />
        : tab === 'phrases' ? <Phrases key="phrases" user={me.user} tiers={tiers} setTiers={setTiers} />
        : <Category key={tab} k={tab} view={a === 'tierlist' ? 'tier' : 'list'} setView={v => go(tab, v === 'tier' && 'tierlist')} items={db[tab]} onSave={save(tab)} onDelete={remove(tab)} tiers={tiers} setTiers={setTiers} />}
    </>
  )
}
