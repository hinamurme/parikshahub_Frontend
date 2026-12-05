import { Navigate, Route, Routes } from 'react-router-dom'
import { panelConfigs } from '../config/panels'
import ProtectedRoute from './ProtectedRoute'
import { panelRoutes } from './panelRoutes'
import PanelLayout from '../components/common/PanelLayout'
import LoginPage from '../components/common/LoginPage'
import RegisterPage from '../panels/candidate/pages/RegisterPage'
import { candidateRoutes } from '../panels/candidate/CandidateRoutes'

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      {panelConfigs.map(panel => (
        <Route key={panel.key} path={`${panel.base}/*`} element={<ProtectedRoute panel={panel.key}><PanelLayout config={panel} /></ProtectedRoute>}>
          {panel.key === 'candidate' ? candidateRoutes(panel) : panelRoutes(panel)}
        </Route>
      ))}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}
