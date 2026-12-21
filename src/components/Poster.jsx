import { CATS, STATUS_ICON, itemAccent } from '../data.js'

// Redimensiona y comprime las portadas con un proxy gratuito con caché (images.weserv.nl)
export const fast = (u, w = 600, h = 900) => /^https?:/.test(u) ? `https://images.weserv.nl/?url=${encodeURIComponent(u)}&w=${w}&h=${h}&fit=cover&output=webp&q=85` : u

export function Poster({ item, k, className = '', style, children }) {
  const { Icon } = CATS[k]
  const img = item.img ? { backgroundImage: `url("${fast(item.img, 600, k === 'music' ? 600 : 900).replace(/"/g, '%22')}")` } : null
  return (
    <div className={`poster ${className}`} style={{ '--ratio': CATS[k].ratio, ...itemAccent(item), ...img, ...style }}>
      {!item.img && <Icon className="poster-wm" />}
      {children}
    </div>
  )
}

export function StatusPill({ status, k }) {
  const Icon = STATUS_ICON[status]
  return <span className={`status st-${status}`}><Icon size={15} />{CATS[k].verbs[status]}</span>
}

export function Ring({ score, size = 140 }) {
  const has = score != null && score !== ''
  return (
    <div className={`score ${has ? '' : 'none'}`} style={{ '--size': size }} key={score}>
      <div className="snum"><b>{has ? score : '—'}</b><em>{has ? '/100' : 'sin nota'}</em></div>
      <div className="sbar"><i style={{ width: has ? `${score}%` : 0 }} /></div>
    </div>
  )
}
