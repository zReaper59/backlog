import { useEffect, useState } from 'react'
import { Check, Crown, Plus, X } from 'lucide-react'
import { api } from '../api.js'
import { userHue } from '../data.js'
import { fast } from './Poster.jsx'

const SLOTS = 6 // 5 objetivos + 1 bonus
const hue = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7)

function Editor({ goal, games, onSave, onClose }) {
  const [t, setT] = useState(goal?.title || '')
  const [img, setImg] = useState(goal?.img || '')
  const [done, setDone] = useState(!!goal?.done)
  const pick = v => {
    setT(v)
    const m = games.find(g => g.title === v)
    if (m?.img) setImg(m.img)
  }
  return (
    <div className="geditor">
      <button className="gclose" onClick={onClose}><X size={16} /></button>
      <label>Juego<input list="mygames" value={t} onChange={e => pick(e.target.value)} placeholder="Título" autoFocus /></label>
      <datalist id="mygames">{games.map(g => <option key={g.id} value={g.title} />)}</datalist>
      <label>Portada (URL)<input value={img} onChange={e => setImg(e.target.value)} placeholder="https://…" /></label>
      <label className="gchk"><input type="checkbox" checked={done} onChange={e => setDone(e.target.checked)} />Conseguido</label>
      <div className="gbtns">
        {goal?.title && <button className="btn ghost" onClick={() => onSave(null)}>Quitar</button>}
        <button className="btn" onClick={() => onSave(t.trim() ? { title: t.trim(), img: img.trim(), done } : null)}>Guardar</button>
      </div>
    </div>
  )
}

export default function Home({ user, db, tiers, setTiers }) {
  const [others, setOthers] = useState([])
  const [edit, setEdit] = useState(null)
  useEffect(() => { api.goals().then(setOthers).catch(() => {}) }, [])

  const mine = Array.from({ length: SLOTS }, (_, i) => (tiers.__goals || [])[i] || null)
  const setSlot = (i, g) => {
    const next = [...mine]; next[i] = g
    setTiers({ ...tiers, __goals: next })
    setEdit(null)
  }
  // Clasificación: más conseguidos primero; los empates comparten puesto
  const people = [{ user, goals: mine, me: true }, ...others]
    .map(p => {
      const goals = Array.from({ length: SLOTS }, (_, i) => p.goals?.[i] || null)
      return { ...p, goals, n: goals.filter(x => x?.title).length, d: goals.filter(x => x?.done).length }
    })
    .sort((a, b) => b.d - a.d)

  return (
    <main className="page race">
      {people.map((p, pi) => {
        const rank = people.findIndex(q => q.d === p.d) + 1
        const lead = rank === 1 && p.d > 0
        return (
          <section className={`lane ${lead ? 'lead' : ''}`} key={p.user} style={{ '--ph': userHue(p.user), '--i': pi }}>
            <span className="lbg" aria-hidden>{p.user}</span>
            <header>
              {people[0].d > 0 && <span className="rank">{rank}<small>º</small></span>}
              <div className="ring" style={{ '--p': p.n ? p.d / p.n : 0 }}><span>{p.user[0].toUpperCase()}</span></div>
              <div className="who">
                <h2>{p.user}{lead && <Crown size={20} fill="currentColor" aria-label="líder" />}{p.me && <i>tú</i>}</h2>
                <small>{p.d} de {p.n} conseguidos</small>
              </div>
            </header>
            <div className="covers">
              {p.goals.map((x, i) => {
                const title = x?.title || (p.me ? 'Elegir juego' : 'Sin elegir')
                return (
                  <button key={i} title={title} aria-label={`${title}${x?.done ? ', conseguido' : ''}`}
                    className={`cv ${i === 5 ? 'bonus' : ''} ${x?.title ? '' : 'empty'} ${x?.done ? 'done' : ''}`}
                    onClick={p.me ? () => setEdit(i) : undefined}>
                    <span className="art" style={x?.img ? { backgroundImage: `url("${fast(x.img).replace(/"/g, '%22')}")` } : undefined}>
                      {!x?.title && p.me && <Plus size={22} />}
                      {x?.title && !x.img && <em>{x.title}</em>}
                    </span>
                    {x?.done && <span className="stamp"><Check size={14} strokeWidth={3.5} /></span>}
                    {i === 5 && <span className="tag">Bonus</span>}
                    <span className="name">{title}</span>
                  </button>
                )
              })}
            </div>
          </section>
        )
      })}
      {edit != null && <div className="gmodal" onClick={() => setEdit(null)}><div onClick={e => e.stopPropagation()}><Editor key={edit} goal={mine[edit]} games={db.games} onSave={x => setSlot(edit, x)} onClose={() => setEdit(null)} /></div></div>}
    </main>
  )
}
