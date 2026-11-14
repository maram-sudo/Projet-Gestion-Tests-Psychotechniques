import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { Loader2 } from 'lucide-react'
import { api, apiErrorMessage } from '../api/client'
import { useAuth } from './AuthContext'
import { useToast } from './ToastContext'

const DataContext = createContext(null)

const EMPTY_DATA = { tests: [], questions: [], invitations: [], results: [] }

export function DataProvider({ children }) {
  const { isAuthenticated } = useAuth()
  const { notify } = useToast()

  const [data, setData] = useState(EMPTY_DATA)
  const [loading, setLoading] = useState(false)
  const [ready, setReady] = useState(false)
  const [loadError, setLoadError] = useState('')

  const load = useCallback(async () => {
    if (!isAuthenticated) {
      setData(EMPTY_DATA)
      setReady(false)
      setLoadError('')
      return
    }

    setLoading(true)
    setLoadError('')

    try {
      const [tests, questions, invitations, results] = await Promise.all([
        api.get('/tests'),
        api.get('/questions'),
        api.get('/invitations'),
        api.get('/results'),
      ])
      setData({
        tests: tests.data,
        questions: questions.data,
        invitations: invitations.data,
        results: results.data,
      })
      setReady(true)
    } catch (error) {
      const message = apiErrorMessage(
        error,
        'Impossible de charger vos données.',
      )
      setLoadError(message)
      notify('error', 'Chargement impossible', message)
    } finally {
      setLoading(false)
    }
  }, [isAuthenticated, notify])

  useEffect(() => {
    load()
  }, [load])

  const fail = useCallback(
    (error, fallback) => {
      notify('error', 'Action impossible', apiErrorMessage(error, fallback))
      return null
    },
    [notify],
  )

  const addTest = useCallback(
    async (payload) => {
      try {
        const { data: test } = await api.post('/tests', payload)
        setData((prev) => ({ ...prev, tests: [test, ...prev.tests] }))
        return test
      } catch (error) {
        return fail(error, 'Impossible de créer le test.')
      }
    },
    [fail],
  )

  const updateTest = useCallback(
    async (id, patch) => {
      try {
        const { data: test } = await api.put(`/tests/${id}`, patch)
        setData((prev) => ({
          ...prev,
          tests: prev.tests.map((item) => (item.id === id ? test : item)),
        }))
        return test
      } catch (error) {
        return fail(error, 'Impossible de modifier le test.')
      }
    },
    [fail],
  )

  const deleteTest = useCallback(
    async (id) => {
      try {
        await api.delete(`/tests/${id}`)
        setData((prev) => ({
          ...prev,
          tests: prev.tests.filter((item) => item.id !== id),
          invitations: prev.invitations.filter((item) => item.testId !== id),
          results: prev.results.filter((item) => item.testId !== id),
        }))
        return true
      } catch (error) {
        return fail(error, 'Impossible de supprimer le test.')
      }
    },
    [fail],
  )

  const duplicateTest = useCallback(
    async (id) => {
      try {
        const { data: copy } = await api.post(`/tests/${id}/duplicate`)
        setData((prev) => {
          const index = prev.tests.findIndex((item) => item.id === id)
          const tests = [...prev.tests]
          if (index === -1) tests.unshift(copy)
          else tests.splice(index + 1, 0, copy)
          return { ...prev, tests }
        })
        return copy
      } catch (error) {
        return fail(error, 'Impossible de dupliquer le test.')
      }
    },
    [fail],
  )

  const setTestStatus = useCallback(
    async (id, statut) => {
      try {
        const { data: test } = await api.patch(`/tests/${id}/statut`, { statut })
        setData((prev) => ({
          ...prev,
          tests: prev.tests.map((item) => (item.id === id ? test : item)),
        }))
        return test
      } catch (error) {
        return fail(error, 'Impossible de changer le statut du test.')
      }
    },
    [fail],
  )

  const addQuestion = useCallback(
    async (payload) => {
      try {
        const { data: question } = await api.post('/questions', payload)
        setData((prev) => ({
          ...prev,
          questions: [question, ...prev.questions],
        }))
        return question
      } catch (error) {
        return fail(error, 'Impossible d’ajouter la question.')
      }
    },
    [fail],
  )

  const updateQuestion = useCallback(
    async (id, patch) => {
      try {
        const { data: question } = await api.put(`/questions/${id}`, patch)
        setData((prev) => ({
          ...prev,
          questions: prev.questions.map((item) =>
            item.id === id ? question : item,
          ),
        }))
        return question
      } catch (error) {
        return fail(error, 'Impossible de modifier la question.')
      }
    },
    [fail],
  )

  const deleteQuestion = useCallback(
    async (id) => {
      try {
        await api.delete(`/questions/${id}`)
        setData((prev) => ({
          ...prev,
          questions: prev.questions.filter((item) => item.id !== id),
          tests: prev.tests.map((test) => ({
            ...test,
            questionIds: test.questionIds.filter(
              (questionId) => questionId !== id,
            ),
          })),
        }))
        return true
      } catch (error) {
        return fail(error, 'Impossible de supprimer la question.')
      }
    },
    [fail],
  )

  const addQuestionsToTest = useCallback(
    async (testId, questionIds) => {
      try {
        const { data: test } = await api.post(`/tests/${testId}/questions`, {
          questionIds,
        })
        setData((prev) => ({
          ...prev,
          tests: prev.tests.map((item) => (item.id === testId ? test : item)),
        }))
        return test
      } catch (error) {
        return fail(error, 'Impossible d’associer les questions au test.')
      }
    },
    [fail],
  )

  const removeQuestionFromTest = useCallback(
    async (testId, questionId) => {
      try {
        const { data: test } = await api.delete(
          `/tests/${testId}/questions/${questionId}`,
        )
        setData((prev) => ({
          ...prev,
          tests: prev.tests.map((item) => (item.id === testId ? test : item)),
        }))
        return test
      } catch (error) {
        return fail(error, 'Impossible de retirer la question du test.')
      }
    },
    [fail],
  )

  const moveQuestionInTest = useCallback(
    async (testId, questionId, direction) => {
      try {
        const { data: test } = await api.patch(
          `/tests/${testId}/questions/${questionId}/move`,
          { direction },
        )
        setData((prev) => ({
          ...prev,
          tests: prev.tests.map((item) => (item.id === testId ? test : item)),
        }))
        return test
      } catch (error) {
        return fail(error, 'Impossible de réordonner les questions.')
      }
    },
    [fail],
  )

  const addInvitations = useCallback(
    async (items) => {
      try {
        const { data: created } = await api.post('/invitations', {
          invitations: items,
        })
        setData((prev) => ({
          ...prev,
          invitations: [...created, ...prev.invitations],
        }))
        return created
      } catch (error) {
        return fail(error, 'Impossible de générer les invitations.')
      }
    },
    [fail],
  )

  const updateInvitation = useCallback(
    async (id, patch) => {
      try {
        const { data: invitation } = await api.patch(
          `/invitations/${id}`,
          patch,
        )
        setData((prev) => ({
          ...prev,
          invitations: prev.invitations.map((item) =>
            item.id === id ? invitation : item,
          ),
        }))
        return invitation
      } catch (error) {
        return fail(error, 'Impossible de mettre à jour l’invitation.')
      }
    },
    [fail],
  )

  const deleteInvitation = useCallback(
    async (id) => {
      try {
        await api.delete(`/invitations/${id}`)
        setData((prev) => ({
          ...prev,
          invitations: prev.invitations.filter((item) => item.id !== id),
        }))
        return true
      } catch (error) {
        return fail(error, 'Impossible de supprimer l’invitation.')
      }
    },
    [fail],
  )

  const resetDemo = useCallback(async () => {
    try {
      const { data: seeded } = await api.post('/demo/reset')
      setData({
        tests: seeded.tests,
        questions: seeded.questions,
        invitations: seeded.invitations,
        results: seeded.results,
      })
      setReady(true)
      return seeded
    } catch (error) {
      return fail(error, 'Impossible de réinitialiser la démonstration.')
    }
  }, [fail])

  const value = useMemo(
    () => ({
      ...data,
      loading,
      loadError,
      reload: load,
      addTest,
      updateTest,
      deleteTest,
      duplicateTest,
      setTestStatus,
      addQuestion,
      updateQuestion,
      deleteQuestion,
      addQuestionsToTest,
      removeQuestionFromTest,
      moveQuestionInTest,
      addInvitations,
      updateInvitation,
      deleteInvitation,
      resetDemo,
    }),
    [
      data,
      loading,
      loadError,
      load,
      addTest,
      updateTest,
      deleteTest,
      duplicateTest,
      setTestStatus,
      addQuestion,
      updateQuestion,
      deleteQuestion,
      addQuestionsToTest,
      removeQuestionFromTest,
      moveQuestionInTest,
      addInvitations,
      updateInvitation,
      deleteInvitation,
      resetDemo,
    ],
  )

  if (isAuthenticated && !ready) {
    return (
      <div className="app-loading">
        {loading ? (
          <>
            <Loader2 size={24} className="spin" />
            <p>Chargement de votre espace…</p>
          </>
        ) : (
          <>
            <p>{loadError || 'Impossible de charger vos données.'}</p>
            <button type="button" className="btn btn-primary btn-sm" onClick={load}>
              Réessayer
            </button>
          </>
        )}
      </div>
    )
  }

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData() {
  const context = useContext(DataContext)
  if (!context) throw new Error('useData doit être utilisé dans DataProvider')
  return context
}
