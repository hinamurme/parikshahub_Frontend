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
