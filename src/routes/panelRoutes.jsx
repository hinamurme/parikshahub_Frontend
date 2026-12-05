import { Route } from 'react-router-dom'
import PanelPage from '../components/common/PanelPage'
import { AuditLogPage, PermissionManagementPage, RoleManagementPage, UserManagementPage } from '../components/common/AdminAccessPages'
import { pagePath } from '../config/panels'

// Routes of a staff workspace: one generic PanelPage per configured page.
export function panelRoutes(panel) {
  return panel.pages.map((page, index) => {
    const adminPages = {
      'User Management': <UserManagementPage />,
      'Role & Permission Management': <RoleManagementPage />,
      'Permission Management': <PermissionManagementPage />,
      'Audit Logs': <AuditLogPage />,
    }
    const element = panel.key === 'admin' && adminPages[page]
      ? adminPages[page]
      : <PanelPage key={page} config={panel} page={page} />
    return index === 0
      ? <Route key={page} index element={element} />
      : <Route key={page} path={pagePath(panel, page).slice(panel.base.length + 1)} element={element} />
  })
}
