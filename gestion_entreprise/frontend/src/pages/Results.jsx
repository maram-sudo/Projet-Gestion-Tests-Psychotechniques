import { useRef, useState } from 'react'
import {
  CheckCircle2,
  Download,
  Eye,
  FileDown,
  FileText,
  Info,
  Search,
  SearchX,
  XCircle,
} from 'lucide-react'
import EmptyState from '../components/EmptyState'
import Field from '../components/Field'
import StatusBadge from '../components/StatusBadge'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { downloadCsv } from '../utils/csv'
import { formatDate, initials } from '../utils/format'

function escapeHtml(value) {
  return String(value ?? '').replace(
    /[&<>"']/g,
    (char) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[char],
  )
}

function slugify(value) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export default function Results() {
  const { results, tests, questions } = useData()
  const toast = useToast()

  const [selectedResultId, setSelectedResultId] = useState('')
  const [search, setSearch] = useState('')
  const [testFilter, setTestFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const detailsRef = useRef(null)

  const enriched = results.map((result) => {
    const test = tests.find((item) => item.id === result.testId)
    const seuil = test?.scoreMinimum ?? 0
    return {
      ...result,
      test,
      seuil,
      status: result.score >= seuil ? 'Réussi' : 'Échoué',
    }
  })

  const selectedResult =
    enriched.find((result) => result.id === selectedResultId) || null

  const detailAnswers = selectedResult
    ? selectedResult.answers.map((answer) => {
        const question = questions.find((item) => item.id === answer.questionId)
        return {
          ...answer,
          question,
          answerText: question?.options[answer.answerIndex] ?? '—',
          correctText: question ? question.options[question.correctIndex] : '—',
          points: question?.points ?? 0,
        }
      })
    : []

  const earned = detailAnswers
    .filter((answer) => answer.correct)
    .reduce((sum, answer) => sum + answer.points, 0)
  const available = detailAnswers.reduce((sum, answer) => sum + answer.points, 0)

  const filtered = enriched.filter((result) => {
    const term = search.trim().toLowerCase()
    const matchesSearch =
      !term ||
      result.candidat.toLowerCase().includes(term) ||
      result.email.toLowerCase().includes(term) ||
      (result.test?.titre ?? '').toLowerCase().includes(term)
    const matchesTest = testFilter === 'all' || result.testId === testFilter
    const matchesStatus =
      statusFilter === 'all' || result.status === statusFilter
    return matchesSearch && matchesTest && matchesStatus
  })

  const selectCandidate = (id) => {
    setSelectedResultId(id)
    window.setTimeout(() => {
      detailsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 30)
  }

  const resetFilters = () => {
    setSearch('')
    setTestFilter('all')
    setStatusFilter('all')
  }

  const handleExportCsv = () => {
    if (!selectedResult) return
    const rows = [
      ['Candidat', selectedResult.candidat],
      ['Email', selectedResult.email],
      ['Test', selectedResult.test?.titre ?? '—'],
      ['Date', formatDate(selectedResult.date)],
      ['Score', `${selectedResult.score} %`],
      ['Seuil de réussite', `${selectedResult.seuil} %`],
      ['Statut', selectedResult.status],
      [],
      [
        'Question',
        'Réponse du candidat',
        'Bonne réponse',
        'Points obtenus',
        'Points',
      ],
      ...detailAnswers.map((answer) => [
        answer.question?.enonce ?? 'Question supprimée',
        answer.answerText,
        answer.correctText,
        answer.correct ? answer.points : 0,
        answer.points,
      ]),
    ]
    downloadCsv(
      `resultat-${slugify(selectedResult.candidat)}.csv`,
      rows,
    )
    toast.success('Export CSV généré', 'Le fichier a été téléchargé.')
  }

  const handleExportPdf = () => {
    if (!selectedResult) return
    const printWindow = window.open('', '_blank', 'width=820,height=920')
    if (!printWindow) {
      toast.error(
        'Fenêtre bloquée',
        'Autorisez les fenêtres pop-up pour exporter en PDF.',
      )
      return
    }

    const answerRows = detailAnswers
      .map(
        (answer) => `
          <tr>
            <td>${escapeHtml(answer.question?.enonce ?? 'Question supprimée')}</td>
            <td>${escapeHtml(answer.answerText)}</td>
            <td>${escapeHtml(answer.correctText)}</td>
            <td>${answer.correct ? answer.points : 0} / ${answer.points}</td>
            <td style="color:${answer.correct ? '#0d918d' : '#d64545'}">
              ${answer.correct ? 'Correct' : 'Incorrect'}
            </td>
          </tr>`,
      )
      .join('')

    printWindow.document.write(`<!doctype html>
      <html lang="fr">
        <head>
          <meta charset="utf-8" />
          <title>Résultat — ${escapeHtml(selectedResult.candidat)}</title>
          <style>
            * { box-sizing: border-box; }
            body { font-family: 'Segoe UI', Arial, sans-serif; color: #1b2b49; padding: 36px; }
            h1 { font-size: 22px; margin: 0 0 2px; }
            h2 { font-size: 14px; margin: 26px 0 10px; }
            .muted { color: #7a879c; font-size: 12px; }
            .brand { color: #0d918d; font-size: 12px; letter-spacing: 2px; text-transform: uppercase; margin-bottom: 18px; }
            .meta { display: flex; flex-wrap: wrap; gap: 28px; padding: 14px 18px; border: 1px solid #e4e9f0; border-radius: 8px; margin: 18px 0; }
            .meta div span { display: block; font-size: 10px; text-transform: uppercase; letter-spacing: .6px; color: #8b97aa; }
            .meta div strong { font-size: 13px; }
            .score { font-size: 30px; font-weight: 600; }
            table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
            th { text-align: left; background: #f5f7fa; color: #7a879c; font-weight: 500; padding: 8px 10px; border-bottom: 1px solid #e4e9f0; }
            td { padding: 8px 10px; border-bottom: 1px solid #eef1f6; }
          </style>
        </head>
        <body>
          <p class="brand">PsyTech Pro — Espace Entreprise (RH)</p>
          <h1>Résultat du candidat</h1>
          <p class="muted">${escapeHtml(selectedResult.candidat)} · ${escapeHtml(selectedResult.email)}</p>
          <div class="meta">
            <div><span>Test</span><strong>${escapeHtml(selectedResult.test?.titre ?? '—')}</strong></div>
            <div><span>Date</span><strong>${escapeHtml(formatDate(selectedResult.date))}</strong></div>
            <div><span>Score</span><strong class="score">${selectedResult.score} %</strong></div>
            <div><span>Seuil</span><strong>${selectedResult.seuil} %</strong></div>
            <div><span>Statut</span><strong>${escapeHtml(selectedResult.status)}</strong></div>
            <div><span>Points</span><strong>${earned} / ${available}</strong></div>
          </div>
          <h2>Détail des réponses</h2>
          <table>
            <thead>
              <tr>
                <th>Question</th>
                <th>Réponse du candidat</th>
                <th>Bonne réponse</th>
                <th>Points</th>
                <th>Résultat</th>
              </tr>
            </thead>
            <tbody>${answerRows}</tbody>
          </table>
        </body>
      </html>`)
    printWindow.document.close()
    printWindow.focus()
    window.setTimeout(() => printWindow.print(), 300)
    toast.success(
      'Export PDF',
      'Choisissez « Enregistrer au format PDF » dans la fenêtre d’impression.',
    )
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Résultats des candidats</h1>
          <p className="page-subtitle">
            Consultez les résultats détaillés par candidat et exportez-les au
            format CSV ou PDF.
          </p>
        </div>
      </div>

      <section className="card">
        <div className="card-head">
          <div>
            <h2 className="card-title">Sélection du candidat</h2>
            <p className="card-desc">
              Choisissez un candidat pour afficher son résultat détaillé.
            </p>
          </div>
        </div>

        <div className="card-body results-panel">
          <div className="result-select-row">
            <Field label="Candidat" htmlFor="resultat-candidat">
              <select
                id="resultat-candidat"
                className="select"
                value={selectedResultId}
                onChange={(event) => selectCandidate(event.target.value)}
              >
                <option value="" disabled>
                  {enriched.length
                    ? 'Sélectionner un candidat'
                    : 'Aucun candidat disponible'}
                </option>
                {enriched.map((result) => (
                  <option key={result.id} value={result.id}>
                    {result.candidat} — {result.test?.titre ?? 'Test supprimé'}
                  </option>
                ))}
              </select>
            </Field>

            <div className="detail-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={handleExportCsv}
                disabled={!selectedResult}
              >
                <Download size={14} />
                Exporter en CSV
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={handleExportPdf}
                disabled={!selectedResult}
              >
                <FileDown size={14} />
                Exporter en PDF
              </button>
            </div>
          </div>

          <p className="help-line" style={{ marginTop: 12 }}>
            <Info size={12} />
            {selectedResult
              ? 'Les exports reprennent la fiche détaillée du candidat sélectionné.'
              : 'Les exports seront disponibles lorsqu’un candidat sera sélectionné.'}
          </p>
        </div>
      </section>

      <section className="card" ref={detailsRef}>
        <div className="card-head">
          <div>
            <h2 className="card-title">Résultats détaillés par candidat</h2>
            <p className="card-desc">
              Synthèse du score et détail des réponses sélectionnées.
            </p>
          </div>
          {selectedResult && <span className="count-badge">{selectedResult.score} %</span>}
        </div>

        {selectedResult ? (
          <div className="card-body">
            <div className="result-hero">
              <div
                className={`donut ${selectedResult.status === 'Échoué' ? 'fail' : ''}`.trim()}
                style={{ '--score': selectedResult.score }}
              >
                <div className="donut-inner">
                  <span className="donut-value">{selectedResult.score}%</span>
                  <span className="donut-label">Score</span>
                </div>
              </div>

              <div className="result-identity">
                <p className="result-name">{selectedResult.candidat}</p>
                <p className="result-sub">{selectedResult.email}</p>
                <div className="result-tags">
                  <StatusBadge status={selectedResult.status} dot />
                  <span className="badge badge-navy">
                    {selectedResult.test?.titre ?? 'Test supprimé'}
                  </span>
                </div>
              </div>

              <div className="result-facts">
                <div>
                  <p className="fact-label">Date</p>
                  <p className="fact-value">{formatDate(selectedResult.date)}</p>
                </div>
                <div>
                  <p className="fact-label">Seuil</p>
                  <p className="fact-value">{selectedResult.seuil} %</p>
                </div>
                <div>
                  <p className="fact-label">Points</p>
                  <p className="fact-value">
                    {earned} / {available}
                  </p>
                </div>
              </div>
            </div>

            <div className="table-wrap" style={{ marginTop: 18 }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Question</th>
                    <th>Réponse du candidat</th>
                    <th>Bonne réponse</th>
                    <th>Points</th>
                    <th>Résultat</th>
                  </tr>
                </thead>
                <tbody>
                  {detailAnswers.map((answer, index) => (
                    <tr key={`${answer.questionId}-${index}`}>
                      <td>
                        <span className="cell-title">
                          {answer.question?.enonce ?? 'Question supprimée'}
                        </span>
                      </td>
                      <td>{answer.answerText}</td>
                      <td>{answer.correctText}</td>
                      <td>
                        {answer.correct ? answer.points : 0} / {answer.points}
                      </td>
                      <td>
                        {answer.correct ? (
                          <span className="answer-ok">
                            <CheckCircle2 size={13} /> Correct
                          </span>
                        ) : (
                          <span className="answer-ko">
                            <XCircle size={13} /> Incorrect
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <EmptyState
            icon={FileText}
            title="Aucun résultat à afficher"
            text="Lorsqu’un candidat aura des résultats, sélectionnez-le pour consulter le détail ici."
          />
        )}
      </section>

      <section className="card">
        <div className="card-head">
          <div>
            <h2 className="card-title">
              Tous les résultats{' '}
              <span className="count-badge">{results.length}</span>
            </h2>
            <p className="card-desc">
              Filtrez les résultats par candidat, test ou statut.
            </p>
          </div>
        </div>

        <div className="filters">
          <div className="search-field">
            <Search size={14} />
            <input
              className="input"
              type="search"
              placeholder="Rechercher un candidat, un email ou un test"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Rechercher un résultat"
            />
          </div>

          <select
            className="select"
            aria-label="Filtrer par test"
            value={testFilter}
            onChange={(event) => setTestFilter(event.target.value)}
          >
            <option value="all">Tous les tests</option>
            {tests.map((test) => (
              <option key={test.id} value={test.id}>
                {test.titre}
              </option>
            ))}
          </select>

          <select
            className="select"
            aria-label="Filtrer par statut"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="all">Tous les statuts</option>
            <option value="Réussi">Réussi</option>
            <option value="Échoué">Échoué</option>
          </select>
        </div>

        <div className="filter-result-count">
          {filtered.length} résultat(s) affiché(s) sur {results.length}
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="Aucun résultat"
            text="Aucun résultat ne correspond aux filtres sélectionnés."
            action={
              <button type="button" className="btn btn-outline btn-sm" onClick={resetFilters}>
                Réinitialiser les filtres
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Candidat</th>
                  <th>Test</th>
                  <th>Date</th>
                  <th>Score</th>
                  <th>Performance</th>
                  <th>Statut</th>
                  <th className="align-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((result) => (
                  <tr
                    key={result.id}
                    className={selectedResultId === result.id ? 'selected-row' : undefined}
                  >
                    <td>
                      <div className="table-person">
                        <span className="avatar">{initials(result.candidat)}</span>
                        <div>
                          <span className="cell-title">{result.candidat}</span>
                          <span className="cell-sub">{result.email}</span>
                        </div>
                      </div>
                    </td>
                    <td>{result.test?.titre ?? '—'}</td>
                    <td>{formatDate(result.date)}</td>
                    <td>
                      <span className="score-pill">{result.score} %</span>
                    </td>
                    <td>
                      <div className="performance">
                        <div
                          className={`progress ${
                            result.status === 'Échoué' ? 'danger' : ''
                          }`.trim()}
                          aria-hidden="true"
                        >
                          <span style={{ width: `${result.score}%` }} />
                        </div>
                        <span className="performance-value">
                          {result.status === 'Réussi' ? 'Objectif atteint' : 'Sous le seuil'}
                        </span>
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={result.status} dot />
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn-icon"
                          title="Consulter le détail"
                          onClick={() => selectCandidate(result.id)}
                        >
                          <Eye size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
