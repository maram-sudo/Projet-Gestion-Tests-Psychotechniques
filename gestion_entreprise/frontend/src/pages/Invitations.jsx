import { useRef, useState } from 'react'
import {
  Copy,
  FileText,
  FileUp,
  Info,
  KeyRound,
  Mail,
  Send,
  Trash2,
  X,
} from 'lucide-react'
import EmptyState from '../components/EmptyState'
import Field from '../components/Field'
import Modal from '../components/Modal'
import StatusBadge from '../components/StatusBadge'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { parseDelimited } from '../utils/csv'
import {
  addDaysISO,
  formatDate,
  isEmail,
  plural,
  todayISO,
} from '../utils/format'

const EXPIRATIONS = [
  { value: '1', label: '24 heures' },
  { value: '7', label: '7 jours' },
  { value: '30', label: '30 jours' },
  { value: '90', label: '90 jours' },
]

const INITIAL_FORM = {
  nom: '',
  email: '',
  testId: '',
  expiration: '7',
}

function parseExpiration(value) {
  if (!value) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const french = value.match(/^(\d{2})[/.](\d{2})[/.](\d{4})$/)
  if (french) return `${french[3]}-${french[2]}-${french[1]}`
  return null
}

function effectiveStatus(invitation) {
  if (invitation.statut === 'Acceptée') return 'Acceptée'
  if (invitation.expiration && invitation.expiration < todayISO()) {
    return 'Expirée'
  }
  return invitation.statut
}

