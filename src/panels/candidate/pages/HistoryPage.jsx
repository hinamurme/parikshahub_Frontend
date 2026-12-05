import { useState } from "react";
import { Bell, CreditCard, FileText, MapPin, QrCode, Search, Trophy, Upload, UserRound } from "lucide-react";
import { formatDate, getAdmitCards, getHistory, getNotifications, getObjections, getPayments, rupees } from "../services/candidateApi";
import { useResource } from "../hooks/useResource";
import { Alert, Async, Card, PageHeader, Timeline } from "../components/ui";

// Audit-log action -> readable title
const ACTIONS = {
  CANDIDATE_REGISTERED: ["Candidate registration", UserRound, "blue"],
  PROFILE_UPDATED: ["Profile updated", UserRound, "slate"],
  PHOTO_UPLOADED: ["Photograph uploaded", Upload, "purple"],
  DOCUMENT_UPLOADED: ["Document uploaded", Upload, "purple"],
  APPLICATION_CREATED: ["Application created", FileText, "blue"],
  APPLICATION_SUBMITTED: ["Application submitted", FileText, "green"],
  STATUS_PAID: ["Fee payment recorded", CreditCard, "green"],
  STATUS_FEE_WAIVED: ["Fee waived", CreditCard, "green"],
  STATUS_SEAT_ALLOCATED: ["Centre allocated", MapPin, "green"],
  STATUS_ADMIT_CARD_ISSUED: ["Admit card issued", QrCode, "green"],
};

const settle = (p) => p.catch(() => null);

const CATEGORIES = ["All activity", "Profile & documents", "Application", "Payments", "Admit card", "Objections & results", "Notifications"];

// One chronological list from every service's records, newest first.
function buildTimeline(data) {
  const items = [];
  for (const log of data.history || []) {
    const [title, icon, tone] = ACTIONS[log.action] || [log.action.replaceAll("_", " ").toLowerCase().replace(/^./, (c) => c.toUpperCase()), FileText, "slate"];
    const details = log.details && typeof log.details === "object" ? Object.entries(log.details).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : typeof v === "object" ? JSON.stringify(v) : v}`).join(" · ") : "";
    const cat = /PAID|WAIVED/.test(log.action) ? "Payments" : /ADMIT/.test(log.action) ? "Admit card" : log.entityType === "Application" ? "Application" : "Profile & documents";
    items.push({ key: `a-${log.createdAt}-${log.action}`, at: log.createdAt, title, description: details || log.entityType, icon, tone, cat });
  }
  for (const p of data.payments || []) {
    const label = p.purpose === "OBJECTION_FEE" ? "Objection fee" : "Application fee";
    items.push({ key: `p-${p.id}`, at: p.createdAt, title: `${label} generated`, description: `${rupees(p.amountPaise)} · current status ${p.status}`, icon: CreditCard, tone: "amber", cat: "Payments" });
    if (p.paidAt) items.push({ key: `pp-${p.id}`, at: p.paidAt, title: `${label} paid`, description: rupees(p.amountPaise), icon: CreditCard, tone: "green", cat: "Payments" });
  }
  for (const c of data.cards || []) {
    if (c.generatedAt) items.push({ key: `c-${c.admitCardId}`, at: c.generatedAt, title: `Admit card generated (version ${c.version})`, description: `Roll number ${c.rollNumber} · ${c.cardStatus}`, icon: QrCode, tone: c.cardStatus === "INVALIDATED" ? "red" : "green", cat: "Admit card" });
  }
  for (const o of data.objections || []) {
    items.push({ key: `o-${o.id}`, at: o.createdAt, title: `Objection raised on Q${o.questionNumber}`, description: `Claimed ${o.claimedOptions.join(", ")} · ${o.status}`, icon: Trophy, tone: "purple", cat: "Objections & results" });
    if (o.review) items.push({ key: `or-${o.id}`, at: o.review.reviewedAt, title: `Objection on Q${o.questionNumber} ${o.review.decision.toLowerCase()}`, description: o.review.remarks, icon: Trophy, tone: o.review.decision === "UPHELD" ? "green" : "red", cat: "Objections & results" });
  }
  for (const n of data.notifications || []) {
    items.push({ key: `n-${n.id}`, at: n.createdAt, title: `Message: ${n.templateCode.replaceAll("_", " ").toLowerCase()}`, description: n.body, icon: Bell, tone: "slate", cat: "Notifications" });
  }
  return items.sort((a, b) => new Date(b.at) - new Date(a.at)).map((item) => ({ ...item, time: formatDate(item.at) }));
}

async function loadHistory() {
  const [history, payments, cards, objections, notifications] = await Promise.all([getHistory(), settle(getPayments()), settle(getAdmitCards()), settle(getObjections()), settle(getNotifications())]);
  return { history, payments, cards, objections, notifications };
}

export default function HistoryPage() {
  const resource = useResource(loadHistory);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);


  return (
    <>
      <PageHeader title="Application History" crumbs={["Application History"]} description="A complete, chronological record of everything on your account." />
      <Async resource={resource}>
        {(data) => {
          const missing = ["payments", "cards", "objections", "notifications"].filter((k) => data[k] === null);
          const all = buildTimeline(data);
          const shown = all.filter((item) => (category === CATEGORIES[0] || item.cat === category) && `${item.title} ${item.description}`.toLowerCase().includes(query.toLowerCase()));
          return (
            <Card title="Timeline" subtitle={`${all.length} events · newest first`}>
              {missing.length > 0 && <Alert tone="warning">Some records could not be loaded: {missing.join(", ")}.</Alert>}
              <div className="mb-4 flex flex-wrap gap-2">
                <label className="flex h-8 w-[260px] items-center gap-2 rounded-md border border-slate-200 px-2.5 text-slate-400">
                  <Search size={14} />
                  <input aria-label="Search history" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search activity…" className="w-full border-0 bg-transparent text-[10px] text-slate-700 outline-none" />
                </label>
                <select aria-label="Filter activity" value={category} onChange={(e) => setCategory(e.target.value)} className="h-8 rounded-md border border-slate-200 bg-white px-2 text-[10px] text-slate-600">
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <Timeline items={shown} />
            </Card>
          );
        }}
      </Async>
    </>
  );
}
