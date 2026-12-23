import { useEffect, useState } from 'react'

// La pantalla actual vive en la URL (#/games/tierlist), así F5 y el botón Atrás la respetan.
// Se usa el hash porque GitHub Pages no sabe servir rutas como /games.
const read = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(s => { try { return decodeURIComponent(s) } catch { return s } })

export const go = (...parts) => { location.hash = '/' + parts.filter(Boolean).map(encodeURIComponent).join('/') }

export function useRoute() {
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const onChange = () => { setRoute(read()); window.scrollTo({ top: 0 }) }
    addEventListener('hashchange', onChange)
    return () => removeEventListener('hashchange', onChange)
  }, [])
  return route
}
