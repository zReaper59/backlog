import { useRef } from 'react'
import { LayoutGrid, Download, Upload, Sun, Moon, Users, LogOut, CloudUpload, CloudDownload } from 'lucide-react'
import { CATS, KEYS } from '../data.js'

export default function Header({ tab, setTab, theme, setTheme, onExport, onImport, user, onLogout, onPublish, onPull }) {
  const file = useRef(null)
  const tabs = [['home', 'Inicio', LayoutGrid, 238], ...KEYS.map(k => [k, CATS[k].name, CATS[k].Icon, CATS[k].h]), ['friends', 'Amigos', Users, 160]]
  return (
    <header className="header">
      <button className="logo" onClick={() => setTab('home')}><i />backlog</button>
      <nav className="tabs">
        {tabs.map(([id, label, Icon, h]) => (
          <button key={id} className={tab === id ? 'on' : ''} style={{ '--nc': `hsl(${h} 42% 58%)` }} onClick={() => setTab(id)}>
            <Icon size={17} /><span>{label}</span>
          </button>
        ))}
      </nav>
      <div className="hactions">
        <span className="whoami">{user}</span>
        <button className="ibtn" title="Cargar mi backlog desde GitHub" onClick={onPull}><CloudDownload size={18} /></button>
        <button className="ibtn" title="Publicar en GitHub" onClick={onPublish}><CloudUpload size={18} /></button>
        <button className="ibtn" title="Exportar copia" onClick={onExport}><Download size={18} /></button>
        <button className="ibtn" title="Importar copia" onClick={() => file.current.click()}><Upload size={18} /></button>
        <button className="ibtn" title="Modo claro/oscuro" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <button className="ibtn" title="Cerrar sesión" onClick={onLogout}><LogOut size={18} /></button>
        <input ref={file} type="file" accept=".json" hidden onChange={e => { onImport(e.target.files[0]); e.target.value = '' }} />
      </div>
    </header>
  )
}
