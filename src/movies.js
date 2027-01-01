// Director y duración de una película con Wikidata (gratis, sin clave, permite CORS con origin=*)
const API = 'https://www.wikidata.org/w/api.php'
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
const call = async params => {
  const r = await fetch(`${API}?${new URLSearchParams({ format: 'json', origin: '*', ...params })}`)
  if (!r.ok) throw new Error('Wikidata')
  return r.json()
}
const first = (claims, p) => {
  const l = claims?.[p] || []
  return l.find(c => c.rank === 'preferred') || l[0]
}
const UNIT = { Q7727: 1, Q25235: 60, Q11574: 1 / 60 } // minuto, hora, segundo

export async function movieInfo(title, year) {
  // Se busca en español e inglés y se juntan los resultados
  const found = await Promise.all(['es', 'en'].map(language => call({ action: 'wbsearchentities', search: title, language, uselang: language, type: 'item', limit: '15' }).then(j => j.search || [])))
  const cands = [...new Map(found.flat().map(x => [x.id, x])).values()]
  if (!cands.length) return null

  const { entities = {} } = await call({ action: 'wbgetentities', ids: cands.map(c => c.id).join('|'), props: 'claims|labels', languages: 'es|en' })
  const films = cands.map(c => {
    const e = entities[c.id]
    const cl = e?.claims || {}
    const time = first(cl, 'P577')?.mainsnak?.datavalue?.value?.time // +2023-07-19T00:00:00Z
    const dur = first(cl, 'P2047')?.mainsnak?.datavalue?.value
    const dirs = (cl.P57 || []).map(x => x.mainsnak?.datavalue?.value?.id).filter(Boolean)
    return {
      id: c.id, label: e?.labels?.es?.value || e?.labels?.en?.value || c.label, desc: c.description || '',
      year: time ? +time.slice(1, 5) : 0, dirs,
      minutes: dur ? Math.round(Math.abs(+dur.amount) * (UNIT[String(dur.unit).split('/').pop()] || 0)) : 0,
    }
  })
    // Solo obras con pinta de película: director o duración, y fecha de estreno
    .filter(f => f.year && (f.dirs.length || f.minutes) && /pel[ií]cula|film|movie|cortometraje|short|animaci|anime/i.test(f.desc || 'film'))

  const t = norm(title)
  const byName = films.filter(f => norm(f.label) === t)
  const pool = byName.length ? byName : films.filter(f => norm(f.label).includes(t) || t.includes(norm(f.label)))
  const m = (year && pool.find(f => f.year === +year)) || (year && pool.find(f => Math.abs(f.year - year) <= 1)) || (!year ? pool[0] : null)
  if (!m) return null

  let director = ''
  if (m.dirs.length) {
    const { entities: d = {} } = await call({ action: 'wbgetentities', ids: m.dirs.slice(0, 3).join('|'), props: 'labels', languages: 'es|en' })
    director = m.dirs.slice(0, 3).map(id => d[id]?.labels?.es?.value || d[id]?.labels?.en?.value).filter(Boolean).join(', ')
  }
  return { director, minutes: m.minutes, name: m.label, year: m.year }
}
