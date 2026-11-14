const STYLES = {
  publié: 'badge-teal',
  brouillon: 'badge-gray',
  Acceptée: 'badge-teal',
  Envoyée: 'badge-navy',
  'En attente': 'badge-amber',
  Expirée: 'badge-red',
  Réussi: 'badge-teal',
  Échoué: 'badge-red',
}

export default function StatusBadge({ status, dot = false }) {
  return (
    <span className={`badge ${STYLES[status] ?? 'badge-gray'}`}>
      {dot && <span className="badge-dot" />}
      {status}
    </span>
  )
}
