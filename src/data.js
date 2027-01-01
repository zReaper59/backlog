import { Gamepad2, Film, Tv, Headphones, Clock, Play, Check, X, Layers, Calendar, Monitor, BookOpen, RotateCcw } from 'lucide-react'

export const STORAGE_KEY = 'backlog'
export const STATUS_KEYS = ['pending', 'doing', 'done', 'drop']
export const STATUS_ICON = { all: Layers, pending: Clock, doing: Play, done: Check, drop: X }

// ratio: formato de portada. Vertical para todo salvo música (cuadrado de álbum)
export const CATS = {
  games: {
    name: 'Videojuegos', Icon: Gamepad2, h: 238, h2: 290, kick: 'Backlog', noun: 'videojuegos', ratio: '2 / 3', min: 150,
    verbs: { pending: 'Pendiente', doing: 'Jugando', done: 'Terminado', drop: 'Abandonado' },
    fields: [['platform', 'Plataforma', 'text', 'PC, PS5, Switch…'], ['genre', 'Género', 'text', 'RPG, Aventura…'], ['hours', 'Horas jugadas', 'number'], ['pct', 'Progreso %', 'number'], ['replay', 'Rejugado', 'select', ['No', 'Sí']], ['firstYear', 'Jugado por 1ª vez (año)', 'number', '2019']],
    sub: i => [i.platform, i.genre].filter(Boolean).join(' · '),
    meta: i => [i.hours && [Clock, `${i.hours} h jugadas`], i.pct && [Play, `${i.pct}% completado`], i.replay === 'Sí' && [RotateCcw, i.firstYear ? `Rejugado · 1ª vez en ${i.firstYear}` : 'Rejugado']].filter(Boolean),
  },
  movies: {
    name: 'Películas', Icon: Film, h: 8, h2: 40, kick: 'Watchlist', noun: 'películas', ratio: '2 / 3', min: 140,
    verbs: { pending: 'Por ver', doing: 'Viendo', done: 'Vista', drop: 'Abandonada' },
    fields: [['director', 'Director', 'text'], ['year', 'Año', 'number'], ['platform', 'Dónde verla', 'text', 'Netflix, cine…'], ['runtime', 'Duración', 'hm']],
    sub: i => [i.director, i.year].filter(Boolean).join(' · '),
    meta: i => [i.platform && [Monitor, i.platform], i.runtime && [Clock, fmtDur(i.runtime)]].filter(Boolean),
  },
  series: {
    name: 'Series', Icon: Tv, h: 165, h2: 205, kick: 'Watchlist', noun: 'series', ratio: '2 / 3', min: 140,
    verbs: { pending: 'Por ver', doing: 'Viendo', done: 'Terminada', drop: 'Abandonada' },
    fields: [['platform', 'Plataforma', 'text', 'HBO, Netflix…'], ['totalSeasons', 'Temporadas totales', 'number'], ['season', 'Temporada actual', 'number'], ['episode', 'Episodio actual', 'number']],
    sub: i => [i.platform, i.totalSeasons && `${i.totalSeasons} temporadas`].filter(Boolean).join(' · '),
    meta: i => [(i.season || i.episode) && [Play, `T${i.season || 1} · E${i.episode || 0}`], i.watchedMin && [Clock, `${fmtDur(i.watchedMin)} vistos`]].filter(Boolean),
  },
  music: {
    name: 'Música', Icon: Headphones, h: 38, h2: 350, kick: 'Playlist', noun: 'discos', ratio: '1 / 1', min: 170,
    verbs: { pending: 'Por escuchar', doing: 'Escuchando', done: 'Escuchado', drop: 'Descartado' },
    fields: [['artist', 'Artista', 'text'], ['kind', 'Tipo', 'select', ['Álbum', 'Single', 'EP', 'Playlist', 'Podcast']], ['year', 'Año', 'number'], ['listens', 'Nº de escuchas', 'number']],
    sub: i => [i.artist, i.kind].filter(Boolean).join(' · '),
    meta: i => [i.year && [Calendar, i.year], i.listens && [Headphones, `${i.listens} escuchas`]].filter(Boolean),
  },
  books: {
    name: 'Lectura', Icon: BookOpen, h: 95, h2: 140, kick: 'Biblioteca', noun: 'lecturas', ratio: '2 / 3', min: 140,
    verbs: { pending: 'Por leer', doing: 'Leyendo', done: 'Leído', drop: 'Abandonado' },
    fields: [['author', 'Autor', 'text'], ['genre', 'Género', 'text', 'Fantasía, Ensayo…'], ['pages', 'Páginas', 'number'], ['page', 'Página actual', 'number']],
    sub: i => [i.author, i.genre].filter(Boolean).join(' · '),
    meta: i => [i.pages && [BookOpen, `${i.pages} páginas`], i.page && [Play, i.pages ? `Página ${i.page} de ${i.pages}` : `Página ${i.page}`]].filter(Boolean),
  },
}
export const KEYS = Object.keys(CATS)

