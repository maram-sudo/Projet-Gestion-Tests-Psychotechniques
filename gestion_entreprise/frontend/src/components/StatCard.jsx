export default function StatCard({ label, value, suffix, hint, icon: Icon }) {
  return (
    <article className="stat-card card">
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        {Icon && (
          <span className="stat-icon">
            <Icon size={16} strokeWidth={1.7} />
          </span>
        )}
      </div>
      <p className="stat-value">
        {value}
        {suffix && <small>{suffix}</small>}
      </p>
      {hint && <p className="stat-hint">{hint}</p>}
    </article>
  )
}
