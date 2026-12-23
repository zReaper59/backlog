import { useState } from 'react'
import { LogIn, UserPlus } from 'lucide-react'
import { api } from '../api.js'

export default function Auth({ onDone }) {
  const [mode, setMode] = useState('login')
  const [user, setUser] = useState('')
  const [pass, setPass] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async e => {
    e.preventDefault()
    setBusy(true); setErr('')
    try { await api[mode](user, pass); await onDone() } catch (x) { setErr(x.message) }
    setBusy(false)
  }
  return (
    <main className="authpage">
      <form className="authbox" onSubmit={submit}>
        <div className="logo"><i />backlog</div>
        <h1>Inicia sesión</h1>
        <p className="muted">Tus videojuegos, películas, series, música y lecturas, en tu propia cuenta.</p>
        <label>Usuario<input autoFocus autoComplete="username" value={user} onChange={e => setUser(e.target.value)} /></label>
        <label>Contraseña<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={pass} onChange={e => setPass(e.target.value)} /></label>
        {err && <div className="autherr">{err}</div>}
        <button className="btn" disabled={busy || !user || !pass}>{mode === 'login' ? <><LogIn size={16} />Entrar</> : <><UserPlus size={16} />Registrarme</>}</button>
      </form>
    </main>
  )
}
