import { useRef, useState } from 'react'
import {
  CircleAlert,
  Copy,
  Eye,
  FileText,
  Info,
  Pencil,
  Plus,
  Save,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react'
import EmptyState from '../components/EmptyState'
import Field from '../components/Field'
import Modal from '../components/Modal'
import StatusBadge from '../components/StatusBadge'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { formatDate, plural } from '../utils/format'

const CATEGORIES = [
  'Personnalité',
  'Aptitudes cognitives',
  'Comportemental',
  'Émotionnel',
  'Autre',
]

const EMPTY_FORM = {
  titre: '',
  description: '',
  duree: '20',
  categorie: 'Personnalité',
  scoreMinimum: '60',
  voirScore: true,
}

export default function Tests() {
  const {
    tests,
    questions,
    invitations,
    addTest,
    updateTest,
    deleteTest,
    duplicateTest,
    setTestStatus,
  } = useData()
  const toast = useToast()

  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [editingId, setEditingId] = useState(null)
  const [selectedTestId, setSelectedTestId] = useState('')
  const [detailsId, setDetailsId] = useState(null)
  const [deleteId, setDeleteId] = useState(null)
  const formRef = useRef(null)

  const selectedTest = tests.find((test) => test.id === selectedTestId) || null
  const detailsTest = tests.find((test) => test.id === detailsId) || null
  const testToDelete = tests.find((test) => test.id === deleteId) || null

  const testQuestions = detailsTest
    ? detailsTest.questionIds
        .map((id) => questions.find((question) => question.id === id))
        .filter(Boolean)
    : []

  const countInvitations = (testId) =>
    invitations.filter((invitation) => invitation.testId === testId).length

  const updateField = (patch) => setForm((prev) => ({ ...prev, ...patch }))

  const resetForm = () => {
    setForm(EMPTY_FORM)
    setErrors({})
    setEditingId(null)
  }

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = {}

    if (!form.titre.trim()) {
      nextErrors.titre = 'Le titre du test est obligatoire.'
    }
    if (!form.duree || Number(form.duree) <= 0) {
      nextErrors.duree = 'Indiquez une durée valide en minutes.'
    }
    if (
      form.scoreMinimum === '' ||
      Number(form.scoreMinimum) < 0 ||
      Number(form.scoreMinimum) > 100
    ) {
      nextErrors.scoreMinimum = 'Le score doit être compris entre 0 et 100.'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      toast.error('Formulaire incomplet', 'Vérifiez les champs signalés.')
      return
    }

    const payload = {
      titre: form.titre.trim(),
      description: form.description.trim(),
      duree: Number(form.duree),
      categorie: form.categorie,
      scoreMinimum: Number(form.scoreMinimum),
      voirScore: form.voirScore,
    }

    if (editingId) {
      const updated = await updateTest(editingId, payload)
      if (!updated) return
      toast.success('Test mis à jour', `« ${payload.titre} » a été modifié.`)
    } else {
      const created = await addTest(payload)
      if (!created) return
      setSelectedTestId(created.id)
      toast.success(
        'Test créé',
        `« ${payload.titre} » a été ajouté en brouillon.`,
      )
    }

    resetForm()
  }

  const handleEdit = (test) => {
    setEditingId(test.id)
    setForm({
      titre: test.titre,
      description: test.description,
      duree: String(test.duree),
      categorie: test.categorie,
      scoreMinimum: String(test.scoreMinimum),
      voirScore: test.voirScore,
    })
    setErrors({})
    scrollToForm()
  }

  const handleNew = () => {
    resetForm()
    scrollToForm()
  }

  const handleStatus = async (statut) => {
    if (!selectedTest) return
    if (statut === 'publié' && selectedTest.questionIds.length === 0) {
      toast.error(
        'Publication impossible',
        'Ajoutez au moins une question à ce test avant de le publier.',
      )
      return
    }
    const updated = await setTestStatus(selectedTest.id, statut)
    if (!updated) return
    toast.success(
      statut === 'publié' ? 'Test publié' : 'Test dépublié',
      statut === 'publié'
        ? `« ${selectedTest.titre} » est désormais disponible pour les invitations.`
        : `« ${selectedTest.titre} » est repassé en brouillon.`,
    )
  }

  const handleDuplicate = async () => {
    if (!selectedTest) return
    const copy = await duplicateTest(selectedTest.id)
    if (copy) {
      setSelectedTestId(copy.id)
      toast.success('Test dupliqué', `« ${copy.titre} » a été créé en brouillon.`)
    }
  }

  const confirmDelete = async () => {
    if (!testToDelete) return
    const removed = await deleteTest(testToDelete.id)
    if (!removed) return
    if (selectedTestId === testToDelete.id) setSelectedTestId('')
    if (detailsId === testToDelete.id) setDetailsId(null)
    toast.success('Test supprimé', `« ${testToDelete.titre} » a été supprimé.`)
    setDeleteId(null)
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Gestion des tests</h1>
          <p className="page-subtitle">
            Créez vos tests et gérez leur publication.
          </p>
        </div>
      </div>

      <div className="grid-2">
        <section className="card" ref={formRef}>
          <div className="card-head">
            <div>
              <h2 className="card-title">
                {editingId ? 'Modifier le test' : 'Créer un test'}
              </h2>
              <p className="card-desc">
                Renseignez le contenu du test et ses conditions de réussite.
              </p>
            </div>
            {editingId && <span className="badge badge-teal">Édition</span>}
          </div>

          <form className="card-body stack" onSubmit={handleSubmit} noValidate>
            <Field label="Titre" htmlFor="test-titre" error={errors.titre}>
              <input
                id="test-titre"
                className={`input ${errors.titre ? 'invalid' : ''}`.trim()}
                placeholder="Saisir le titre du test"
                value={form.titre}
                onChange={(event) => updateField({ titre: event.target.value })}
              />
            </Field>

            <Field
              label="Description"
              htmlFor="test-description"
              error={errors.description}
            >
              <textarea
                id="test-description"
                className="textarea"
                placeholder="Décrire le test"
                value={form.description}
                onChange={(event) =>
                  updateField({ description: event.target.value })
                }
              />
            </Field>

            <div className="field-row">
              <Field label="Durée" htmlFor="test-duree" error={errors.duree}>
                <input
                  id="test-duree"
                  type="number"
                  min="1"
                  className={`input ${errors.duree ? 'invalid' : ''}`.trim()}
                  placeholder="Durée en minutes"
                  value={form.duree}
                  onChange={(event) =>
                    updateField({ duree: event.target.value })
                  }
                />
              </Field>

              <Field
                label="Catégorie"
                htmlFor="test-categorie"
                error={errors.categorie}
              >
                <select
                  id="test-categorie"
                  className="select"
                  value={form.categorie}
                  onChange={(event) =>
                    updateField({ categorie: event.target.value })
                  }
                >
                  {CATEGORIES.map((categorie) => (
                    <option key={categorie} value={categorie}>
                      {categorie}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <Field
              label="Score minimum de réussite"
              htmlFor="test-score"
              error={errors.scoreMinimum}
              hint="Pourcentage minimum pour considérer le test comme réussi."
            >
              <input
                id="test-score"
                type="number"
                min="0"
                max="100"
                className={`input ${errors.scoreMinimum ? 'invalid' : ''}`.trim()}
                placeholder="Définir le score minimum"
                value={form.scoreMinimum}
                onChange={(event) =>
                  updateField({ scoreMinimum: event.target.value })
                }
              />
            </Field>

            <label className="checkbox">
              <input
                type="checkbox"
                checked={form.voirScore}
                onChange={(event) =>
                  updateField({ voirScore: event.target.checked })
                }
              />
              Autoriser le candidat à voir son score
            </label>

            <div className="form-actions">
              {editingId && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={resetForm}
                >
                  Annuler
                </button>
              )}
              <button type="submit" className="btn btn-primary">
                {editingId ? <Save size={14} /> : <Plus size={15} />}
                {editingId ? 'Enregistrer les modifications' : 'Créer le test'}
              </button>
            </div>
          </form>
        </section>

        <section className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Gérer un test</h2>
              <p className="card-desc">
                Sélectionnez un test existant pour agir sur sa publication.
              </p>
            </div>
          </div>

          <div className="card-body manage-panel">
            <select
              className="select manage-select"
              aria-label="Sélectionner un test à gérer"
              value={selectedTestId}
              onChange={(event) => setSelectedTestId(event.target.value)}
            >
              <option value="">
                {tests.length
                  ? 'Sélectionner un test'
                  : 'Aucun test disponible'}
              </option>
              {tests.map((test) => (
                <option key={test.id} value={test.id}>
                  {test.titre}
                </option>
              ))}
            </select>

            {selectedTest ? (
              <div className="test-summary">
                <div className="test-summary-head">
                  <div>
                    <h3 className="test-summary-title">
                      {selectedTest.titre}
                    </h3>
                    <p className="test-summary-desc">
                      {selectedTest.description || 'Aucune description.'}
                    </p>
                  </div>
                  <StatusBadge status={selectedTest.statut} dot />
                </div>

                <div className="meta-grid">
                  <div>
                    <p className="meta-label">Durée</p>
                    <p className="meta-value">{selectedTest.duree} min</p>
                  </div>
                  <div>
                    <p className="meta-label">Score minimum</p>
                    <p className="meta-value">{selectedTest.scoreMinimum} %</p>
                  </div>
                  <div>
                    <p className="meta-label">Questions</p>
                    <p className="meta-value">
                      {selectedTest.questionIds.length}
                    </p>
                  </div>
                  <div>
                    <p className="meta-label">Invitations</p>
                    <p className="meta-value">
                      {countInvitations(selectedTest.id)}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="manage-empty">
                <EmptyState
                  icon={FileText}
                  title={
                    tests.length ? 'Aucun test sélectionné' : 'Aucun test à gérer'
                  }
                  text={
                    tests.length
                      ? 'Choisissez un test dans la liste pour gérer sa publication.'
                      : 'Les tests créés apparaîtront ici.'
                  }
                />
              </div>
            )}

            <div className="manage-actions">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleDuplicate}
                disabled={!selectedTest}
              >
                <Copy size={13} />
                Dupliquer
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => handleStatus('publié')}
                disabled={!selectedTest || selectedTest.statut === 'publié'}
              >
                <Upload size={13} />
                Publier
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => handleStatus('brouillon')}
                disabled={!selectedTest || selectedTest.statut === 'brouillon'}
              >
                <Undo2 size={13} />
                Décliner
              </button>
            </div>

            <p className="help-line" style={{ marginTop: 14 }}>
              {selectedTest ? (
                <Info size={12} />
              ) : (
                <CircleAlert size={12} />
              )}
              {selectedTest
                ? 'La publication rend le test disponible pour les invitations.'
                : 'Ces actions sont disponibles après sélection d’un test.'}
            </p>
          </div>
        </section>
      </div>

      <section className="card">
        <div className="card-head">
          <div>
            <h2 className="card-title">
              Mes tests{' '}
              <span className="count-badge">{tests.length}</span>
            </h2>
            <p className="card-desc">
              Retrouvez l’ensemble des tests et leurs conditions de réussite.
            </p>
          </div>
          <div className="card-toolbar">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleNew}
            >
              <Plus size={14} />
              Ajouter un test
            </button>
          </div>
        </div>

        {tests.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="Aucun test créé"
            text="Créez votre premier test pour commencer à évaluer vos candidats."
            action={
              <button type="button" className="btn btn-primary btn-sm" onClick={handleNew}>
                <Plus size={14} />
                Ajouter un test
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Test</th>
                  <th>Catégorie</th>
                  <th>Durée</th>
                  <th>Questions</th>
                  <th>Score min.</th>
                  <th>Statut</th>
                  <th className="align-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {tests.map((test) => (
                  <tr key={test.id}>
                    <td>
                      <span className="cell-title">{test.titre}</span>
                      <span className="cell-sub">{test.description}</span>
                    </td>
                    <td>{test.categorie}</td>
                    <td>{test.duree} min</td>
                    <td>
                      {test.questionIds.length}{' '}
                      {plural(test.questionIds.length, 'question')}
                    </td>
                    <td>{test.scoreMinimum} %</td>
                    <td>
                      <StatusBadge status={test.statut} dot />
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn-icon"
                          title="Voir les détails"
                          onClick={() => setDetailsId(test.id)}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn-icon"
                          title="Modifier"
                          onClick={() => handleEdit(test)}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn-icon danger"
                          title="Supprimer"
                          onClick={() => setDeleteId(test.id)}
                        >
                          <Trash2 size={14} />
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

      <Modal
        open={Boolean(detailsTest)}
        title={detailsTest?.titre ?? 'Détails du test'}
        description="Détails et questions associées à ce test."
        onClose={() => setDetailsId(null)}
        wide
        footer={
          <>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                const current = detailsTest
                setDetailsId(null)
                if (current) handleEdit(current)
              }}
            >
              <Pencil size={14} />
              Modifier le test
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setDetailsId(null)}
            >
              Fermer
            </button>
          </>
        }
      >
        {detailsTest && (
          <div className="stack">
            {detailsTest.description && (
              <p className="text-sm muted">{detailsTest.description}</p>
            )}

            <div className="meta-grid">
              <div>
                <p className="meta-label">Catégorie</p>
                <p className="meta-value">{detailsTest.categorie}</p>
              </div>
              <div>
                <p className="meta-label">Durée</p>
                <p className="meta-value">{detailsTest.duree} minutes</p>
              </div>
              <div>
                <p className="meta-label">Score minimum</p>
                <p className="meta-value">{detailsTest.scoreMinimum} %</p>
              </div>
              <div>
                <p className="meta-label">Statut</p>
                <p className="meta-value">
                  <StatusBadge status={detailsTest.statut} dot />
                </p>
              </div>
              <div>
                <p className="meta-label">Créé le</p>
                <p className="meta-value">
                  {formatDate(detailsTest.createdAt)}
                </p>
              </div>
              <div>
                <p className="meta-label">Invitations</p>
                <p className="meta-value">
                  {countInvitations(detailsTest.id)}
                </p>
              </div>
            </div>

            <div>
              <p className="field-label" style={{ marginBottom: 8 }}>
                Questions associées ({testQuestions.length})
              </p>
              {testQuestions.length ? (
                <div className="detail-question-list">
                  {testQuestions.map((question, index) => (
                    <div className="detail-question" key={question.id}>
                      <span className="detail-question-index">{index + 1}</span>
                      <span>
                        {question.enonce}
                        <span className="muted"> · {question.points} pts</span>
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm muted">
                  Aucune question n’est encore associée à ce test.
                </p>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(testToDelete)}
        title="Supprimer ce test ?"
        onClose={() => setDeleteId(null)}
        footer={
          <>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setDeleteId(null)}
            >
              Annuler
            </button>
            <button
              type="button"
              className="btn btn-danger-solid"
              onClick={confirmDelete}
            >
              <Trash2 size={14} />
              Supprimer
            </button>
          </>
        }
      >
        <p className="text-sm muted">
          Le test « {testToDelete?.titre} » sera définitivement supprimé, ainsi
          que les invitations et résultats qui lui sont associés.
        </p>
      </Modal>
    </div>
  )
}
