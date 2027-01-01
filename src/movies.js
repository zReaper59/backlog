// Director y duración de una película con la búsqueda pública de iTunes (gratis, sin clave)
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()

export async function movieInfo(title, year) {
  const r = await fetch(`https://itunes.apple.com/search?media=movie&entity=movie&country=es&limit=15&term=${encodeURIComponent(title)}`)
  if (!r.ok) throw new Error('iTunes')
  const { results = [] } = await r.json()
  const yr = m => +String(m.releaseDate || '').slice(0, 4)
  const t = norm(title)
  const named = results.filter(m => norm(m.trackName) === t || norm(m.trackName).startsWith(t))
  const pool = named.length ? named : results
  const m = (year && pool.find(x => yr(x) === +year)) || (named[0] && (!year || Math.abs(yr(named[0]) - year) <= 1) ? named[0] : null)
  if (!m) return null
  return {
    director: m.artistName || '',
    minutes: m.trackTimeMillis ? Math.round(m.trackTimeMillis / 60000) : 0,
    name: m.trackName,
    year: yr(m) || '',
  }
}
