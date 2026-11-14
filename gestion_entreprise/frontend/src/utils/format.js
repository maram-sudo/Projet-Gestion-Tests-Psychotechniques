export function uid(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now()
    .toString(36)
    .slice(-3)}`
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

export function addDaysISO(days) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date.toISOString().slice(0, 10)
}

export function formatDate(value) {
  if (!value) return '—'
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date)
}

export function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

export function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())
}

export function generateKey() {
  const block = () =>
    Math.random().toString(36).toUpperCase().slice(2, 6).padEnd(4, 'X')
  return `PSY-${block()}-${block()}`
}

export function plural(count, singular, pluralForm = `${singular}s`) {
  return count > 1 ? pluralForm : singular
}
