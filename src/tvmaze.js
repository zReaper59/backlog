// Duración de las series con TVmaze (API pública, gratuita y sin clave)
// Devuelve los minutos que ocupan los episodios hasta el punto indicado.
export async function seriesMinutes(title, season, episode, status) {
  const r = await fetch(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(title)}&embed=episodes`)
  if (r.status === 404) return null
  if (!r.ok) throw new Error('TVmaze')
  const show = await r.json()
  const eps = show._embedded?.episodes || []
  const fallback = show.averageRuntime || show.runtime || 0
  const S = +season || (+episode ? 1 : 0), E = +episode || 0
  const upto = status === 'done' && !S && !E ? eps : eps.filter(e => e.season < S || (e.season === S && e.number <= E))
  return {
    minutes: upto.reduce((a, e) => a + (e.runtime || fallback), 0),
    name: show.name,
    seasons: eps.reduce((a, e) => Math.max(a, e.season), 0),
  }
}
