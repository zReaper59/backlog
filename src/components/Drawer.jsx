import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { X, Check, Trash2 } from 'lucide-react'
import { CATS, STATUS_KEYS, itemAccent, catAccent, today, fmtDur } from '../data.js'
import { seriesMinutes } from '../tvmaze.js'
import { movieInfo } from '../movies.js'
import { Poster } from './Poster.jsx'

const blank = { title: '', status: 'pending', score: '' }

export default function Drawer({ k, item, onSave, onDelete, onClose }) {
  const c = CATS[k]
  const [d, setD] = useState(() => ({ ...blank, ...item, score: item?.score ?? '' }))
  const set = (n, v) => setD(p => ({ ...p, [n]: v }))

  useEffect(() => {
    const esc = e => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])

  const changeStatus = v => setD(p => ({
    ...p, status: v,
    start: (v === 'doing' || v === 'done') && !p.start ? today() : p.start,
    end: v === 'done' && !p.end ? today() : p.end,
  }))

  // Búsqueda automática: series (minutos vistos hasta T/E) y películas (director y duración)
  const [tv, setTv] = useState({ busy: false, msg: '' })
  const keyOf = x => k === 'series' ? [x.title, x.season, x.episode, x.status].join('|') : [x.title, x.year].join('|')
  const lookup = async x => {
    if (k === 'series') {
      const r = await seriesMinutes(x.title.trim(), x.season, x.episode, x.status)
      return r && { patch: { watchedMin: r.minutes, tvName: r.name, lookupKey: keyOf(x), totalSeasons: x.totalSeasons || r.seasons || '' }, msg: `${fmtDur(r.minutes)} vistos · TVmaze: «${r.name}»` }
    }
    const r = await movieInfo(x.title.trim(), x.year)
    return r && { patch: { director: r.director || x.director || '', runtime: r.minutes || x.runtime || '', year: x.year || r.year, lookupKey: keyOf(x) }, msg: `${r.director || 'Sin director'} · ${r.minutes ? fmtDur(r.minutes) : 'sin duración'} · Wikidata: «${r.name}» (${r.year})` }
  }
  const calc = async () => {
    if (!d.title?.trim()) return setTv({ busy: false, msg: 'Escribe primero el título.' })
    setTv({ busy: true, msg: '' })
    try {
      const r = await lookup(d)
      if (!r) return setTv({ busy: false, msg: 'No he encontrado esa ' + (k === 'series' ? 'serie.' : 'película. Prueba a poner el año.') })
      setD(x => ({ ...x, ...r.patch }))
      setTv({ busy: false, msg: r.msg })
    } catch { setTv({ busy: false, msg: 'No se pudo conectar.' }) }
  }

  const submit = async e => {
    e.preventDefault()
    let out = { ...d, score: d.score === '' || d.score == null ? null : Math.max(0, Math.min(100, +d.score)) }
    if (out.img !== item?.img) { delete out.hue; delete out.sat }
    const auto = k === 'series' ? true : k === 'movies' && (!out.director || !out.runtime)
    if (auto && out.title?.trim() && out.lookupKey !== keyOf(out)) {
      setTv({ busy: true, msg: 'Buscando…' })
      try { const r = await lookup(out); if (r) out = { ...out, ...r.patch } } catch { /* se guarda igualmente */ }
    }
    onSave(out)
  }

  const input = (n, l, type = 'text', ph = '', cls = '') => (
    <label className={cls}>{l}
      <input type={type} value={d[n] ?? ''} placeholder={ph} onChange={e => set(n, e.target.value)} />
    </label>
  )

  return createPortal(
    <div className="overlay" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <form className="drawer" style={item ? itemAccent(d) : catAccent(k)} onSubmit={submit}>
        <div className="dhead">
          <span className="ti"><c.Icon size={22} /></span>
          <div><small>{c.name}</small><h3>{item ? 'Editar elemento' : 'Nuevo elemento'}</h3></div>
          <button type="button" className="ibtn" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="dbody">
          <div className="dtop">
            <Poster item={d} k={k} className="dposter" />
            <div className="dtitle">
              {input('title', 'Título', 'text', 'Nombre…')}
              <label>Estado
                <select value={d.status} onChange={e => changeStatus(e.target.value)}>
                  {STATUS_KEYS.map(s => <option key={s} value={s}>{c.verbs[s]}</option>)}
                </select>
              </label>
            </div>
          </div>
          <div className="grid2">
            <label className="full">Nota (0-100)
              <div className="range">
                <input type="range" min="0" max="100" value={d.score === '' ? 0 : d.score} onChange={e => set('score', e.target.value)} />
                <input type="number" min="0" max="100" value={d.score} placeholder="—" onChange={e => set('score', e.target.value)} />
              </div>
            </label>
            {input('start', 'Fecha de inicio', 'date')}
            {input('end', 'Fecha de fin', 'date')}
            {c.fields.map(([n, l, t, x]) => t === 'hm' ? (
              <label key={n}>{l}
                <div className="hm">
                  <input type="number" min="0" placeholder="h" value={Math.floor((+d[n] || 0) / 60) || ''} onChange={e => set(n, (+e.target.value || 0) * 60 + ((+d[n] || 0) % 60) || '')} />
                  <input type="number" min="0" max="59" placeholder="min" value={(+d[n] || 0) % 60 || ''} onChange={e => set(n, Math.floor((+d[n] || 0) / 60) * 60 + (+e.target.value || 0) || '')} />
                </div>
              </label>
            ) : t === 'select' ? (
              <label key={n}>{l}
                {/* La plataforma empieza vacía (no se marca una por defecto) y conserva valores antiguos escritos a mano */}
                <select value={d[n] ?? (n === 'platform' ? '' : x[0])} onChange={e => set(n, e.target.value)}>
                  {n === 'platform' && <option value="">—</option>}
                  {d[n] && !x.includes(d[n]) && <option>{d[n]}</option>}
                  {x.map(o => <option key={o}>{o}</option>)}
                </select>
              </label>
            ) : <span key={n} style={{ display: 'contents' }}>{input(n, l, t, x)}</span>)}
            {(k === 'series' || k === 'movies') && (
              <div className="full tvbox">
                <button type="button" className="btn ghost" onClick={calc} disabled={tv.busy}>{tv.busy ? 'Buscando…' : k === 'series' ? 'Calcular tiempo visto' : 'Buscar director y duración'}</button>
                <span>{tv.msg || (k === 'series' ? (d.watchedMin ? `${fmtDur(d.watchedMin)} vistos${d.tvName ? ` · TVmaze: «${d.tvName}»` : ''}` : 'Se calcula solo al guardar, con TVmaze.') : 'Se rellena solo al guardar si faltan. Poner el año ayuda.')}</span>
              </div>
            )}
            {input('img', 'URL de portada (opcional)', 'url', 'https://…', 'full')}
            <label className="full">Notas
              <textarea rows="3" value={d.note ?? ''} placeholder="Opiniones, por qué lo quieres, recomendado por…" onChange={e => set('note', e.target.value)} />
            </label>
          </div>
        </div>
        <div className="dfoot">
          {item ? <button type="button" className="btn danger" onClick={() => confirm('¿Eliminar este elemento?') && onDelete()}><Trash2 size={16} />Eliminar</button> : <span />}
          <div>
            <button type="button" className="btn ghost" onClick={onClose}>Cancelar</button>
            <button className="btn"><Check size={16} />Guardar</button>
          </div>
        </div>
      </form>
    </div>,
    document.body,
  )
}
