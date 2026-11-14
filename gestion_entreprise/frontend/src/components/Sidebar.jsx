import { NavLink, useNavigate } from 'react-router-dom'
import {
  ChartColumn,
  FileText,
  LayoutGrid,
  ListChecks,
  LogOut,
  Mail,
  RefreshCw,
} from 'lucide-react'
import Logo from './Logo'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'

const LINKS = [
  { to: '/tableau-de-bord', label: 'Tableau de bord', icon: LayoutGrid },
  { to: '/tests', label: 'Tests', icon: FileText },
  { to: '/questions', label: 'Questions', icon: ListChecks },
  { to: '/invitations', label: 'Invitations', icon: Mail },
  { to: '/resultats', label: 'Résultats', icon: ChartColumn },
]

export default function Sidebar({ open, onClose }) {
  const { logout } = useAuth()
  const { resetDemo } = useData()
  const toast = useToast()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    toast.success('Déconnexion réussie', 'À bientôt sur PsyTech Pro.')
    navigate('/connexion', { replace: true })
  }

  const handleReset = async () => {
    const seeded = await resetDemo()
    if (!seeded) return
    toast.success('Démo réinitialisée', 'Les données de démonstration ont été restaurées.')
  }

  return (
    <>
      <aside className={`sidebar ${open ? 'open' : ''}`.trim()}>
        <div className="sidebar-brand">
          <Logo tagline />
        </div>

        <div className="sidebar-account">
          <p className="sidebar-account-name">Entreprise (RH)</p>
          <p className="sidebar-account-desc">Gestion des tests psychotechniques</p>
        </div>

        <nav className="sidebar-nav" aria-label="Navigation principale">
          {LINKS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `nav-link ${isActive ? 'active' : ''}`.trim()
              }
              onClick={onClose}
            >
              <Icon size={16} strokeWidth={1.7} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-utility"
            onClick={handleReset}
          >
            <RefreshCw size={14} strokeWidth={1.7} />
            Réinitialiser la démo
          </button>
          <button type="button" className="sidebar-logout" onClick={handleLogout}>
            <LogOut size={16} strokeWidth={1.7} />
            Se déconnecter
          </button>
        </div>
      </aside>
      {open && (
        <button
          type="button"
          className="sidebar-backdrop show"
          aria-label="Fermer le menu"
          onClick={onClose}
        />
      )}
    </>
  )
}