export default function Invitations() {
  const { tests, invitations, addInvitations, updateInvitation, deleteInvitation } =
    useData()
  const toast = useToast()

  const [form, setForm] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [csv, setCsv] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [deleteId, setDeleteId] = useState(null)
  const fileInputRef = useRef(null)

  const publishedTests = tests.filter((test) => test.statut === 'publié')
  const invitationToDelete =
    invitations.find((invitation) => invitation.id === deleteId) || null

  const testName = (testId) =>
    tests.find((test) => test.id === testId)?.titre ?? '—'

  const updateField = (patch) =>
    setForm((prev) => ({ ...prev, ...patch }))

  const handleGenerate = async (event) => {
    event.preventDefault()
    const nextErrors = {}

    if (!form.nom.trim()) nextErrors.nom = 'Le nom du candidat est obligatoire.'
    if (!form.email.trim()) {
      nextErrors.email = 'L’adresse email est obligatoire.'
    } else if (!isEmail(form.email)) {
      nextErrors.email = 'Saisissez une adresse email valide.'
    }
    const test = publishedTests.find((item) => item.id === form.testId)
    if (!test) nextErrors.testId = 'Sélectionnez un test publié.'

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      toast.error('Formulaire incomplet', 'Vérifiez les champs signalés.')
      return
    }

    const created = await addInvitations([
      {
        nom: form.nom.trim(),
        email: form.email.trim().toLowerCase(),
        testId: test.id,
        expiration: addDaysISO(Number(form.expiration)),
      },
    ])
    if (!created?.length) return

    toast.success(
      'Clé candidat générée',
      `Clé ${created[0].cle} envoyée à ${form.email.trim()}.`,
    )
    setForm((prev) => ({ ...prev, nom: '', email: '' }))
    setErrors({})
  }

  const processFile = async (file) => {
    if (!file) return
    if (!/\.csv$/i.test(file.name)) {
      toast.error('Format non pris en charge', 'Veuillez sélectionner un fichier .csv.')
      return
    }

    let rows = parseDelimited(await file.text())
    if (rows.length === 0) {
      toast.error('Fichier vide', 'Le fichier sélectionné ne contient aucune ligne.')
      return
    }

    const firstRow = rows[0]
    if (/nom/i.test(firstRow[0] ?? '') && /mail/i.test(firstRow[1] ?? '')) {
      rows = rows.slice(1)
    }

    let ignored = 0
    const prepared = []

    rows.forEach((row) => {
      const nom = (row[0] ?? '').trim()
      const email = (row[1] ?? '').trim()
      const testLabel = (row[2] ?? '').trim()
      const expirationLabel = (row[3] ?? '').trim()

      if (!nom || !isEmail(email)) {
        ignored += 1
        return
      }

      let test = publishedTests.find(
        (item) => item.titre.toLowerCase() === testLabel.toLowerCase(),
      )
      if (!test && testLabel) {
        test = publishedTests.find((item) =>
          item.titre.toLowerCase().includes(testLabel.toLowerCase()),
        )
      }
      if (!test) test = publishedTests[0]
      if (!test) {
        ignored += 1
        return
      }

      prepared.push({
        nom,
        email: email.toLowerCase(),
        testId: test.id,
        expiration: parseExpiration(expirationLabel) ?? addDaysISO(7),
      })
    })

    if (prepared.length === 0) {
      setCsv(null)
      toast.error(
        'Import impossible',
        publishedTests.length === 0
          ? 'Publiez au moins un test avant de générer des clés.'
          : 'Aucune ligne valide : vérifiez les colonnes nom et email.',
      )
      return
    }

    setCsv({ name: file.name, rows: prepared, ignored })
    toast.success(
      'Fichier analysé',
      `${prepared.length} ${plural(prepared.length, 'invitation prête', 'invitations prêtes')} à générer.`,
    )
  }

  const handleFileInput = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    await processFile(file)
  }

  const handleDrop = async (event) => {
    event.preventDefault()
    setDragging(false)
    await processFile(event.dataTransfer.files?.[0])
  }

  const importCsv = async () => {
    if (!csv || csv.rows.length === 0) return
    const created = await addInvitations(csv.rows)
    if (!created) return
    toast.success(
      'Clés générées',
      `${created.length} invitation(s) créée(s) à partir de « ${csv.name} ».`,
    )
    setCsv(null)
  }

  const copyKey = async (invitation) => {
    try {
      await navigator.clipboard.writeText(invitation.cle)
      toast.success('Clé copiée', invitation.cle)
    } catch {
      toast.error('Copie impossible', 'Sélectionnez la clé manuellement.')
    }
  }

  const resend = async (invitation) => {
    if (effectiveStatus(invitation) === 'Expirée') {
      toast.error(
        'Invitation expirée',
        'Générez une nouvelle invitation pour ce candidat.',
      )
      return
    }
    const updated = await updateInvitation(invitation.id, {
      statut: 'Envoyée',
    })
    if (!updated) return
    toast.success(
      'Invitation renvoyée',
      `Un rappel a été simulé pour ${invitation.email}.`,
    )
  }

  const confirmDelete = async () => {
    if (!invitationToDelete) return
    const removed = await deleteInvitation(invitationToDelete.id)
    if (!removed) return
    toast.success('Invitation supprimée', `L’invitation de ${invitationToDelete.nom} a été supprimée.`)
    setDeleteId(null)
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Gestion des invitations</h1>
          <p className="page-subtitle">
            Générez des clés candidat individuellement ou par import CSV.
          </p>
        </div>
      </div>

      <div className="invite-layout">
        <section className="card invite-card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Générer une clé candidat</h2>
              <p className="card-desc">
                Associez un candidat à un test publié.
              </p>
            </div>
          </div>

          <form className="card-body" onSubmit={handleGenerate} noValidate>
            <div className="field-row">
              <Field label="Nom" htmlFor="invite-nom" error={errors.nom}>
                <input
                  id="invite-nom"
                  className={`input ${errors.nom ? 'invalid' : ''}`.trim()}
                  placeholder="Nom du candidat"
                  value={form.nom}
                  onChange={(event) => updateField({ nom: event.target.value })}
                />
              </Field>

              <Field label="Email" htmlFor="invite-email" error={errors.email}>
                <input
                  id="invite-email"
                  type="email"
                  className={`input ${errors.email ? 'invalid' : ''}`.trim()}
                  placeholder="Adresse email du candidat"
                  value={form.email}
                  onChange={(event) => updateField({ email: event.target.value })}
                />
              </Field>
            </div>

            <div className="field-row">
              <Field label="Test" htmlFor="invite-test" error={errors.testId}>
                <select
                  id="invite-test"
                  className={`select ${errors.testId ? 'invalid' : ''}`.trim()}
                  value={form.testId}
                  onChange={(event) => updateField({ testId: event.target.value })}
                >
                  <option value="">
                    {publishedTests.length
                      ? 'Aucun test sélectionné'
                      : 'Aucun test disponible'}
                  </option>
                  {publishedTests.map((test) => (
                    <option key={test.id} value={test.id}>
                      {test.titre}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Expiration" htmlFor="invite-expiration">
                <select
                  id="invite-expiration"
                  className="select"
                  value={form.expiration}
                  onChange={(event) =>
                    updateField({ expiration: event.target.value })
                  }
                >
                  {EXPIRATIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <p className="help-line">
              <Info size={12} />
              {publishedTests.length
                ? 'Une clé unique sera générée et envoyée au candidat.'
                : 'Un test doit être disponible pour générer une clé candidat.'}
            </p>

            <div className="invite-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={publishedTests.length === 0}
              >
                <KeyRound size={14} />
                Générer la clé
              </button>
            </div>
          </form>
        </section>

        <section className="card invite-card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Importer un fichier CSV</h2>
              <p className="card-desc">Générez des clés candidat en masse.</p>
            </div>
          </div>

          <div className="card-body">
            <input
              ref={fileInputRef}
              id="csv-file-input"
              type="file"
              accept=".csv,text/csv"
              className="visually-hidden"
              onChange={handleFileInput}
            />

            {csv ? (
              <>
                <div className="csv-file">
                  <span className="icon-tile">
                    <FileText size={16} />
                  </span>
                  <div className="grow">
                    <p className="csv-file-name">{csv.name}</p>
                    <p className="csv-file-meta">
                      {csv.rows.length} invitation(s) prête(s)
                      {csv.ignored > 0 ? ` · ${csv.ignored} ligne(s) ignorée(s)` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="csv-remove"
                    onClick={() => setCsv(null)}
                    aria-label="Retirer le fichier"
                  >
                    <X size={15} />
                  </button>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <FileUp size={13} />
                  Choisir un autre fichier
                </button>
              </>
            ) : (
              <label
                className={`csv-drop ${dragging ? 'dragging' : ''}`.trim()}
                htmlFor="csv-file-input"
                onDragOver={(event) => {
                  event.preventDefault()
                  setDragging(true)
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
              >
                <span className="csv-drop-icon">
                  <FileUp size={17} strokeWidth={1.7} />
                </span>
                <span className="btn btn-outline btn-sm">Choisir un fichier CSV</span>
                <span className="csv-drop-text">Aucun fichier sélectionné</span>
              </label>
            )}

            <p className="help-line csv-hint">
              <Info size={12} />
              {csv
                ? 'Les colonnes attendues sont : nom, email (test et expiration facultatifs).'
                : 'Importez un fichier CSV pour activer la génération des clés.'}
            </p>

            <div className="invite-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={importCsv}
                disabled={!csv || csv.rows.length === 0}
              >
                <KeyRound size={14} />
                Générer les clés
              </button>
            </div>
          </div>
        </section>
      </div>

      <section className="card">
        <div className="card-head">
          <div>
            <h2 className="card-title">
              Candidats invités{' '}
              <span className="count-badge">{invitations.length}</span>
            </h2>
            <p className="card-desc">
              Retrouvez les candidats invités et l’état de leur invitation.
            </p>
          </div>
          <div className="card-toolbar">
            <span className="badge badge-gray">
              <Mail size={12} />
              {invitations.filter((item) => effectiveStatus(item) === 'Acceptée').length}{' '}
              acceptée(s)
            </span>
          </div>
        </div>

        {invitations.length === 0 ? (
          <EmptyState
            icon={Mail}
            title="Aucun candidat invité"
            text="Les candidats invités et leur statut apparaîtront ici après la génération des clés."
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Nom</th>
                  <th>Email</th>
                  <th>Test</th>
                  <th>Expiration</th>
                  <th>Statut</th>
                  <th className="align-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {invitations.map((invitation) => {
                  const status = effectiveStatus(invitation)
                  const expired = status === 'Expirée'
                  return (
                    <tr key={invitation.id}>
                      <td>
                        <span className="cell-title">{invitation.nom}</span>
                        <span className="cell-key">
                          <code className="key-code">{invitation.cle}</code>
                        </span>
                      </td>
                      <td>{invitation.email}</td>
                      <td>{testName(invitation.testId)}</td>
                      <td className={expired ? 'date-expired' : undefined}>
                        {formatDate(invitation.expiration)}
                      </td>
                      <td>
                        <StatusBadge status={status} dot />
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn-icon"
                            title="Copier la clé"
                            onClick={() => copyKey(invitation)}
                          >
                            <Copy size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn-icon"
                            title="Renvoyer l’invitation"
                            onClick={() => resend(invitation)}
                          >
                            <Send size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn-icon danger"
                            title="Supprimer l’invitation"
                            onClick={() => setDeleteId(invitation.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={Boolean(invitationToDelete)}
        title="Supprimer cette invitation ?"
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
        <p className="text-sm muted">
          L’invitation de {invitationToDelete?.nom} ({invitationToDelete?.email})
          sera définitivement supprimée. La clé ne sera plus valide.
        </p>
      </Modal>
    </div>
  )
}
