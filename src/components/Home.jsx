import { useEffect, useLayoutEffect, useRef, useState } from 'react'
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
  const page = useRef(null)
  // Portadas lo más grandes posible sin salirse de la ventana (2 columnas × 3 filas por persona)
  useLayoutEffect(() => {
    const el = page.current
    const fit = () => {
      const lanes = el.querySelectorAll('.lane')
      const z = parseFloat(getComputedStyle(document.getElementById('root')).zoom) || 1
      const head = lanes[0]?.querySelector('header').offsetHeight || 50
      const height = (innerHeight - el.getBoundingClientRect().top - scrollY) / z
      const byHeight = (height - head - 72) / 3 / 1.5
      const byWidth = ((el.clientWidth - 24 - 10 * (lanes.length - 1)) / lanes.length - 36) / 2
      el.style.setProperty('--w', Math.max(90, Math.floor(Math.min(byHeight, byWidth))) + 'px')
    }
    fit()
    addEventListener('resize', fit)
    return () => removeEventListener('resize', fit)
  })
  useEffect(() => { api.goals().then(setOthers).catch(() => {}) }, [])

  const mine = Array.from({ length: SLOTS }, (_, i) => (tiers.__goals || [])[i] || null)
  const setSlot = (i, g) => {
    const next = [...mine]; next[i] = g
    setTiers({ ...tiers, __goals: next })
    setEdit(null)
  }
  // Clasificación: más conseguidos primero; los empates comparten puesto
  const [claim, setClaim] = useState(null) // dueño del bonus que se está marcando
  const myBonus = tiers.__bonus || {} // { dueño: título del bonus que me he pasado }
  const toggleBonus = (owner, title) => {
    const next = { ...myBonus }
    if (next[owner] === title) delete next[owner]; else next[owner] = title
    setTiers({ ...tiers, __bonus: next })
    setClaim(null)
  }
  const everyone = [{ user, goals: mine, bonus: myBonus, me: true }, ...others]
  // Un punto extra solo cuenta si ese sigue siendo el bonus de su dueño
  const bonusOf = owner => everyone.find(p => p.user === owner)?.goals?.[5]?.title
  const winners = owner => everyone.filter(p => p.user !== owner && bonusOf(owner) && p.bonus?.[owner] === bonusOf(owner))
  const people = everyone
    .map(p => {
      const goals = Array.from({ length: SLOTS }, (_, i) => p.goals?.[i] || null)
      const extra = everyone.filter(q => winners(q.user).some(w => w.user === p.user)).length
      return { ...p, goals, extra, n: goals.slice(0, 5).filter(x => x?.title).length, d: goals.slice(0, 5).filter(x => x?.done).length }
    })
    .sort((a, b) => (b.d + b.extra) - (a.d + a.extra))

  return (
    <main className="page race" ref={page}>
      {people.map((p, pi) => {
        const rank = people.findIndex(q => q.d + q.extra === p.d + p.extra) + 1
        const lead = rank === 1 && p.d + p.extra > 0
        return (
          <section className={`lane ${lead ? 'lead' : ''}`} key={p.user} style={{ '--ph': userHue(p.user), '--i': pi }}>
            <span className="lbg" aria-hidden>{p.user}</span>
            <header>
              {people[0].d + people[0].extra > 0 && <span className="rank">{rank}<small>º</small></span>}
              <div className="ring" style={{ '--p': p.n ? p.d / p.n : 0 }}><span>{p.user[0].toUpperCase()}</span></div>
              <div className="who">
                <h2>{p.user}{lead && <Crown size={20} fill="currentColor" aria-label="líder" />}{p.me && <i>tú</i>}</h2>
                <small>{p.d} de {p.n} conseguidos{p.extra > 0 && <b className="extra"> · +{p.extra}</b>}</small>
              </div>
            </header>
            <div className="covers">
              {p.goals.map((x, i) => {
                const title = x?.title || (p.me ? 'Elegir juego' : 'Sin elegir')
                return (
                  <button key={i} title={title} aria-label={`${title}${x?.done ? ', conseguido' : ''}`}
                    className={`cv ${i === 5 ? 'bonus' : ''} ${x?.title ? '' : 'empty'} ${x?.done ? 'done' : ''}`}
                    onClick={p.me ? () => setEdit(i) : i === 5 && x?.title ? () => setClaim(p.user) : undefined}>
                    <span className="art" style={x?.img ? { backgroundImage: `url("${fast(x.img).replace(/"/g, '%22')}")` } : undefined}>
                      {!x?.title && p.me && <Plus size={22} />}
                      {x?.title && !x.img && <em>{x.title}</em>}
                    </span>
                    {x?.done && <span className="stamp"><Check size={14} strokeWidth={3.5} /></span>}
                    {i === 5 && <span className="tag">Bonus</span>}
                    {i === 5 && winners(p.user).length > 0 && (
                      <span className="winners" title={'Completado por ' + winners(p.user).map(w => w.user).join(', ')}>
                        {winners(p.user).map(w => <i key={w.user} style={{ '--wh': userHue(w.user) }}>{w.user[0].toUpperCase()}</i>)}
                      </span>
                    )}
                    <span className="name">{title}</span>
                  </button>
                )
              })}
            </div>
          </section>
        )
      })}
      {claim && bonusOf(claim) && (
        <div className="gmodal" onClick={() => setClaim(null)}>
          <div onClick={e => e.stopPropagation()}>
            <div className="geditor">
              <b>Bonus de {claim}: {bonusOf(claim)}</b>
              <div className="gbtns">
                <button className="btn ghost" onClick={() => setClaim(null)}>Cancelar</button>
                <button className="btn" onClick={() => toggleBonus(claim, bonusOf(claim))}>{myBonus[claim] === bonusOf(claim) ? 'Quitar mi punto' : 'Me lo he pasado'}</button>
              </div>
            </div>
          </div>
        </div>
      )}
      {edit != null && <div className="gmodal" onClick={() => setEdit(null)}><div onClick={e => e.stopPropagation()}><Editor key={edit} goal={mine[edit]} games={db.games} onSave={x => setSlot(edit, x)} onClose={() => setEdit(null)} /></div></div>}
    </main>
  )
}
