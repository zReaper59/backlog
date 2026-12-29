// Fusión a tres bandas: base = lo último sincronizado, local = este navegador, remote = GitHub.
// Gana el lado que haya cambiado; si cambiaron los dos lo mismo, gana este navegador.
const stable = v => JSON.stringify(v, (_, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(k => [k, x[k]])) : x)
export const same = (a, b) => stable(a) === stable(b)
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v)
const hasIds = a => Array.isArray(a) && a.every(x => isObj(x) && x.id != null)

export function merge3(base, local, remote) {
  if (same(local, remote) || same(remote, base)) return local
  if (same(local, base)) return remote
  if (hasIds(local) && hasIds(remote)) {
    const map = a => new Map((hasIds(a) ? a : []).map(x => [x.id, x]))
    const [b, l, r] = [map(base), map(local), map(remote)]
    return [...new Set([...l.keys(), ...r.keys()])].map(id => merge3(b.get(id), l.get(id), r.get(id))).filter(x => x !== undefined)
  }
  if (isObj(local) && isObj(remote)) {
    const keys = new Set([...Object.keys(local), ...Object.keys(remote)])
    return Object.fromEntries([...keys].map(k => [k, merge3(base?.[k], local[k], remote[k])]).filter(([, v]) => v !== undefined))
  }
  if (Array.isArray(local) && Array.isArray(remote) && local.length === remote.length)
    return local.map((x, i) => merge3(base?.[i], x, remote[i]))
  return local
}
