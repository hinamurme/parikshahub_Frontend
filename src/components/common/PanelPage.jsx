import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowDownToLine,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  CreditCard,
  FileText,
  Plus,
  RefreshCw,
  Search,
  TicketCheck,
  Users,
  X,
} from "lucide-react";
import { Navigate, useNavigate } from "react-router-dom";
import { pageEndpoints, pagePath, pageRequires } from "../../config/panels";
import { useAuth } from "../../context/AuthContext";
import api, { errorMessage, getResource, saveResource } from "../../services/api";
import { loadDistricts, loadExams, resolvePath, resolveValue } from "../../services/lookups";

const iconMap = {
  users: Users,
  file: FileText,
  credit: CreditCard,
  building: Building2,
  ticket: TicketCheck,
  activity: Activity,
};
const examStages = ["DRAFT", "OPEN", "CLOSED", "ALLOCATED"];
const hiddenKeys = new Set(["passwordHash", "apiKeyHash", "secret", "signingSecret"]);
const btn = "inline-flex h-[34px] items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-[11px] font-semibold text-slate-600 hover:bg-slate-50";
const btnPrimary = "inline-flex h-[34px] items-center justify-center gap-2 rounded-md border border-blue-700 bg-blue-700 px-3 text-[11px] font-semibold text-white shadow-sm hover:bg-blue-800";
const th = "border-b border-slate-200 bg-slate-50 px-2.5 py-2 text-[9px] font-semibold uppercase tracking-wider text-slate-400";
const td = "border-b border-slate-100 px-2.5 py-2 text-[10px] text-slate-600";
const inputClass = "h-[34px] rounded-md border border-slate-200 bg-white px-2.5 text-[11px] font-normal text-slate-700 outline-none";

const isDate = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value);
const humanize = (key) => key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]/g, " ").replace(/^./, (c) => c.toUpperCase());

function formatValue(value) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (isDate(value)) return new Date(value).toLocaleString();
  if (Array.isArray(value)) return value.every((v) => typeof v !== "object") ? value.join(", ") : `${value.length} items`;
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

// Any backend response -> { rows, total, paged }
function normalise(data, select) {
  let value = select ? data?.[select] : data;
  if (value && !Array.isArray(value) && Array.isArray(value.items)) return { rows: value.items, total: value.total ?? value.items.length, paged: "total" in value };
  if (Array.isArray(value)) {
    const rows = value.map((item) => (item !== null && typeof item === "object" ? item : { value: item }));
    return { rows, total: rows.length, paged: false };
  }
  if (value && typeof value === "object") {
    const rows = Object.entries(value).map(([field, v]) => ({ field: humanize(field), value: v }));
    return { rows, total: rows.length, paged: false };
  }
  if (value === null || value === undefined) return { rows: [], total: 0, paged: false };
  return { rows: [{ value }], total: 1, paged: false };
}

function statValue(data) {
  if (data && typeof data === "object" && "total" in data) return data.total;
  if (Array.isArray(data)) return data.length;
  return data ? 1 : 0;
}

// Header / row button: fill the path and body, ask for a value if needed, call the API.
async function runRequest(action, row = {}) {
  const path = await resolvePath(action.path, row);
  const body = { ...(action.body || {}) };
  for (const key of Object.keys(body)) body[key] = await resolveValue(body[key]);
  if (action.prompt) {
    const answer = window.prompt(action.promptLabel || action.prompt);
    if (answer === null) return null;
    body[action.prompt] = answer.trim();
  }
  return saveResource(path, body, action.method || "post");
}

