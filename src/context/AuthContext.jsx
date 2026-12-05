/* eslint-disable react/only-export-components */
import { useCallback, useEffect, useMemo, useState } from "react";
import { createContext, useContext } from "react";
import { getResource, saveResource, TOKEN_KEY, ACTIVE_ROLE_KEY } from "../services/api";
import { clearLookups } from "../services/lookups";
import { panelConfigs } from "../config/panels";

// The UI shows only what the user's permissions allow. Permissions come from
// the server (login response, refreshed from GET /api/auth/me); hiding things
// here is a convenience - every API call is authorised again on the server.
const AuthContext = createContext(null);

function readUser() {
  try {
    return JSON.parse(localStorage.getItem("ph-user"));
  } catch {
    return null;
  }
}

// Used by existing lookup helpers for the authenticated candidate identifier.
// Authorization and workspace scopes come from /auth/me instead.
export function tokenClaims() {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return {};
  try {
    return JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
  } catch {
    return {};
  }
}

const hasAny = (permissions, required) => {
  const list = Array.isArray(required) ? required : [required];
  return list.length === 0 || list.some((p) => permissions.includes(p));
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (localStorage.getItem(TOKEN_KEY) ? readUser() : null));
  const [activeRole, setActiveRole] = useState(() => localStorage.getItem(ACTIVE_ROLE_KEY) || "");
  const [authLoading, setAuthLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const saveUser = useCallback((next) => {
    localStorage.setItem("ph-user", JSON.stringify(next));
    setUser(next);
  }, []);

  // Refresh permissions from the database-backed /auth/me on every load.
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    getResource("/auth/me")
      .then((me) => {
        const selected = me.roleConfigurations?.some((role) => role.code === localStorage.getItem(ACTIVE_ROLE_KEY))
          ? localStorage.getItem(ACTIVE_ROLE_KEY)
          : me.roleConfigurations?.[0]?.code || "";
        if (selected) localStorage.setItem(ACTIVE_ROLE_KEY, selected);
        else localStorage.removeItem(ACTIVE_ROLE_KEY);
        setActiveRole(selected);
        saveUser(me);
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem("ph-user");
        localStorage.removeItem(ACTIVE_ROLE_KEY);
        clearLookups();
        setUser(null);
        setActiveRole("");
      })
      .finally(() => setAuthLoading(false));
  }, [saveUser]);

  const roleConfigurations = user?.roleConfigurations || [];
  const selectedRole = roleConfigurations.find((role) => role.code === activeRole) || roleConfigurations[0];
  const permissions = useMemo(() => selectedRole?.permissions || user?.permissions || [], [selectedRole, user]);
  const can = useCallback((required) => hasAny(permissions, required || []), [permissions]);

  // Workspaces (panels) this user may open.
  const allowed = useMemo(
    () => (user ? panelConfigs.filter((panel) => can(panel.permission) && (!panel.scope || (selectedRole?.code === panel.scope && selectedRole?.scopeId))).map((panel) => ({ key: panel.key, name: panel.name, base: panel.base, title: selectedRole?.panelName || panel.title })) : []),
    [user, selectedRole, can],
  );

  async function login(identifier, password) {
    const data = await saveResource("/auth/login", { login: identifier, password });
    localStorage.setItem(TOKEN_KEY, data.token);
    clearLookups();
    saveUser(data.user);
    const initialRole = data.user.roleConfigurations?.[0];
    if (initialRole) localStorage.setItem(ACTIVE_ROLE_KEY, initialRole.code);
    setActiveRole(initialRole?.code || "");
    setAuthLoading(false);
    const initialPermissions = initialRole?.permissions || data.user.permissions || [];
    const first = panelConfigs.find((panel) => hasAny(initialPermissions, panel.permission) && (!panel.scope || (initialRole?.code === panel.scope && initialRole?.scopeId)));
    return first?.base || "/login";
  }

  async function switchRole(roleCode) {
    const role = roleConfigurations.find((item) => item.code === roleCode);
    if (!role) throw new Error("That role is not assigned to this account");
    const refreshedRole = await saveResource("/auth/active-role", { roleCode });
    saveUser({
      ...user,
      roleConfigurations: roleConfigurations.map((item) => item.code === roleCode
        ? { ...item, ...refreshedRole, code: roleCode }
        : item),
    });
    localStorage.setItem(ACTIVE_ROLE_KEY, roleCode);
    setActiveRole(roleCode);
    const nextPanel = panelConfigs.find((panel) => hasAny(role.permissions || [], panel.permission) && (!panel.scope || (role.code === panel.scope && role.scopeId)));
    return nextPanel?.base || "/login";
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem("ph-user");
    localStorage.removeItem(ACTIVE_ROLE_KEY);
    clearLookups();
    setUser(null);
    setActiveRole("");
  }

  const canAccess = (panelKey) => allowed.some((item) => item.key === panelKey);

  return <AuthContext.Provider value={{ user, permissions, can, allowed, canAccess, login, logout, authLoading, roleConfigurations, activeRole, switchRole }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
