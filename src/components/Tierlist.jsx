import { useState } from 'react'
import { RotateCcw, Plus, Trash2 } from 'lucide-react'
import { CATS, itemAccent } from '../data.js'
import { Poster } from './Poster.jsx'

const DEFAULT_ROWS = [['S', 8], ['A', 40], ['B', 90], ['C', 150], ['D', 210]]
const mkRows = () => DEFAULT_ROWS.map(([name, h], n) => ({ id: 't' + n, name, hue: h, items: [] }))

export default function Tierlist({ k, items, tiers = {}, setTiers, readOnly }) {
  const c = CATS[k]
  const [drag, setDrag] = useState(null)
  const [over, setOver] = useState(null)
  const rows = tiers[k] || mkRows()
  const byId = Object.fromEntries(items.map(i => [i.id, i]))

  const clean = rows.map(r => ({ ...r, items: r.items.filter(id => byId[id]) }))
  const placed = new Set(clean.flatMap(r => r.items))
  const pool = items.filter(i => !placed.has(i.id))
  const setRows = fn => setTiers(a => ({ ...a, [k]: fn(clean) }))

  // rowId: null = pool; beforeId: insertar antes de este elemento
  const drop = (rowId, beforeId) => {
    if (!drag || readOnly) return
    setRows(rs => rs.map(r => {
      const l = r.items.filter(id => id !== drag)
      if (r.id !== rowId) return { ...r, items: l }
      const at = beforeId && beforeId !== drag ? l.indexOf(beforeId) : -1
      at < 0 ? l.push(drag) : l.splice(at, 0, drag)
      return { ...r, items: l }
    }))
    setDrag(null); setOver(null)
  }
  const dz = (id, before) => ({
    onDragOver: e => { e.preventDefault(); e.stopPropagation(); setOver(id) },
    onDrop: e => { e.preventDefault(); e.stopPropagation(); drop(id, before) },
    // En táctil no hay arrastrar: se toca una portada y luego su destino
    onClick: e => { e.stopPropagation(); if (drag) drop(id, before) },
  })
  const chip = i => (
    <div key={i.id} className={`tchip ${drag === i.id ? 'drag' : ''}`} draggable={!readOnly} title={i.title} style={itemAccent(i)}
      onDragStart={e => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', i.id); setDrag(i.id) }}
      onDragEnd={() => { setDrag(null); setOver(null) }} {...dz(rowOf(i.id), i.id)}
      onClick={e => { e.stopPropagation(); if (readOnly) return; if (!drag) setDrag(i.id); else if (drag === i.id) setDrag(null); else drop(rowOf(i.id), i.id) }}>
      <Poster item={i} k={k} />
    </div>
  )
  const rowOf = id => clean.find(r => r.items.includes(id))?.id ?? null
  const upd = (id, patch) => setRows(rs => rs.map(r => (r.id === id ? { ...r, ...patch } : r)))
  const del = id => setRows(rs => rs.filter(r => r.id !== id))
  const add = () => setRows(rs => [...rs, { id: 't' + Date.now(), name: 'Nuevo', hue: (rs.length * 55) % 360, items: [] }])
  const reset = () => { if (confirm('¿Reiniciar la tierlist de ' + c.noun + '?')) setTiers(a => ({ ...a, [k]: mkRows() })) }

  return (
    <section className="tier" style={{ '--tr': c.ratio }}>
      <div className="tierbar">
        <h2>Tierlist · {c.name}</h2>
        <p className="muted">{readOnly ? 'Tierlist de solo lectura.' : 'Arrastra una portada, o tócala y después toca el nivel. Sobre otra portada, se coloca antes.'}</p>
        {!readOnly && <div className="tools">
          <button className="btn ghost" onClick={add}><Plus size={16} />Nivel</button>
          <button className="btn ghost" onClick={reset}><RotateCcw size={16} />Reiniciar</button>
        </div>}
      </div>
      <div className="tiers">
        {clean.map(r => (
          <div className="trow" key={r.id}>
            <div className="tlabel" style={{ background: `hsl(${r.hue} 42% 52%)` }}>
              <input value={r.name} maxLength={12} readOnly={readOnly} onChange={e => upd(r.id, { name: e.target.value })} />
              {!readOnly && <div className="tctl">
                <input type="range" min="0" max="360" value={r.hue} title="Color" onChange={e => upd(r.id, { hue: +e.target.value })} />
                <button title="Eliminar nivel" onClick={() => del(r.id)}><Trash2 size={13} /></button>
              </div>}
            </div>
            <div className={`tdrop ${over === r.id ? 'over' : ''}`} {...dz(r.id, null)} onDragLeave={() => setOver(null)}>
              {r.items.map(id => chip(byId[id]))}
            </div>
          </div>
        ))}
      </div>
      <div className="tpool">
        <h3>Sin clasificar <em>{pool.length}</em></h3>
        <div className={`tdrop ${over === null && drag ? 'over' : ''}`} {...dz(null, null)}>
          {pool.map(chip)}
          {!pool.length && <span className="muted">Todo clasificado.</span>}
        </div>
      </div>
    </section>
  )
}
