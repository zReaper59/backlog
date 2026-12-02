import { Play, Star } from 'lucide-react'
import { CATS, KEYS, catAccent } from '../data.js'
import { Poster } from './Poster.jsx'

function Row({ title, Icon, entries, open, empty }) {
  return (
    <div className="hrow">
      <h3><Icon size={18} />{title}</h3>
      {entries.length ? (
        <div className="hscroll">
          {entries.map(([k, i]) => (
            <button key={i.id} className="hitem" onClick={() => open(k, i.id)}>
              <Poster item={i} k={k} className="hposter">
                {i.score != null && <span className="sc" style={{ "--s": i.score + "%" }}>{i.score}</span>}
              </Poster>
              <b>{i.title || 'Sin título'}</b>
              <small>{CATS[k].name}</small>
            </button>
          ))}
        </div>
      ) : <p className="muted">{empty}</p>}
    </div>
  )
}

export default function Home({ db, open, go }) {
  const all = KEYS.flatMap(k => db[k].map(i => [k, i]))
  const doing = all.filter(([, i]) => i.status === 'doing')
  const top = all.filter(([, i]) => i.score != null).sort((a, b) => b[1].score - a[1].score).slice(0, 12)
  return (
    <main className="page home" style={{ '--c': '#6c72ff', '--c2': '#ff6f61' }}>
      <div className="blob" style={{ width: 520, height: 520, background: '#6c72ff', top: -160, right: -100 }} />
      <div className="blob" style={{ width: 440, height: 440, background: '#ff6f61', bottom: -200, left: '8%', animationDelay: '-4s' }} />
      <div className="blob" style={{ width: 340, height: 340, background: '#20c3a0', top: '35%', left: '48%', animationDelay: '-8s' }} />
      <div className="inner homegrid">
        <div className="hleft">
        <h1 className="hero-title">Todo lo que quieres<br /><em>jugar, ver y escuchar.</em></h1>
        <p className="hero-sub">Tu backlog de videojuegos, películas, series y música, con fechas, progreso, notas y puntuaciones sobre 100.</p>
        <Row title="Ahora mismo" Icon={Play} entries={doing} open={open} empty="Nada en curso. Marca algo como «en curso» para verlo aquí." />
        <Row title="Mejor valorados" Icon={Star} entries={top} open={open} empty="Aún no hay notas. Puntúa algo del 0 al 100." />
        </div>
        <div className="tiles">
          {KEYS.map(k => {
            const c = CATS[k], items = db[k]
            const done = items.filter(i => i.status === 'done').length
            return (
              <button key={k} className="tile" style={catAccent(k)} onClick={() => go(k)}>
                <span className="ti"><c.Icon size={22} /></span>
                <span className="big">{items.length}</span>
                <h3>{c.name}</h3>
                <span className="meter"><i style={{ width: `${items.length ? (done / items.length) * 100 : 0}%` }} /></span>
                <small>{done} completados · {items.filter(i => i.status === 'doing').length} en curso</small>
              </button>
            )
          })}
        </div>
      </div>
    </main>
  )
}
