import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { api } from '../api.js'
import { uid } from '../data.js'

const hue = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7)
const day = iso => new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })

export default function Phrases({ user, tiers, setTiers }) {
  const [others, setOthers] = useState([])
  const [names, setNames] = useState([user])
  const [text, setText] = useState('')
  const [who, setWho] = useState(user)
  useEffect(() => {
    api.names().then(setNames).catch(() => {})
    api.phrases().then(setOthers).catch(() => {})
  }, [])

  // Cada uno guarda las frases que sube en su propio archivo
  const mine = tiers.__phrases || []
  const all = [...mine, ...others].sort((a, b) => b.date.localeCompare(a.date))

  const add = e => {
    e.preventDefault()
    if (!text.trim()) return
    setTiers({ ...tiers, __phrases: [{ id: uid(), text: text.trim(), who, date: new Date().toISOString() }, ...mine] })
    setText('')
  }
  const remove = id => confirm('¿Eliminar esta frase?') && setTiers({ ...tiers, __phrases: mine.filter(p => p.id !== id) })

  return (
    <main className="page">
      <div className="inner">
        <h1 className="hero-title" style={{ fontSize: 'clamp(32px,4vw,56px)', margin: '0 0 18px' }}>Inteligencia</h1>
        <form className="phform" onSubmit={add}>
          <input value={text} onChange={e => setText(e.target.value)} placeholder="La frase…" aria-label="Frase" />
          <select value={who} onChange={e => setWho(e.target.value)} aria-label="Quién la dijo">
            {names.map(n => <option key={n}>{n}</option>)}
          </select>
          <button className="btn">Subir</button>
        </form>
        <div className="phlist">
          {all.map(p => (
            <article className="phcard" key={p.id} style={{ '--ph': hue(p.who) }}>
              <blockquote>“{p.text}”</blockquote>
              <footer>
                <span className="avatar">{p.who[0].toUpperCase()}</span>
                <div><b>{p.who}</b><small>{day(p.date)}</small></div>
                {mine.some(m => m.id === p.id) && <button className="ibtn" title="Eliminar" onClick={() => remove(p.id)}><Trash2 size={16} /></button>}
              </footer>
            </article>
          ))}
        </div>
        {!all.length && <p className="muted">Todavía no hay ninguna frase.</p>}
      </div>
    </main>
  )
}
