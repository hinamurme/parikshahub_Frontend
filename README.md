24:    key: "admin",
26:    permission: ["platform:admin"],
27:    base: "/admin",
28:    name: "Super Admin",
46:    key: "candidate",
48:    permission: ["candidate:self"],
49:    base: "/candidate",
50:    name: "Candidate Portal",
77:    key: "operations",
79:    permission: ["exam:manage", "allocation:run"],
80:    base: "/exam-operations",
81:    name: "Exam Operations",
100:    key: "finance",
102:    permission: ["payment:manage"],
103:    base: "/finance",
104:    name: "Finance & Payments",
122:    key: "scanning",
124:    permission: ["scanning:operate", "answerkey:manage"],
125:    base: "/scanning",
126:    name: "Scanning & Evaluation",
145:    key: "results",
147:    permission: ["result:manage"],
148:    base: "/results",
149:    name: "Results & Merit",
167:    key: "notifications",
169:    permission: ["notification:manage"],
170:    base: "/notifications",
171:    name: "Notifications",
188:    key: "department",
190:    permission: ["department:read"],
192:    scope: "DEPARTMENT_OFFICER",
193:    base: "/department",
194:    name: "Department Portal",
211:    key: "centre",
213:    permission: ["attendance:mark"],
214:    base: "/centre",
215:    name: "Centre Management",
----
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
----
import axios from "axios";

export const TOKEN_KEY = "ph-token";
export const ACTIVE_ROLE_KEY = "ph-active-role";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  const publicRoleRefresh = config.url?.endsWith("/auth/me");
  const activeRole = localStorage.getItem(ACTIVE_ROLE_KEY);
  if (activeRole && !publicRoleRefresh) config.headers["X-Active-Role"] = activeRole;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem("ph-user");
      localStorage.removeItem(ACTIVE_ROLE_KEY);
      if (window.location.pathname !== "/login") window.location.assign("/login");
    }
    return Promise.reject(error);
  },
);

// Backend envelope: { success: true, data } / { success: false, error: { message, details } }
const unwrap = (response) => (response.data && "data" in response.data ? response.data.data : response.data);

export function errorMessage(error) {
  const body = error?.response?.data?.error;
  if (body) {
    const details = Array.isArray(body.details) ? body.details.map((d) => `${d.path ? d.path + ": " : ""}${d.message}`).join(", ") : "";
    return details ? `${body.message} (${details})` : body.message;
  }
  if (error?.code === "ECONNABORTED") return "Request timed out";
  if (!error?.response) return "Cannot reach the server. Is the backend running on port 4000?";
  return error.message || "Something went wrong";
}

export async function getResource(path, params) {
  return unwrap(await api.get(path, { params }));
}

export async function saveResource(path, data, method = "post", headers) {
  return unwrap(await api.request({ url: path, method, data, headers }));
}

export async function getHealth() {
  const base = (import.meta.env.VITE_API_URL || "/api").replace(/\/api\/?$/, "");
  const response = await axios.get(`${base}/health`, { timeout: 5000 });
  return response.data;
}

export default api;
src/panels/candidate/CandidateRoutes.jsx

src/components/common:
AdminAccessPages.jsx
LoginPage.jsx
PanelLayout.jsx
PanelPage.jsx

src/panels/candidate:
CandidateRoutes.jsx
components
hooks
pages
services

src/panels/candidate/components:
OtpVerify.jsx
PaymentCheckout.jsx
PreferencePicker.jsx
ui.jsx

src/panels/candidate/hooks:
useCandidate.js
useResource.js

src/panels/candidate/pages:
AccountPages.jsx
AdmitCardPages.jsx
ApplicationFormPage.jsx
ApplicationPages.jsx
DashboardPage.jsx
DocumentPages.jsx
HistoryPage.jsx
PaymentPages.jsx
PersonalInfoPage.jsx
RegisterPage.jsx
ScoringPages.jsx

src/panels/candidate/services:
candidateApi.js
progress.js
validation.js
# Logs
logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*
lerna-debug.log*

node_modules
dist
dist-ssr
*.local

# Editor directories and files
.vscode/*
!.vscode/extensions.json
.idea
.DS_Store
*.suo
*.ntvs*
*.njsproj
*.sln
*.sw?
