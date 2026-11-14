import { useEffect, useState } from 'react'
import { ClipboardList, Target, Users } from 'lucide-react'
import { api } from '../api/client'
import StatCard from '../components/StatCard'
import { useData } from '../context/DataContext'
import { plural } from '../utils/format'

export default function Dashboard() {
  const { tests, invitations, results } = useData()
  const [stats, setStats] = useState(null)

  useEffect(() => {
    let active = true
    api
      .get('/dashboard/stats')
      .then((response) => {
        if (active) setStats(response.data)
      })
      .catch(() => {
        // Les indicateurs restent calculés à partir des données chargées.
      })
    return () => {
      active = false
    }
  }, [tests, invitations, results])

  const published = tests.filter((test) => test.statut === 'publié').length
  const accepted = invitations.filter((item) => item.statut === 'Acceptée').length
  const success = results.filter((result) => {
    const test = tests.find((item) => item.id === result.testId)
    return test ? result.score >= test.scoreMinimum : false
  }).length
  const rate = results.length ? Math.round((success / results.length) * 100) : 0

  const view = stats ?? {
    totalTests: tests.length,
    publishedTests: published,
    totalCandidates: invitations.length,
    acceptedInvitations: accepted,
    totalResults: results.length,
    successCount: success,
    successRate: rate,
  }

  return (
    <div className="page">
      <div className="page-head">
        <h1 className="page-title">Tableau de bord</h1>
      </div>

      <div className="stats-grid">
        <StatCard
          label="Tests"
          value={view.totalTests}
          icon={ClipboardList}
          hint={`${view.publishedTests} ${plural(
            view.publishedTests,
            'test publié',
            'tests publiés',
          )}`}
        />
        <StatCard
          label="Candidats"
          value={view.totalCandidates}
          icon={Users}
          hint={`${view.acceptedInvitations} ${plural(
            view.acceptedInvitations,
            'invitation acceptée',
            'invitations acceptées',
          )}`}
        />
        <StatCard
          label="Taux de réussite"
          value={view.successRate}
          suffix="%"
          icon={Target}
          hint={
            view.totalResults
              ? `${view.successCount} résultat${
                  view.successCount > 1 ? 's' : ''
                } sur ${view.totalResults} au-dessus du seuil`
              : 'Aucun résultat disponible'
          }
        />
      </div>
    </div>
  )
}
