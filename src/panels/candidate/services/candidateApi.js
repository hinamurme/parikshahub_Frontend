// Every Candidate Portal API call, mapped 1:1 to existing backend routes.
// (backend/src/services/*/routes). No endpoint here is invented.
import axios from "axios";
import api, { getResource, saveResource } from "../../../services/api";

// ---------- auth (application-service /api/auth) ----------
export const register = (data) => saveResource("/auth/register", data);
export const requestOtp = (phone, purpose = "PHONE_VERIFICATION") => saveResource("/auth/otp/request", { phone, purpose });
export const verifyOtp = (phone, code, purpose = "PHONE_VERIFICATION") => saveResource("/auth/otp/verify", { phone, code, purpose });
export const resetPassword = (phone, code, newPassword) => saveResource("/auth/password/reset", { phone, code, newPassword });
export const getAccount = () => getResource("/auth/me");

// ---------- profile (/api/candidates/me) ----------
export const getProfile = () => getResource("/candidates/me");
export const updateProfile = (data) => saveResource("/candidates/me", data, "patch");
export const saveAddress = (data) => saveResource("/candidates/me/address", data, "put");
export const getHistory = () => getResource("/candidates/me/history");

function upload(path, field, file) {
  const form = new FormData();
  form.append(field, file);
  return saveResource(path, form);
}
export const uploadPhoto = (file) => upload("/candidates/me/photo", "photo", file);
export const uploadDocument = (type, file) => upload(`/candidates/me/documents/${type}`, "document", file);
export async function downloadDocumentBlob(type) {
  const response = await api.get(`/candidates/me/documents/${type}`, { responseType: "blob" });
  return response.data;
}

// ---------- applications (/api/applications) ----------
export const getApplications = () => getResource("/applications/me");
export const createApplication = (data) => saveResource("/applications", data);
export const updatePreferences = (id, preferences) => saveResource(`/applications/${id}/preferences`, { preferences }, "put");
export const submitApplication = (id) => saveResource(`/applications/${id}/submit`);
export const getApplicationStatus = (id) => getResource(`/applications/${id}/status`);

// ---------- reference data (exam-service, public) ----------
export const getExams = () => getResource("/exams");
export const getDistricts = () => getResource("/districts");

// ---------- payments (/api/payments) ----------
export const getPayments = () => getResource("/payments/me");
export const getPayment = (id) => getResource(`/payments/${id}`);
export const getPaymentStatus = (id) => getResource(`/payments/${id}/status`);
export async function getPaymentReceipt(id) {
  const response = await api.get(`/payments/${id}/receipt`, { responseType: "blob" });
  return response.data;
}

// One Idempotency-Key per payment for this browser session: a double click or
// a retry after a network error re-uses it, so the backend never opens a
// second attempt (and never double charges).
function idempotencyKey(paymentId) {
  const storeKey = `ph-pay-key:${paymentId}`;
  let key = sessionStorage.getItem(storeKey);
  if (!key) {
    key = crypto.randomUUID().replaceAll("-", "");
    sessionStorage.setItem(storeKey, key);
  }
  return key;
}
export const forgetIdempotencyKey = (paymentId) => sessionStorage.removeItem(`ph-pay-key:${paymentId}`);
export const initiatePayment = (paymentId) =>
  saveResource(`/payments/${paymentId}/attempts`, {}, "post", { "Idempotency-Key": idempotencyKey(paymentId) });

// Payment gateway SIMULATOR checkout (backend/src/simulators/paymentSimulator.js,
// proxied by Vite at /gateway). Assessment only - this is not a real gateway.
export async function simulatorPay(orderId, outcome) {
  const response = await axios.post(`/gateway/orders/${encodeURIComponent(orderId)}/pay`, { outcome }, { timeout: 10000 });
  return response.data;
}

// ---------- admit cards (/api/admit-cards) ----------
export const getAdmitCards = () => getResource("/admit-cards/me");
export async function getAdmitCardPdf(id) {
  const response = await api.get(`/admit-cards/me/${id}/pdf`, { responseType: "blob" });
  return response.data;
}
export const verifyAdmitCard = (token) => getResource("/admit-cards/verify", { token });

// ---------- answer keys & objections (/api/scoring) ----------
export const getAnswerKeys = (examId) => getResource("/scoring/answer-keys", { examId });
export const getAnswerKey = (id) => getResource(`/scoring/answer-keys/${id}`);
export const getObjections = () => getResource("/scoring/objections/me");
export const fileObjection = (data) => saveResource("/scoring/objections", data);

// ---------- results & notifications ----------
export const getResult = (examId) => getResource("/results/me", { examId });
export const getNotifications = () => getResource("/notifications/me");

// ---------- helpers ----------
export const rupees = (paise) => (paise === null || paise === undefined ? "—" : `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`);
export const formatDate = (value, withTime = true) =>
  value ? new Date(value).toLocaleString("en-IN", withTime ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" }) : "—";

export function saveBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const DOCUMENT_TYPES = [
  { type: "ID_PROOF", label: "Identity proof (Aadhaar / PAN)", hint: "Aadhaar or PAN card. The backend stores one identity document." },
  { type: "EDUCATION_CERTIFICATE", label: "Educational certificate", hint: "Highest qualification certificate / marksheet" },
  { type: "CATEGORY_CERTIFICATE", label: "Category certificate", hint: "Required for OBC, SC, ST and EWS candidates" },
  { type: "DISABILITY_CERTIFICATE", label: "Disability certificate", hint: "Required for persons with disability (PwD)" },
  { type: "SIGNATURE", label: "Signature", hint: "Scanned signature" },
];

export const UPLOAD_RULES = {
  document: { maxBytes: 2 * 1024 * 1024, types: ["application/pdf", "image/jpeg", "image/png"], accept: ".pdf,.jpg,.jpeg,.png", label: "PDF, JPG or PNG up to 2 MB" },
  photo: { maxBytes: 500 * 1024, types: ["image/jpeg", "image/png"], accept: ".jpg,.jpeg,.png", label: "JPG or PNG up to 500 KB" },
};

// What the backend checks before allowing submission
// (applicationService.missingRequirements).
export function requiredDocuments(profile) {
  const types = ["ID_PROOF"];
  if (profile && profile.category !== "UR") types.push("CATEGORY_CERTIFICATE");
  if (profile?.isPwd) types.push("DISABILITY_CERTIFICATE");
  return types;
}
