import { useEffect, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { CATS, KEYS, normalize } from '../data.js'
import { api } from '../api.js'
import { go } from '../route.js'
import Category from './Category.jsx'

export default function Friends({ friend, sub, view }) {
  const [list, setList] = useState(null)
  const [name, setName] = useState('')
  const [err, setErr] = useState('')
  const [profile, setProfile] = useState(null) // { user, data, tiers }
  const k = KEYS.includes(sub) ? sub : 'games'
  const open = profile && profile.user === friend ? profile : null

  const reload = () => api.friends().then(setList).catch(() => setList([]))
  useEffect(() => { reload() }, [])

  useEffect(() => {
    setErr('')
    if (!friend) return setProfile(null)
    api.profile(friend).then(p => setProfile({ ...p, data: normalize(p.data) })).catch(x => setErr(x.message))
  }, [friend])

  if (friend && !open && !err) return null
  if (open) {
    return (
      <>
        <div className="friendbar">
          <button className="btn ghost" onClick={() => go('friends')}><ArrowLeft size={16} />Amigos</button>
          <h2>Backlog de {open.user}</h2>
          <div className="viewsw">
            {KEYS.map(x => { const I = CATS[x].Icon; return <button key={x} className={k === x ? 'on' : ''} onClick={() => go('friends', friend, x)}><I size={15} />{CATS[x].name}</button> })}
          </div>
        </div>
        <Category key={open.user + k} k={k} items={open.data[k] || []} tiers={open.tiers} view={view === 'tierlist' ? 'tier' : 'list'} setView={v => go('friends', friend, k, v === 'tier' && 'tierlist')} readOnly />
      </>
    )
  }
  return (
    <main className="page">
      <div className="inner">
        <h1 className="hero-title" style={{ fontSize: 'clamp(32px,4vw,56px)', margin: '0 0 18px' }}>Amigos</h1>
        {err && <div className="autherr">{err}</div>}
        <div className="flist">
          {(list || []).map(f => (
            <div className="fcard" key={f.user}>
              <button className="fmain" onClick={() => go('friends', f.user)}>
                <span className="avatar">{f.user[0].toUpperCase()}</span>
                <b>{f.user}</b>
                <small>{!f.published ? 'Aún no ha publicado su backlog' : KEYS.map(x => `${f.counts[x] || 0} ${CATS[x].noun}`).join(' · ')}</small>
              </button>
            </div>
          ))}
          {list && !list.length && <p className="muted">No hay más usuarios en users.json.</p>}
        </div>
      </div>
    </main>
  )
}