function exportCsv(rows, columns, name) {
  const escape = (v) => `"${formatValue(v).replaceAll('"', '""')}"`;
  const csv = [columns.map(humanize).join(","), ...rows.map((row) => columns.map((c) => escape(row[c])).join(","))].join("\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  link.download = `${name.toLowerCase().replaceAll(" ", "-")}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}

// One generic staff page: table + filters + dashboard cards + forms, driven by
// config/panels.js. Rendered with key={page}, so its state resets per page.
export default function PanelPage({ config, page }) {
  const navigate = useNavigate();
  const { can } = useAuth();
  const pageAllowed = can(pageRequires(config, page));
  const rawEndpoint = useMemo(() => pageEndpoints[config.key]?.[page] || {}, [config.key, page]);
  // Hide every action this user may not perform (the API refuses them anyway).
  const endpoint = useMemo(
    () => ({
      ...rawEndpoint,
      stats: (rawEndpoint.stats || []).filter((card) => can(card.requires || [])),
      actions: (rawEndpoint.actions || []).filter((action) => can(action.requires || [])),
      rowActions: (rawEndpoint.rowActions || []).filter((action) => can(action.requires || [])),
      create: rawEndpoint.create && can(rawEndpoint.create.requires || []) ? rawEndpoint.create : undefined,
    }),
    [rawEndpoint, can],
  );
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [paged, setPaged] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [pageNo, setPageNo] = useState(1);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const [options, setOptions] = useState({});
  const [formResult, setFormResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState([]);
  const [exams, setExams] = useState([]);
  const [reloadKey, setReloadKey] = useState(0);
  const pageSize = 6;
  const dashboard = page.toLowerCase().includes("dashboard");
  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  // main table data
  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        if (!pageAllowed) return;
        if (endpoint.unavailable) throw new Error(endpoint.unavailable);
        if (!endpoint.path) throw new Error("No backend endpoint is configured for this page.");
        const path = await resolvePath(endpoint.path);
        const params = { page: pageNo, pageSize };
        if (endpoint.serverStatus && status !== "All statuses") params.status = status;
        if (endpoint.serverSearch && query) params.search = query;
        const data = endpoint.root
          ? (await api.get(path, { baseURL: api.defaults.baseURL.replace(/\/api\/?$/, ""), params })).data
          : await getResource(path, params);
        if (!active) return;
        const result = normalise(data, endpoint.select);
        let rows = result.rows;
        if (endpoint.filter) rows = rows.filter((row) => Object.entries(endpoint.filter).every(([k, v]) => row[k] === v));
        setItems(rows);
        setTotal(endpoint.filter ? rows.length : result.total);
        setPaged(result.paged && !endpoint.filter);
      } catch (err) {
        if (!active) return;
        setItems([]);
        setTotal(0);
        setPaged(false);
        setError(err.response || err.request ? errorMessage(err) : err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    const timer = setTimeout(load, endpoint.serverSearch ? 300 : 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [endpoint, pageNo, status, query, reloadKey, pageAllowed]);

  // dashboard cards + exam progress
  useEffect(() => {
    if (!dashboard || !pageAllowed) return;
    let active = true;
    const cards = endpoint.stats || [];
    setStats(cards.map((card) => ({ ...card, value: "…" })));
    Promise.all(
      cards.map(async (card) => {
        try {
          const data = await getResource(await resolvePath(card.path), { page: 1, pageSize: 1 });
          const raw = card.metric ? data?.[card.metric] : statValue(data);
          const value = card.format === "rupees"
            ? `₹${((Number(raw) || 0) / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`
            : (Number(raw) || 0).toLocaleString("en-IN");
          return { ...card, value };
        } catch {
          return { ...card, value: "—" };
        }
      }),
    ).then((result) => active && setStats(result));
    loadExams()
      .then((list) => active && setExams(list))
      .catch(() => active && setExams([]));
    return () => {
      active = false;
    };
  }, [dashboard, endpoint, reloadKey, pageAllowed]);

  const columns = useMemo(() => {
    const keys = [];
    for (const row of items.slice(0, 25)) for (const key of Object.keys(row)) if (!keys.includes(key) && !hiddenKeys.has(key)) keys.push(key);
    const simple = keys.filter((key) => items.some((row) => row[key] !== null && typeof row[key] !== "object"));
    const chosen = (simple.length ? simple : keys).filter((key) => key !== "status").slice(0, 7);
    return keys.includes("status") ? [...chosen, "status"] : chosen;
  }, [items]);

  const statuses = useMemo(() => [...new Set(items.map((row) => row.status).filter(Boolean))], [items]);
  const filtered = useMemo(
    () =>
      items.filter(
        (row) =>
          (endpoint.serverSearch || Object.values(row).map(formatValue).join(" ").toLowerCase().includes(query.toLowerCase())) &&
          (endpoint.serverStatus || status === "All statuses" || row.status === status),
      ),
    [items, query, status, endpoint],
  );
  const shown = paged ? filtered : filtered.slice((pageNo - 1) * pageSize, pageNo * pageSize);
  const count = paged ? total : filtered.length;
  const statusOptions = endpoint.serverStatus && status !== "All statuses" && !statuses.includes(status) ? [...statuses, status] : statuses;

  async function openCreate() {
    const create = endpoint.create;
    const initial = {};
    for (const field of create.fields) initial[field.name] = await resolveValue(field.default ?? "").catch(() => "");
    const loaded = {};
    for (const field of create.fields) {
      try {
        if (field.source === "exams") loaded[field.name] = (await loadExams()).map((e) => [e.id, `${e.name} (${e.code})`]);
        if (field.source === "districts") loaded[field.name] = (await loadDistricts()).map((d) => [d.code, `${d.name} (${d.code})`]);
        if (field.source === "templates") loaded[field.name] = (await getResource("/notifications/templates")).map((t) => [t.code, t.code]);
        if (field.options) loaded[field.name] = field.options.map((o) => [o, o]);
        if (loaded[field.name] && !initial[field.name]) initial[field.name] = loaded[field.name][0]?.[0] ?? "";
      } catch {
        loaded[field.name] = [];
      }
    }
    setOptions(loaded);
    setForm(initial);
    setFormResult(null);
    setModal(create.title || "Add record");
  }

  async function save(event) {
    event.preventDefault();
    const create = endpoint.create;
    setSaving(true);
    setFormResult(null);
    try {
      const path = await resolvePath(create.path, form);
      const body = {};
      for (const field of create.fields) {
        const raw = form[field.name];
        if (field.optional && (raw === "" || raw === undefined)) continue;
        if (field.type === "number") body[field.name] = Number(raw);
        else if (field.type === "json") body[field.name] = JSON.parse(raw || "null");
        else if (field.type === "datetime") body[field.name] = new Date(raw).toISOString();
        else if (field.multiple) body[field.name] = [raw];
        else body[field.name] = typeof raw === "string" ? raw.trim() : raw;
      }
      if (create.method === "get") {
        setFormResult({ ok: true, data: await getResource(path, body) });
        return;
      }
      await saveResource(path, body, create.method || "post");
      setModal(null);
      setNotice({ ok: true, text: "Saved successfully." });
      reload();
    } catch (err) {
      setFormResult({ ok: false, text: err instanceof SyntaxError ? "Invalid JSON: " + err.message : errorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  async function act(action, row) {
    setNotice(null);
    try {
      const result = await runRequest(action, row);
      if (result === null) return;
      setNotice({ ok: true, text: `${action.label}: done.` });
      reload();
    } catch (err) {
      setNotice({ ok: false, text: `${action.label} failed: ${err.response || err.request ? errorMessage(err) : err.message}` });
    }
  }

  const currentExam = exams[0];
  const stageIndex = currentExam ? examStages.indexOf(currentExam.status) + 1 : 0;
  const progress = Math.round((stageIndex / examStages.length) * 100);
  const detailRow = modal?.startsWith("Details") ? items[Number(modal.split("#")[1])] : null;

  if (!pageAllowed) {
    // Landing page not allowed (e.g. an evaluator in the scanning workspace): go to the first allowed page.
    const firstAllowed = config.pages.find((p) => can(pageRequires(config, p)));
    if (page === config.pages[0] && firstAllowed) return <Navigate to={pagePath(config, firstAllowed)} replace />;
    return (
      <div className="grid min-h-[50vh] place-items-center text-center">
        <div>
          <h1 className="m-0 font-display text-[19px] font-bold text-slate-900">Not permitted</h1>
          <p className="mt-1 text-[11px] text-slate-500">Your role does not have access to {page}.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-120px)]">
      <div className="mb-5 flex items-end justify-between max-[700px]:mb-4 max-[700px]:flex-col max-[700px]:items-start max-[700px]:gap-3">
        <div>
          <div className="mb-2 text-[10px] text-slate-400">
            Workspace <span>/</span> {config.name}
          </div>
          <h1 className="m-0 font-display text-[23px] font-bold tracking-tight text-slate-900 max-[700px]:text-[21px]">{page}</h1>
          <p className="mt-1.5 text-[11px] text-slate-400">
            {dashboard
              ? "Here is what is happening across your examination workspace."
              : `Manage ${page.toLowerCase()} and review the latest records.`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 max-[700px]:w-full">
          <button className={btn} onClick={reload}>
            <RefreshCw size={16} /> Refresh
          </button>
          {(endpoint.actions || []).map((action) => (
            <button key={action.label} className={btn} onClick={() => act(action)}>
              <Activity size={16} /> {action.label}
            </button>
          ))}
          {endpoint.create && (
            <button className={`${btnPrimary} max-[700px]:flex-1`} onClick={openCreate}>
              <Plus size={16} /> {endpoint.create.title || "Add new"}
            </button>
          )}
        </div>
      </div>
      {notice && (
        <div className={`mb-3.5 flex items-center justify-between rounded-md px-3 py-2 text-[11px] ${notice.ok ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
          <span>{notice.text}</span>
          <button className="border-0 bg-transparent" onClick={() => setNotice(null)} aria-label="Dismiss">
            <X size={14} />
          </button>
        </div>
      )}
      {dashboard && (
        <>
          <div className="mb-3.5 grid grid-cols-3 gap-3 max-[1000px]:grid-cols-2 max-[700px]:gap-2 max-[380px]:grid-cols-1">
            {stats.map((item) => {
              const Icon = iconMap[item.icon] || Activity;
              return (
                <article className="relative h-[105px] rounded-lg border border-slate-200 bg-white p-3.5 shadow-sm max-[700px]:h-[97px] max-[700px]:p-3 max-[380px]:h-auto max-[380px]:min-h-[87px]" key={item.label}>
                  <div className={`grid size-[29px] place-items-center rounded-md ${item.tone === "blue" ? "bg-blue-50 text-blue-700" : item.tone === "green" ? "bg-emerald-50 text-emerald-600" : item.tone === "purple" ? "bg-violet-50 text-violet-600" : "bg-orange-50 text-orange-600"}`}>
                    <Icon size={18} />
                  </div>
                  <div className="mt-2 font-display text-xl font-bold tracking-tight text-slate-900 max-[700px]:text-[17px]">{item.value}</div>
                  <div className="mt-0.5 text-[10px] text-slate-500 max-[700px]:text-[9px]">{item.label}</div>
                </article>
              );
            })}
          </div>
          <div className="mb-3.5 grid grid-cols-[1.55fr_1fr] gap-3 max-[1000px]:grid-cols-1 max-[700px]:gap-2">
            <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm max-[700px]:p-3">
              <div className="mb-3 flex items-start justify-between">
                <div>
                  <h2 className="m-0 font-display text-[13px] font-bold text-slate-800">Examinations</h2>
                  <p className="mt-1 text-[10px] text-slate-400">Latest exams configured on the platform</p>
                </div>
              </div>
              {exams.length === 0 && <p className="text-[10px] text-slate-400">No exams found.</p>}
              {exams.slice(0, 4).map((exam) => (
                <div className="flex items-center gap-2.5 border-t border-slate-100 py-2.5 max-[700px]:gap-2" key={exam.id}>
                  <span className={`grid size-[27px] place-items-center rounded-full ${exam.status === "OPEN" ? "bg-emerald-50 text-emerald-600" : exam.status === "DRAFT" ? "bg-amber-50 text-amber-600" : "bg-blue-50 text-blue-700"}`}>
                    <CheckCircle2 size={15} />
                  </span>
                  <div className="flex min-w-0 flex-col gap-1">
                    <strong className="text-[10px] font-semibold text-slate-700">{exam.name}</strong>
                    <span className="text-[9px] text-slate-400">
                      {exam.code} · {(exam.shifts || []).length} shifts · {exam.status}
                    </span>
                  </div>
                  <time className="ml-auto text-[9px] text-slate-400">{formatValue(exam.createdAt)}</time>
                </div>
              ))}
            </section>
            <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm max-[1000px]:min-h-[200px] max-[700px]:p-3">
              <div className="mb-3 flex items-start justify-between">
                <div>
                  <h2 className="m-0 font-display text-[13px] font-bold text-slate-800">Examination Progress</h2>
                  <p className="mt-1 text-[10px] text-slate-400">{currentExam ? currentExam.name : "No exam yet"}</p>
                </div>
                {currentExam && <span className="inline-flex items-center whitespace-nowrap rounded-full bg-blue-50 px-2 py-1 text-[9px] font-semibold text-blue-700 before:mr-1.5 before:size-1.5 before:rounded-full before:bg-current">{currentExam.status}</span>}
              </div>
              <div className="my-4 font-display text-[31px] font-bold text-slate-800">
                {progress}<span>%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                <i className="block h-full bg-blue-700" style={{ width: `${progress}%` }} />
              </div>
              <div className="mt-2 flex justify-between text-[9px] text-slate-400">
                <span>Completed stages</span>
                <b>
                  {stageIndex} of {examStages.length}
                </b>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <div>
                  <strong className="block text-[10px] text-slate-700">Quick action</strong>
                  <span className="mt-1 block text-[9px] text-slate-400">Open {config.pages[1]}</span>
                </div>
                <button aria-label={`Open ${config.pages[1]}`} onClick={() => navigate(pagePath(config, config.pages[1]))}>
                  <ArrowUpRight size={17} />
                </button>
              </div>
            </section>
          </div>
        </>
      )}
      <section className="rounded-lg border border-slate-200 bg-white px-4 pt-4 shadow-sm max-[700px]:px-2.5 max-[700px]:pt-3">
        <div className="mb-3 flex items-start justify-between max-[700px]:items-center">
          <div>
            <h2 className="m-0 font-display text-[13px] font-bold text-slate-800">{dashboard ? "Recent records" : page + " records"}</h2>
            <p className="mt-1 text-[10px] text-slate-400">{loading ? "Loading from server…" : `${count} records from the server`}</p>
          </div>
          <button className={`${btn} max-[700px]:h-[30px] max-[700px]:px-2 max-[700px]:text-[9px]`} disabled={!filtered.length} onClick={() => exportCsv(filtered, columns, page)}>
            <ArrowDownToLine size={16} /> Export
          </button>
        </div>
        <div className="mb-3 flex justify-between gap-2.5">
          <label className="flex h-8 w-[250px] items-center gap-2 rounded-md border border-slate-200 px-2.5 text-slate-400 max-[700px]:w-auto max-[700px]:flex-1">
            <Search size={16} />
            <input
              aria-label="Search records"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                if (endpoint.serverSearch) setPageNo(1);
                else if (!paged) setPageNo(1);
              }}
              className="w-full border-0 bg-transparent text-[10px] text-slate-700 outline-none placeholder:text-slate-400"
              placeholder="Search records..."
            />
          </label>
          {statusOptions.length > 0 && (
            <select
              aria-label="Filter by status"
              className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-[10px] text-slate-600 outline-none max-[700px]:max-w-[110px]"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPageNo(1);
              }}
            >
              <option>All statuses</option>
              {statusOptions.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          )}
        </div>
        <div className="overflow-auto">
          <table className="w-full min-w-[720px] border-collapse whitespace-nowrap text-left">
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column} className={th}>
                    {humanize(column)}
                  </th>
                ))}
                {columns.length > 0 && <th className={th}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {shown.map((row, index) => (
                <tr key={row.id || row.code || `${pageNo}-${index}`}>
                  {columns.map((column) => {
                    const text = formatValue(row[column]);
                    if (column === "status")
                      return (
                        <td key={column} className={td}>
                          <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-1 text-[9px] font-semibold before:mr-1.5 before:size-1.5 before:rounded-full before:bg-current ${/SUCC|DELIVER|APPROV|ACTIVE|COMPLET|ALLOCATED|PAID|ISSUED|UPHELD|PROCESSED|OPEN|PRESENT/.test(text) ? "bg-emerald-50 text-emerald-700" : /FAIL|CANCEL|REJECT|INVALID|ABSENT|WITHDRAWN/.test(text) ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"}`}>
                            {text}
                          </span>
                        </td>
                      );
                    return (
                      <td key={column} className={td} title={text}>
                        {text.length > 40 ? text.slice(0, 40) + "…" : text}
                      </td>
                    );
                  })}
                  <td className={td}>
                    {(endpoint.rowActions || []).map((action) => (
                      <button key={action.label} className="border-0 bg-transparent px-1 py-0.5 text-[9px] font-semibold text-blue-700" onClick={() => act(action, row)}>
                        {action.label}
                      </button>
                    ))}
                    <button className="border-0 bg-transparent px-1 py-0.5 text-[9px] font-semibold text-slate-400" onClick={() => setModal(`Details#${items.indexOf(row)}`)}>
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && shown.length === 0 && (
            <div className="flex h-32 flex-col items-center justify-center gap-1.5 px-4 text-center text-slate-400">
              <Search size={22} />
              <strong>{error ? "Could not load records" : "No records found"}</strong>
              <span className={error ? "text-[11px] text-rose-600" : ""}>{error || "Try another search or status filter."}</span>
            </div>
          )}
          {loading && <div className="flex h-32 items-center justify-center text-[11px] text-slate-400">Loading…</div>}
        </div>
        <div className="flex h-11 items-center justify-between border-t border-slate-100 text-[9px] text-slate-400 max-[700px]:text-[8px]">
          <span>
            Showing {count ? (pageNo - 1) * pageSize + 1 : 0}–{Math.min(pageNo * pageSize, count)} of {count} records
          </span>
          <div>
            <button disabled={pageNo === 1} onClick={() => setPageNo(pageNo - 1)}>
              Previous
            </button>
            <button disabled={pageNo * pageSize >= count} onClick={() => setPageNo(pageNo + 1)}>
              Next
            </button>
          </div>
        </div>
      </section>
      {modal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4" onMouseDown={(event) => event.target === event.currentTarget && setModal(null)}>
          <section className="max-h-[90vh] w-full max-w-[480px] overflow-auto rounded-xl bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="m-0 font-display text-[17px] font-bold">{detailRow ? "Record details" : modal}</h2>
                <p className="mt-1 text-[10px] text-slate-400">{detailRow ? "Loaded from the server" : "Changes are saved to the server"}</p>
              </div>
              <button className="grid size-8 place-items-center rounded-md border-0 bg-transparent text-slate-500 hover:bg-slate-100" onClick={() => setModal(null)} aria-label="Close">
                <X size={18} />
              </button>
            </div>
            {detailRow ? (
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[11px]">
                {Object.entries(detailRow)
                  .filter(([key]) => !hiddenKeys.has(key))
                  .map(([key, value]) => (
                    <div className="contents" key={key}>
                      <dt className="font-semibold text-slate-500">{humanize(key)}</dt>
                      <dd className="m-0 break-all text-slate-700">{value !== null && typeof value === "object" ? <pre className="m-0 whitespace-pre-wrap text-[10px]">{JSON.stringify(value, null, 2)}</pre> : formatValue(value)}</dd>
                    </div>
                  ))}
              </dl>
            ) : (
              <form onSubmit={save} className="grid gap-3">
                {endpoint.create.fields
                  .filter((field) => field.type !== "hidden")
                  .map((field) => (
                    <label key={field.name} className="grid gap-1.5 text-[10px] font-semibold text-slate-600">
                      {field.label}
                      {options[field.name] ? (
                        <select className={inputClass} value={form[field.name] ?? ""} onChange={(event) => setForm({ ...form, [field.name]: event.target.value })}>
                          {options[field.name].map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      ) : field.type === "textarea" || field.type === "json" ? (
                        <textarea required={!field.optional} rows={4} className={`${inputClass} h-auto py-2 font-mono`} value={form[field.name] ?? ""} onChange={(event) => setForm({ ...form, [field.name]: event.target.value })} />
                      ) : (
                        <input
                          required={!field.optional}
                          type={field.type === "datetime" ? "datetime-local" : field.type || "text"}
                          className={inputClass}
                          value={form[field.name] ?? ""}
                          onChange={(event) => setForm({ ...form, [field.name]: event.target.value })}
                        />
                      )}
                    </label>
                  ))}
                {formResult && (
                  <div className={`rounded-md px-2.5 py-2 text-[10px] ${formResult.ok ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
                    {formResult.ok ? <pre className="m-0 whitespace-pre-wrap">{JSON.stringify(formResult.data, null, 2)}</pre> : formResult.text}
                  </div>
                )}
                <div className="mt-1 flex justify-end gap-2">
                  <button type="button" className={btn} onClick={() => setModal(null)}>
                    Cancel
                  </button>
                  <button disabled={saving} className={`${btnPrimary} disabled:opacity-60`}>
                    {saving ? "Saving…" : endpoint.create.method === "get" ? "Submit" : "Save"}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
