import { useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Check,
  Info,
  ListChecks,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react'
import EmptyState from '../components/EmptyState'
import Field from '../components/Field'
import Modal from '../components/Modal'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'

const LETTERS = 'ABCDEFGH'

function blankForm() {
  return {
    enonce: '',
    options: ['', '', '', ''],
    correctIndex: 0,
    points: '2',
  }
}

export default function Questions() {
  const {
    tests,
    questions,
    addQuestion,
    updateQuestion,
    deleteQuestion,
    addQuestionsToTest,
    removeQuestionFromTest,
    moveQuestionInTest,
  } = useData()
  const toast = useToast()

  const [selectedTestId, setSelectedTestId] = useState(tests[0]?.id ?? '')
  const [form, setForm] = useState(blankForm)
  const [errors, setErrors] = useState({})
  const [editingId, setEditingId] = useState(null)
  const [attach, setAttach] = useState(true)
  const [selectedQuestionId, setSelectedQuestionId] = useState('')
  const [bankSelection, setBankSelection] = useState([])
  const [deleteId, setDeleteId] = useState(null)
  const formRef = useRef(null)

  const selectedTest = tests.find((test) => test.id === selectedTestId) || null
  const testQuestions = selectedTest
    ? selectedTest.questionIds
        .map((id) => questions.find((question) => question.id === id))
        .filter(Boolean)
    : []
  const selectedQuestion =
    testQuestions.find((question) => question.id === selectedQuestionId) || null
  const selectedIndex = selectedQuestion
    ? testQuestions.findIndex((question) => question.id === selectedQuestion.id)
    : -1
  const questionToDelete =
    questions.find((question) => question.id === deleteId) || null
  const deleteUsage = questionToDelete
    ? tests.filter((test) => test.questionIds.includes(questionToDelete.id))
    : []

  const updateField = (patch) => setForm((prev) => ({ ...prev, ...patch }))

  const updateOption = (index, value) => {
    setForm((prev) => ({
      ...prev,
      options: prev.options.map((option, i) => (i === index ? value : option)),
    }))
  }

  const addOption = () => {
    if (form.options.length >= 8) return
    setForm((prev) => ({ ...prev, options: [...prev.options, ''] }))
  }

  const removeOption = (index) => {
    if (form.options.length <= 2) return
    setForm((prev) => {
      const options = prev.options.filter((_, i) => i !== index)
      let correctIndex = prev.correctIndex
      if (index === prev.correctIndex) correctIndex = 0
      else if (index < prev.correctIndex) correctIndex -= 1
      return { ...prev, options, correctIndex }
    })
  }

  const resetForm = () => {
    setForm(blankForm())
    setErrors({})
    setEditingId(null)
    setAttach(true)
  }

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = {}
    const enonce = form.enonce.trim()
    const options = form.options.map((option) => option.trim())

    if (!enonce) nextErrors.enonce = 'L’énoncé de la question est obligatoire.'
    if (options.some((option) => !option)) {
      nextErrors.options = 'Complétez toutes les options de réponse.'
    }
    if (!form.points || Number(form.points) < 1) {
      nextErrors.points = 'Le nombre de points doit être supérieur à 0.'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      toast.error('Formulaire incomplet', 'Vérifiez les champs signalés.')
      return
    }

    const payload = {
      enonce,
      options,
      correctIndex: form.correctIndex,
      points: Number(form.points),
    }

    if (editingId) {
      const updated = await updateQuestion(editingId, payload)
      if (!updated) return
      toast.success('Question mise à jour', 'Les modifications ont été enregistrées.')
    } else {
      const created = await addQuestion(payload)
      if (!created) return

      let attached = false
      if (attach && selectedTestId) {
        attached = Boolean(
          await addQuestionsToTest(selectedTestId, [created.id]),
        )
      }

      toast.success(
        'Question ajoutée',
        attached && selectedTest
          ? `La question a été ajoutée à la banque et au test « ${selectedTest.titre} ».`
          : 'La question a été ajoutée à la banque de questions.',
      )
    }

    resetForm()
  }

  const handleEdit = (question) => {
    setEditingId(question.id)
    setForm({
      enonce: question.enonce,
      options: [...question.options],
      correctIndex: question.correctIndex,
      points: String(question.points),
    })
    setErrors({})
    scrollToForm()
  }

  const handleRemoveFromTest = async () => {
    if (!selectedQuestion || !selectedTest) return
    const updated = await removeQuestionFromTest(
      selectedTest.id,
      selectedQuestion.id,
    )
    if (!updated) return
    if (editingId === selectedQuestion.id) resetForm()
    setSelectedQuestionId('')
    toast.success(
      'Question retirée du test',
      'La question reste disponible dans la banque de questions.',
    )
  }

  const confirmDelete = async () => {
    if (!questionToDelete) return
    const removed = await deleteQuestion(questionToDelete.id)
    if (!removed) return
    setBankSelection((prev) => prev.filter((id) => id !== questionToDelete.id))
    if (editingId === questionToDelete.id) resetForm()
    if (selectedQuestionId === questionToDelete.id) setSelectedQuestionId('')
    toast.success('Question supprimée', 'La question a été retirée de la banque et des tests.')
    setDeleteId(null)
  }

  const toggleBankSelection = (questionId) => {
    setBankSelection((prev) =>
      prev.includes(questionId)
        ? prev.filter((id) => id !== questionId)
        : [...prev, questionId],
    )
  }

  const useBankSelection = async () => {
    if (!selectedTest || bankSelection.length === 0) return
    const updated = await addQuestionsToTest(selectedTest.id, bankSelection)
    if (!updated) return
    toast.success(
      'Questions associées',
      `${bankSelection.length} question(s) ajoutée(s) au test « ${selectedTest.titre} ».`,
    )
    setBankSelection([])
  }

  const moveSelected = async (direction) => {
    if (!selectedTest || !selectedQuestion) return
    await moveQuestionInTest(selectedTest.id, selectedQuestion.id, direction)
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Gestion des questions</h1>
          <p className="page-subtitle">
            Ajoutez vos questions ou utilisez celles de la banque du Super
            Administrateur.
          </p>
        </div>
      </div>

      <div className="grid-2">
        <section className="card" ref={formRef}>
          <div className="card-head">
            <div>
              <h2 className="card-title">
                {editingId ? 'Modifier la question' : 'Ajouter une question'}
              </h2>
              <p className="card-desc">
                Saisissez l’énoncé, les choix de réponse et la réponse attendue.
              </p>
            </div>
            {editingId && <span className="badge badge-teal">Édition</span>}
          </div>

          <form className="card-body stack" onSubmit={handleSubmit} noValidate>
            <Field label="Énoncé" htmlFor="question-enonce" error={errors.enonce}>
              <textarea
                id="question-enonce"
                className={`textarea ${errors.enonce ? 'invalid' : ''}`.trim()}
                placeholder="Saisir l’énoncé de la question"
                value={form.enonce}
                onChange={(event) => updateField({ enonce: event.target.value })}
              />
            </Field>

            <div className="field">
              <span className="field-label">Choix de réponses</span>
              <div className="options-list">
                {form.options.map((option, index) => (
                  <div className="option-row" key={`option-${index}`}>
                    <div className="field grow">
                      <label
                        className="field-label"
                        htmlFor={`option-${index}`}
                      >
                        Option {LETTERS[index]}
                      </label>
                      <input
                        id={`option-${index}`}
                        className={`input ${
                          errors.options && !option.trim() ? 'invalid' : ''
                        }`.trim()}
                        placeholder={`Saisir l’option ${LETTERS[index]}`}
                        value={option}
                        onChange={(event) =>
                          updateOption(index, event.target.value)
                        }
                      />
                    </div>
                    {form.options.length > 2 && (
                      <button
                        type="button"
                        className="option-remove"
                        onClick={() => removeOption(index)}
                        aria-label={`Supprimer l’option ${LETTERS[index]}`}
                        title="Supprimer cette option"
                        style={{ marginTop: 20 }}
                      >
                        <X size={15} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="option-add"
                onClick={addOption}
                disabled={form.options.length >= 8}
              >
                <Plus size={13} />
                Ajouter une option
              </button>
              {errors.options && (
                <span className="field-error">{errors.options}</span>
              )}
            </div>

            <div className="field-row">
              <Field label="Réponse correcte" htmlFor="question-correcte">
                <select
                  id="question-correcte"
                  className="select"
                  value={form.correctIndex}
                  onChange={(event) =>
                    updateField({ correctIndex: Number(event.target.value) })
                  }
                >
                  {form.options.map((option, index) => (
                    <option key={`correct-${index}`} value={index}>
                      Option {LETTERS[index]}
                      {option.trim() ? ` — ${option.trim().slice(0, 28)}` : ''}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Points" htmlFor="question-points" error={errors.points}>
                <input
                  id="question-points"
                  type="number"
                  min="1"
                  max="20"
                  className={`input ${errors.points ? 'invalid' : ''}`.trim()}
                  placeholder="Saisir les points"
                  value={form.points}
                  onChange={(event) => updateField({ points: event.target.value })}
                />
              </Field>
            </div>

            {!editingId && selectedTest && (
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={attach}
                  onChange={(event) => setAttach(event.target.checked)}
                />
                Ajouter également au test « {selectedTest.titre} »
              </label>
            )}

            <div className="form-actions">
              {editingId && (
                <button type="button" className="btn btn-ghost" onClick={resetForm}>
                  Annuler
                </button>
              )}
              <button type="submit" className="btn btn-primary">
                {editingId ? <Save size={14} /> : <Plus size={15} />}
                {editingId
                  ? 'Enregistrer les modifications'
                  : 'Ajouter la question'}
              </button>
            </div>
          </form>
        </section>

        <div className="stack">
          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Questions du test</h2>
                <p className="card-desc">
                  Les questions associées apparaissent ici dans l’ordre du test.
                </p>
              </div>
              <select
                className="select select-sm"
                aria-label="Sélectionner un test"
                value={selectedTestId}
                onChange={(event) => {
                  setSelectedTestId(event.target.value)
                  setSelectedQuestionId('')
                }}
              >
                {tests.length === 0 && (
                  <option value="">Aucun test disponible</option>
                )}
                {tests.map((test) => (
                  <option key={test.id} value={test.id}>
                    {test.titre}
                  </option>
                ))}
              </select>
            </div>

            <div className="card-body">
              <div className="panel-toolbar">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={!selectedQuestion}
                  onClick={() => selectedQuestion && handleEdit(selectedQuestion)}
                >
                  <Pencil size={13} />
                  Modifier
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={!selectedQuestion}
                  onClick={handleRemoveFromTest}
                >
                  <Trash2 size={13} />
                  Supprimer
                </button>
              </div>

              {testQuestions.length ? (
                <div className="question-list">
                  {testQuestions.map((question, index) => (
                    <button
                      type="button"
                      key={question.id}
                      className={`question-item ${
                        selectedQuestionId === question.id ? 'selected' : ''
                      }`.trim()}
                      onClick={() =>
                        setSelectedQuestionId((prev) =>
                          prev === question.id ? '' : question.id,
                        )
                      }
                    >
                      <span className="question-index">{index + 1}</span>
                      <span className="grow">
                        <span className="question-text">{question.enonce}</span>
                        <span className="question-meta">
                          <span>{question.points} pts</span>
                          <span className="answer-badge">
                            <Check size={11} /> Option{' '}
                            {LETTERS[question.correctIndex]}
                          </span>
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={ListChecks}
                  title={
                    selectedTest ? 'Aucune question' : 'Aucun test sélectionné'
                  }
                  text={
                    selectedTest
                      ? 'Les questions ajoutées apparaîtront ici.'
                      : 'Sélectionnez un test pour gérer ses questions.'
                  }
                />
              )}

              <div className="q-footer">
                <div className="reorder">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={!selectedQuestion || selectedIndex <= 0}
                    onClick={() => moveSelected(-1)}
                  >
                    <ArrowUp size={13} />
                    Monter
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={
                      !selectedQuestion ||
                      selectedIndex >= testQuestions.length - 1
                    }
                    onClick={() => moveSelected(1)}
                  >
                    <ArrowDown size={13} />
                    Descendre
                  </button>
                </div>
              </div>

              <p className="help-line" style={{ marginTop: 12 }}>
                <Info size={12} />
                Sélectionnez une question pour la modifier, la supprimer ou la
                réordonner.
              </p>
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Banque de questions</h2>
                <p className="card-desc">
                  Questions créées par le Super Administrateur.
                </p>
              </div>
              <span className="count-badge">{questions.length}</span>
            </div>

            <div className="card-body">
              {questions.length ? (
                <div className="bank-list">
                  {questions.map((question) => {
                    const associated = selectedTest?.questionIds.includes(
                      question.id,
                    )
                    const checked = bankSelection.includes(question.id)
                    return (
                      <div
                        key={question.id}
                        className={`bank-item ${checked ? 'checked' : ''}`.trim()}
                      >
                        <label className="checkbox">
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={associated}
                            onChange={() => toggleBankSelection(question.id)}
                            aria-label={`Sélectionner : ${question.enonce}`}
                          />
                        </label>
                        <div className="bank-body">
                          <p className="bank-text">{question.enonce}</p>
                          <div className="bank-meta">
                            <span>{question.points} pts</span>
                            <span>
                              Réponse : Option {LETTERS[question.correctIndex]}
                            </span>
                            {associated && (
                              <span className="badge badge-teal">
                                Déjà associée
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="bank-actions">
                          <button
                            type="button"
                            className="bank-delete"
                            title="Supprimer la question"
                            aria-label="Supprimer la question"
                            onClick={() => setDeleteId(question.id)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <EmptyState
                  icon={ListChecks}
                  title="Aucune question disponible"
                  text="Les questions de la banque seront affichées ici."
                />
              )}

              <button
                type="button"
                className="btn btn-outline btn-block"
                disabled={bankSelection.length === 0 || !selectedTest}
                onClick={useBankSelection}
              >
                Utiliser la sélection
                {bankSelection.length > 0 ? ` (${bankSelection.length})` : ''}
              </button>

              <p className="help-line" style={{ marginTop: 12 }}>
                <Info size={12} />
                {selectedTest
                  ? `Les questions sélectionnées seront ajoutées au test « ${selectedTest.titre} ».`
                  : 'Sélectionnez un test pour associer des questions.'}
              </p>
            </div>
          </section>
        </div>
      </div>

      <Modal
        open={Boolean(questionToDelete)}
        title="Supprimer cette question ?"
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
            <button type="button" className="btn btn-danger-solid" onClick={confirmDelete}>
              <Trash2 size={14} />
              Supprimer
            </button>
          </>
        }
      >
        <div className="stack">
          <p className="text-sm muted">
            La question « {questionToDelete?.enonce} » sera définitivement
            supprimée de la banque de questions.
          </p>
          {deleteUsage.length > 0 && (
            <div className="form-intro">
              Elle est utilisée dans {deleteUsage.length} test(s) :{' '}
              {deleteUsage.map((test) => test.titre).join(', ')}. Elle en sera
              également retirée.
            </div>
          )}
        </div>
      </Modal>
    </div>
  )
}
