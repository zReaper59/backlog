import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { X, Check, Trash2 } from 'lucide-react'
import { CATS, STATUS_KEYS, itemAccent, catAccent, today } from '../data.js'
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

  const submit = e => {
    e.preventDefault()
    const out = { ...d, score: d.score === '' || d.score == null ? null : Math.max(0, Math.min(100, +d.score)) }
    if (out.img !== item?.img) { delete out.hue; delete out.sat }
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
            {c.fields.map(([n, l, t, x]) => t === 'select' ? (
              <label key={n}>{l}
                <select value={d[n] ?? x[0]} onChange={e => set(n, e.target.value)}>{x.map(o => <option key={o}>{o}</option>)}</select>
              </label>
            ) : <span key={n} style={{ display: 'contents' }}>{input(n, l, t, x)}</span>)}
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
