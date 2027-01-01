import { useMemo, useState } from 'react'
import { Plus, Search, Pencil, Calendar, X, LayoutGrid, ListOrdered, RotateCcw } from 'lucide-react'
import { CATS, STATUS_KEYS, STATUS_ICON, itemAccent, catAccent, fmtDate, fmtDur } from '../data.js'
import { Poster, fast, StatusPill, Ring } from './Poster.jsx'
import Drawer from './Drawer.jsx'
import Tierlist from './Tierlist.jsx'

const SORTS = { recent: 'Más recientes', score: 'Mejor nota', title: 'A - Z', start: 'Fecha de inicio' }

export default function Category({ k, items, focusId, onSave, onDelete, tiers, setTiers, readOnly }) {
  const c = CATS[k]
  const [sel, setSel] = useState(focusId)
  const [filter, setFilter] = useState('all')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('recent')
  const [view, setView] = useState('list')
  const [edit, setEdit] = useState(null) // null | 'new' | id

  const cur = items.find(i => i.id === sel) || null

  const list = useMemo(() => {
    const l = items.filter(i => (filter === 'all' || (filter === 'replay' ? i.replay === 'Sí' : i.status === filter)) && (!q || JSON.stringify(i).toLowerCase().includes(q.toLowerCase())))
    if (sort === 'score') l.sort((a, b) => (b.score ?? -1) - (a.score ?? -1))
    if (sort === 'title') l.sort((a, b) => (a.title || '').localeCompare(b.title || ''))
    if (sort === 'start') l.sort((a, b) => (b.start || '').localeCompare(a.start || ''))
    return l
  }, [items, filter, q, sort])

  const done = items.filter(i => i.status === 'done').length
  const scored = items.filter(i => i.score != null)
  const avg = scored.length ? Math.round(scored.reduce((a, i) => a + i.score, 0) / scored.length) : '—'
  const count = st => items.filter(i => i.status === st).length
  const top = [...scored].sort((a, b) => b.score - a.score).slice(0, 4)
  const extra = { games: ['hours', 'Horas jugadas'], movies: ['runtime', 'Tiempo visto', fmtDur, i => i.status === 'done'], series: ['watchedMin', 'Tiempo visto', fmtDur], music: ['listens', 'Escuchas'], books: ['page', 'Páginas leídas'] }[k]
  const extraSum = items.filter(extra[3] || (() => true)).reduce((a, i) => a + (Number(i[extra[0]]) || 0), 0)
  const editing = edit && edit !== 'new' ? items.find(i => i.id === edit) : null
  const metas = cur ? [cur.start && [Calendar, `Inicio · ${fmtDate(cur.start)}`], cur.end && [Calendar, `Fin · ${fmtDate(cur.end)}`], ...c.meta(cur)].filter(Boolean) : []

  const save = item => {
    const saved = onSave(item)
    setSel(saved.id)
    setEdit(null)
  }

  return (
    <main className="page cat" style={cur ? itemAccent(cur) : catAccent(k)}>
      <div className="aurora" />
      {cur?.img && <div className="bgimg" style={{ backgroundImage: `url("${fast(cur.img, 800).replace(/"/g, '%22')}")` }} />}
      <div className="inner">
        <div className="viewsw">
          <button className={view === 'list' ? 'on' : ''} onClick={() => setView('list')}><LayoutGrid size={15} />Colección</button>
          <button className={view === 'tier' ? 'on' : ''} onClick={() => setView('tier')}><ListOrdered size={15} />Tierlist</button>
        </div>
        {view === 'tier' ? <Tierlist k={k} items={items} tiers={tiers} setTiers={setTiers} readOnly={readOnly} /> : (<>
        {/* ---------- Destacado ---------- */}
        {cur ? (
          <section className="feature" key={cur.id}>
            <Poster item={cur} k={k} className="big" />
            <div className="finfo">
              <div className="kicker"><c.Icon size={16} />{c.kick}</div>
              <StatusPill status={cur.status} k={k} />
              <h1>{cur.title || 'Sin título'}</h1>
              {c.sub(cur) && <p className="fsub">{c.sub(cur)}</p>}
              {cur.note && <p className="fnote">{cur.note}</p>}
              <div className="acts">
                {!readOnly && <button className="btn" onClick={() => setEdit(cur.id)}><Pencil size={16} />Editar</button>}
                <button className="btn ghost" onClick={() => setSel(null)}><X size={16} />Deseleccionar</button>
              </div>
            </div>
            <aside className="faside">
              <div className="bigscore">
                <span>Nota</span>
                <div className="snum"><b>{cur.score ?? '—'}</b><em>{cur.score != null ? '/100' : 'sin nota'}</em></div>
                <div className="sbar"><i style={{ width: `${cur.score ?? 0}%` }} /></div>
              </div>
              {metas.length > 0 && <ul className="mlist">{metas.map(([I, t], n) => { t = String(t); const [a, b] = t.includes(' · ') ? t.split(' · ') : [null, t]; return <li key={n}><I size={22} /><span>{a && <small>{a}</small>}<b>{b}</b></span></li> })}</ul>}
            </aside>
          </section>
        ) : items.length ? (
          <section className="feature summary" key="summary">
            {top.length > 0 ? (
              <div className="sumtop">
                <h3>Mejor valorados</h3>
                <div className="topgrid">{top.map((i, n) => (
                  <button key={i.id} onClick={() => setSel(i.id)} style={itemAccent(i)}>
                    <Poster item={i} k={k}><span className="sc" style={{ "--s": i.score + "%" }}>{i.score}</span></Poster>
                    <b>{n + 1}. {i.title}</b>
                  </button>
                ))}</div>
              </div>
            ) : <p className="muted sumtop">Aún no hay notas. Puntúa algo para ver el ranking.</p>}
            <div className="sumside">
              <div className="sumhead">
                <div className="kicker"><c.Icon size={16} />Resumen</div>
                <h1>{c.name}</h1>
              </div>
              <div className="bigscore">
                <span>Nota media</span>
                <div className="snum"><b>{avg}</b><em>{avg === '—' ? 'sin notas' : '/100'}</em></div>
                <div className="sbar"><i style={{ width: `${avg === '—' ? 0 : avg}%` }} /></div>
              </div>
              <div className="sumgrid">
                <div><b>{items.length}</b><span>Total</span></div>
                <div><b>{extra[2] ? extra[2](extraSum) : extraSum}</b><span>{extra[1]}</span></div>
              </div>
              <div className="sumdist">
                {STATUS_KEYS.map(s => {
                  const I = STATUS_ICON[s]
                  const n = count(s)
                  return <div key={s}><span><I size={14} />{c.verbs[s]}</span><em>{n}</em><div className="sbar"><i style={{ width: `${items.length ? n / items.length * 100 : 0}%` }} /></div></div>
                })}
              </div>
            </div>
          </section>
        ) : (
          <section className="feature empty">
            <c.Icon size={64} />
            <h1>Tu lista de {c.noun} está vacía</h1>
            {!readOnly && <button className="btn" onClick={() => setEdit('new')}><Plus size={16} />Añadir el primero</button>}
          </section>
        )}

        {/* ---------- Barra ---------- */}
        <div className="wallbar">
          <h2>{c.name} <em>{list.length}</em></h2>
          <div className="chips">
            {['all', ...STATUS_KEYS, ...(k === 'games' ? ['replay'] : [])].map(s => {
              const I = s === 'replay' ? RotateCcw : STATUS_ICON[s]
              const n = s === 'all' ? items.length : s === 'replay' ? items.filter(i => i.replay === 'Sí').length : items.filter(i => i.status === s).length
              return <button key={s} className={`chip ${filter === s ? 'on' : ''}`} onClick={() => setFilter(s)}><I size={14} />{s === 'all' ? 'Todo' : s === 'replay' ? 'Rejugados' : c.verbs[s]} <em>{n}</em></button>
            })}
          </div>
          <div className="tools">
            <label className="search"><Search size={16} /><input value={q} onChange={e => setQ(e.target.value)} placeholder={`Buscar en ${c.noun}…`} /></label>
            <select className="sort" value={sort} onChange={e => setSort(e.target.value)}>
              {Object.entries(SORTS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            {!readOnly && <button className="btn" onClick={() => setEdit('new')}><Plus size={16} />Añadir</button>}
          </div>
        </div>

        {/* ---------- Muro de portadas ---------- */}
        <div className="wall" style={{ '--min': `${c.min}px` }}>
          {list.map(i => (
            <div key={i.id} className={`card ${cur?.id === i.id ? 'on' : ''}`}>
              <button className="cardbtn" onClick={() => { setSel(cur?.id === i.id ? null : i.id); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>
                <Poster item={i} k={k}>
                  <span className="st">{(() => { const I = STATUS_ICON[i.status]; return <I size={14} /> })()}</span>
                  {i.replay === 'Sí' && <span className="rp" title="Rejugado"><RotateCcw size={13} /></span>}
                  {i.score != null && <span className="sc" style={{ "--s": i.score + "%" }}>{i.score}</span>}
                </Poster>
                <b>{i.title || 'Sin título'}</b>
                <small>{c.sub(i) || '\u00a0'}</small>
              </button>
              {!readOnly && <button className="cedit" title="Editar" onClick={() => setEdit(i.id)}><Pencil size={14} /></button>}
            </div>
          ))}
          {!list.length && items.length > 0 && <p className="muted nores">Sin resultados con estos filtros.</p>}
        </div>
        </>)}
      </div>

      {!readOnly && edit && (edit === 'new' || editing) && (
        <Drawer k={k} item={editing} onSave={save} onDelete={() => { onDelete(editing.id); setEdit(null) }} onClose={() => setEdit(null)} />
      )}
    </main>
  )
}
