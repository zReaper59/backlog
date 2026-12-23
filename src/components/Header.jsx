import { LayoutGrid, Sun, Moon, Users, LogOut, CloudUpload, Brain } from 'lucide-react'
import { CATS, KEYS } from '../data.js'
import logo from '../assets/logo.jpg'

export default function Header({ tab, setTab, theme, setTheme, user, onLogout, onPublish }) {
  const tabs = [['home', 'Inicio', LayoutGrid, 238], ...KEYS.map(k => [k, CATS[k].name, CATS[k].Icon, CATS[k].h]), ['phrases', 'Inteligencia', Brain, 280], ['friends', 'Amigos', Users, 160]]
  return (
    <header className="header">
      <button className="logo" onClick={() => setTab('home')}><img src={logo} alt="backlog" />backlog</button>
      <nav className="tabs">
        {tabs.map(([id, label, Icon, h]) => (
          <button key={id} className={tab === id ? 'on' : ''} style={{ '--nc': `hsl(${h} 42% 58%)` }} onClick={() => setTab(id)} aria-label={label}>
            <Icon size={17} /><span>{label}</span>
          </button>
        ))}
      </nav>
      <div className="hactions">
        <span className="whoami">{user}</span>
        <button className="ibtn" title="Sincronizar" onClick={onPublish}><CloudUpload size={18} /></button>
        <button className="ibtn" title="Modo claro/oscuro" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <button className="ibtn" title="Cerrar sesión" onClick={onLogout}><LogOut size={18} /></button>
      </div>
    </header>
  )
}
