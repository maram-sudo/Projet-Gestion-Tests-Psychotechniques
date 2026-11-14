import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, KeyRound, Loader2, ShieldCheck } from 'lucide-react'
import { apiErrorMessage } from '../api/client'
import Logo from '../components/Logo'
import Field from '../components/Field'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { DEMO_KEY } from '../data/seed'

export default function Login() {
  const { isAuthenticated, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()
  const [cle, setCle] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (isAuthenticated) {
    return <Navigate to="/tableau-de-bord" replace />
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const value = cle.trim()

    if (!value) {
      setError('Veuillez saisir votre clé entreprise.')
      toast.error('Champ obligatoire', 'La clé entreprise est requise.')
      return
    }

    if (value.length < 4) {
      setError('La clé entreprise doit contenir au moins 4 caractères.')
      toast.error('Clé invalide', 'Vérifiez la clé transmise par votre administrateur.')
      return
    }

    setError('')
    setLoading(true)
    const target = location.state?.from || '/tableau-de-bord'

    try {
      await login(value.toUpperCase())
      toast.success('Connexion réussie', 'Bienvenue dans votre espace Entreprise (RH).')
      navigate(target, { replace: true })
    } catch (requestError) {
      const message = apiErrorMessage(
        requestError,
        'Connexion impossible. Réessayez.',
      )
      setError(message)
      toast.error('Connexion impossible', message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login">
      <aside className="login-aside">
        <div className="login-aside-brand">
          <Logo variant="light" />
        </div>

        <div className="login-hero">
          <span className="login-hero-rule" />
          <h1 className="login-hero-title">
            Plateforme de Gestion de
            <br />
            Tests Psychotechniques
          </h1>
        </div>

        <div className="login-aside-foot">
          <KeyRound size={13} strokeWidth={1.7} />
          Accès par clé entreprise
        </div>
      </aside>

      <main className="login-main">
        <div className="login-panel">
          <div className="login-panel-brand">
            <Logo tagline />
          </div>

          <h2 className="login-title">Connexion entreprise</h2>
          <p className="login-subtitle">
            Saisissez votre clé entreprise pour accéder au module Entreprise
            (RH).
          </p>

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <Field
              label="Clé entreprise"
              htmlFor="cle-entreprise"
              error={error}
            >
              <input
                id="cle-entreprise"
                name="cle"
                type="text"
                className={`input ${error ? 'invalid' : ''}`.trim()}
                placeholder="Saisir votre clé entreprise"
                value={cle}
                onChange={(event) => {
                  setCle(event.target.value)
                  if (error) setError('')
                }}
                autoComplete="off"
                autoFocus
                aria-invalid={Boolean(error)}
              />
            </Field>

            <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
              {loading ? (
                <>
                  Connexion...
                  <Loader2 size={15} className="spin" />
                </>
              ) : (
                <>
                  Se connecter
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          <div className="login-demo">
            <ShieldCheck size={12} />
            Clé de démonstration
            <code>{DEMO_KEY}</code>
          </div>
        </div>
      </main>
    </div>
  )
}