// 135 -> "2 h 15 min"
export const fmtDur = m => {
  m = Math.round(Number(m) || 0)
  const h = Math.floor(m / 60), r = m % 60
  return h && r ? `${h} h ${r} min` : h ? `${h} h` : `${r} min`
}
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
export const today = () => new Date().toISOString().slice(0, 10)
export const fmtDate = d => (d ? new Date(d + 'T00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : '')

const hash = s => { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h }
export const catAccent = k => ({ '--c': `hsl(${CATS[k].h} 48% var(--L))`, '--c2': `hsl(${CATS[k].h2} 48% var(--L))` })
export function itemAccent(i) {
  const h = i.hue ?? hash(i.title || 'x') % 360
  const s = Math.round((i.sat ?? 75) * .55)
  return { '--c': `hsl(${h} ${s}% var(--L))`, '--c2': `hsl(${(h + 45) % 360} ${s}% var(--L))` }
}

// Color dominante de una portada (solo si el servidor permite CORS)
export function extractHue(url) {
  return new Promise(resolve => {
    const im = new Image()
    im.crossOrigin = 'anonymous'
    im.onload = () => {
      try {
        const cv = document.createElement('canvas')
        cv.width = cv.height = 24
        const x = cv.getContext('2d')
        x.drawImage(im, 0, 0, 24, 24)
        const d = x.getImageData(0, 0, 24, 24).data
        let R = 0, G = 0, B = 0, W = 0
        for (let p = 0; p < d.length; p += 4) {
          const mx = Math.max(d[p], d[p + 1], d[p + 2]), mn = Math.min(d[p], d[p + 1], d[p + 2]), w = (mx - mn) ** 2 + 1
          R += d[p] * w; G += d[p + 1] * w; B += d[p + 2] * w; W += w
        }
        const r = R / W / 255, g = G / W / 255, b = B / W / 255
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b), df = mx - mn
        let h = 0
        if (df) { h = mx === r ? ((g - b) / df) % 6 : mx === g ? (b - r) / df + 2 : (r - g) / df + 4; h = Math.round((h * 60 + 360) % 360) }
        const l = (mx + mn) / 2, s = df ? df / (1 - Math.abs(2 * l - 1)) : 0
        resolve({ hue: h, sat: Math.round(Math.min(85, Math.max(55, s * 100))) })
      } catch { resolve(null) }
    }
    im.onerror = () => resolve(null)
    im.src = url
  })
}

const sample = o => ({ id: uid(), status: 'pending', score: null, ...o })
export function initialData() {
  return {
    games: [
      sample({ title: 'Hollow Knight', platform: 'Switch', genre: 'Metroidvania', status: 'doing', start: '2026-11-10', score: 88, pct: 45, hours: 22, note: 'Un clásico recomendado por todos.' }),
      sample({ title: 'Celeste', platform: 'PC', genre: 'Plataformas', score: 95, status: 'done', start: '2026-10-01', end: '2026-10-12' }),
    ],
    movies: [
      sample({ title: 'Blade Runner 2049', director: 'Denis Villeneuve', year: 2017, status: 'done', start: '2026-11-20', end: '2026-11-20', score: 92, note: 'Visualmente espectacular.' }),
      sample({ title: 'Dune: Parte Dos', director: 'Denis Villeneuve', year: 2024 }),
    ],
    series: [sample({ title: 'Severance', platform: 'Apple TV+', season: 1, episode: 4, totalSeasons: 2, status: 'doing', start: '2026-11-25' })],
    music: [
      sample({ title: 'Random Access Memories', artist: 'Daft Punk', kind: 'Álbum', year: 2013 }),
      sample({ title: 'Currents', artist: 'Tame Impala', kind: 'Álbum', year: 2015, status: 'done', score: 90 }),
    ],
    books: [sample({ title: 'Dune', author: 'Frank Herbert', genre: 'Ciencia ficción', pages: 688 })],
  }
}

// Normaliza datos antiguos (rating 1-5, emoji) y garantiza todas las categorías
export function normalize(raw) {
  const db = {}
  KEYS.forEach(k => {
    db[k] = (Array.isArray(raw?.[k]) ? raw[k] : []).map(({ rating, emoji, ...i }) => ({
      ...i,
      score: i.score !== undefined ? i.score : rating ? rating * 20 : null,
    }))
  })
  return db
}
export function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return normalize(JSON.parse(raw))
  } catch { /* datos corruptos: se reinicia */ }
  return initialData()
}

// Color fijo de cada persona; a un usuario nuevo se le asigna uno a partir del nombre
const USER_HUES = { reaper: 265, victor: 130, tristan: 355, paula: 190, belda: 38 }
export const userHue = n => USER_HUES[String(n).toLowerCase()] ?? hash(String(n)) % 360
