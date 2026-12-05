import { pagePath, panelConfigs } from "../../../config/panels";
import { requiredDocuments } from "./candidateApi";

const portal = panelConfigs.find((panel) => panel.key === "candidate");
export const link = (page) => pagePath(portal, page);

const FEE_DONE = ["PAID", "FEE_WAIVED", "SEAT_ALLOCATED", "ADMIT_CARD_ISSUED"];
export const APPLICATION_FLOW = ["DRAFT", "SUBMITTED", "FEE PAID / WAIVED", "SEAT_ALLOCATED", "ADMIT_CARD_ISSUED"];

export function flowIndex(status) {
  return { DRAFT: 0, SUBMITTED: 1, PAID: 2, FEE_WAIVED: 2, SEAT_ALLOCATED: 3, ADMIT_CARD_ISSUED: 4 }[status] ?? 0;
}

// The candidate's journey, derived only from backend data.
export function candidateSteps({ account, profile, applications = [], payments = [] }) {
  const application = applications[0];
  const docs = new Set((profile?.documents || []).map((d) => d.type));
  const missingDocs = requiredDocuments(profile).filter((t) => !docs.has(t));
  const feePayment = application && payments.find((p) => p.purpose === "APPLICATION_FEE" && p.referenceId === application.id);
  const feeDone = (application && FEE_DONE.includes(application.status)) || ["SUCCEEDED", "WAIVED"].includes(feePayment?.status);

  return [
    { key: "register", label: "Registration", done: Boolean(profile), page: "Registration" },
    { key: "phone", label: "Mobile number verified", done: Boolean(account?.phoneVerified), page: "Registration", action: "Verify mobile" },
    { key: "address", label: "Address & personal details", done: Boolean(profile?.address), page: "Personal Information", action: "Add address" },
    { key: "photo", label: "Photograph uploaded", done: Boolean(profile?.photo), page: "Photo Upload", action: "Upload photo" },
    { key: "docs", label: "Required documents uploaded", done: missingDocs.length === 0, page: "Document Upload", action: "Upload documents", detail: missingDocs },
    { key: "application", label: "Application created", done: Boolean(application), page: "Application Form", action: "Start application" },
    { key: "submitted", label: "Application submitted", done: Boolean(application && application.status !== "DRAFT"), page: "Application Form", action: "Submit application" },
    { key: "fee", label: "Fee paid / waived", done: Boolean(feeDone), page: "Fee Payment", action: "Pay fee" },
  ];
}

export function completion(steps) {
  return Math.round((steps.filter((s) => s.done).length / steps.length) * 100);
}

// Pending / Generating / Available / Invalid as the candidate should see it.
export function cardState(card) {
  if (!card) return { label: "Pending", status: "PENDING" };
  if (card.cardStatus === "INVALIDATED" || card.generationStatus === "INVALIDATED") return { label: "Invalid", status: "INVALID" };
  if (card.generationStatus === "GENERATED") return { label: "Available", status: "AVAILABLE" };
  if (card.generationStatus === "FAILED") return { label: "Generating (retrying)", status: "GENERATING" };
  return { label: "Generating", status: "GENERATING" };
}
