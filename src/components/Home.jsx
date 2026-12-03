import { useEffect, useState } from 'react'
import { Check, Gift, Pencil, Plus, X } from 'lucide-react'
import { api } from '../api.js'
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
  const people = [{ user, goals: mine, me: true }, ...others]

  return (
    <main className="page home slabs">
      <div className="slabrow">
        {people.map((p, pi) => {
          const goals = Array.from({ length: SLOTS }, (_, i) => p.goals?.[i] || null)
          const n = goals.filter(x => x?.title).length, d = goals.filter(x => x?.done).length
          return (
            <section className="slab" key={p.user} style={{ '--ph': hue(p.user), '--i': pi }}>
              <div className="bigname" aria-hidden>{p.user}</div>
              <div className="orb o1" /><div className="orb o2" />
              <header>
                <span className="avatar">{p.user[0].toUpperCase()}</span>
                <div><h2>{p.user}{p.me && <i>tú</i>}</h2><small>{d} de {n} conseguidos</small></div>
              </header>
              <div className="prog"><i style={{ width: `${n ? (d / n) * 100 : 0}%` }} /></div>
              <div className="deck">
                {goals.map((x, i) => {
                  const u = x?.img ? `url("${fast(x.img, 500).replace(/"/g, '%22')}")` : null
                  const st = u ? { backgroundImage: u, '--img': u } : { '--h': hue(x?.title || i) }
                  return (
                    <div key={i} className={`gi ${i === 5 ? 'bonus' : ''} ${x?.title ? '' : 'empty'} ${x?.done ? 'done' : ''} ${p.me ? 'mine' : ''}`} onClick={p.me ? () => setEdit(i) : undefined}>
                      <div className="gp" style={st}>
                        <span className="gnum">{i === 5 ? '★' : i + 1}</span>
                        {!x?.title && (p.me ? <Plus size={26} /> : null)}
                        {x?.done && <span className="gcheck"><Check size={14} /></span>}
                      </div>
                      <div className="gmeta">
                        <span className="gn">{i === 5 ? <Gift size={13} /> : i + 1}</span>
                        <b>{x?.title || (p.me ? 'Elegir juego' : 'Sin elegir')}</b>
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>
      {edit != null && <div className="gmodal" onClick={() => setEdit(null)}><div onClick={e => e.stopPropagation()}><Editor key={edit} goal={mine[edit]} games={db.games} onSave={x => setSlot(edit, x)} onClose={() => setEdit(null)} /></div></div>}
    </main>
  )
}
