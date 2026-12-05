import { Route } from 'react-router-dom'
import { pagePath } from '../../config/panels'
import DashboardPage from './pages/DashboardPage'
import { LoginSecurityPage, RegistrationPage } from './pages/AccountPages'
import PersonalInfoPage from './pages/PersonalInfoPage'
import ApplicationFormPage from './pages/ApplicationFormPage'
import { DisabilityPage, DocumentUploadPage, PhotoUploadPage, ScribePage } from './pages/DocumentPages'
import { ApplicationStatusPage, DistrictPreferencesPage } from './pages/ApplicationPages'
import { FeePaymentPage, ObjectionPaymentPage, PaymentHistoryPage } from './pages/PaymentPages'
import { AdmitCardPage, QrVerificationPage } from './pages/AdmitCardPages'
import { AnswerKeyPage, ObjectionsPage, ResultPage } from './pages/ScoringPages'
import HistoryPage from './pages/HistoryPage'

// Sidebar page name -> Candidate Portal page
const pages = {
  'Candidate Dashboard': DashboardPage,
  Registration: RegistrationPage,
  Login: LoginSecurityPage,
  'Personal Information': PersonalInfoPage,
  'Application Form': ApplicationFormPage,
  'Document Upload': DocumentUploadPage,
  'Photo Upload': PhotoUploadPage,
  'Disability Information': DisabilityPage,
  'Scribe Requirements': ScribePage,
  'District Preferences': DistrictPreferencesPage,
  'Application Status': ApplicationStatusPage,
  'Fee Payment': FeePaymentPage,
  'Payment History': PaymentHistoryPage,
  'Admit Card': AdmitCardPage,
  'QR Verification': QrVerificationPage,
  'Provisional Answer Key': AnswerKeyPage,
  'Answer Key Objections': ObjectionsPage,
  'Objection Payment': ObjectionPaymentPage,
  'Result & Marks': ResultPage,
  'Application History': HistoryPage,
}

// Routes of the Candidate Portal: each sidebar page has its own screen.
export function candidateRoutes(panel) {
  return panel.pages.map((page, index) => {
    const Page = pages[page]
    return index === 0
      ? <Route key={page} index element={<Page />} />
      : <Route key={page} path={pagePath(panel, page).slice(panel.base.length + 1)} element={<Page />} />
  })
}
