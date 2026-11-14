import { Menu } from 'lucide-react'

export default function Topbar({ current, onMenu }) {
  return (
    <header className="topbar">
      <button
        type="button"
        className="topbar-menu"
        onClick={onMenu}
        aria-label="Ouvrir le menu"
      >
        <Menu size={18} />
      </button>
      <div className="breadcrumb" aria-label="Fil d'Ariane">
        <span>Entreprise (RH)</span>
        <span className="breadcrumb-sep">/</span>
        <span className="crumb-current">{current}</span>
      </div>
    </header>
  )
}
