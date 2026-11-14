import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import ProtectedRoute from './components/ProtectedRoute'
import Dashboard from './pages/Dashboard'
import Invitations from './pages/Invitations'
import Login from './pages/Login'
import Questions from './pages/Questions'
import Results from './pages/Results'
import Tests from './pages/Tests'

export default function App() {
  return (
    <Routes>
      <Route path="/connexion" element={<Login />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route
            path="/"
            element={<Navigate to="/tableau-de-bord" replace />}
          />
          <Route path="/tableau-de-bord" element={<Dashboard />} />
          <Route path="/tests" element={<Tests />} />
          <Route path="/questions" element={<Questions />} />
          <Route path="/invitations" element={<Invitations />} />
          <Route path="/resultats" element={<Results />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
