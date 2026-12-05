/* eslint-disable react/only-export-components */
// Reusable Candidate Portal building blocks (same visual language as the
// rest of ParikshaHub: navy sidebar, white cards, blue primary actions).
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, CheckCircle2, ChevronRight, Info, Loader2, Search, UploadCloud, X } from "lucide-react";

const cx = (...parts) => parts.filter(Boolean).join(" ");

// ---------- layout ----------
export function PageHeader({ title, description, crumbs = [], actions }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3 max-[700px]:flex-col max-[700px]:items-start">
      <div>
        <nav aria-label="Breadcrumb" className="mb-2 flex flex-wrap items-center gap-1 text-[10px] text-slate-400">
          <Link to="/candidate" className="text-slate-400 no-underline hover:text-blue-700">Candidate Portal</Link>
          {crumbs.map((crumb) => (
            <span key={crumb} className="flex items-center gap-1">
              <ChevronRight size={11} />
              {crumb}
            </span>
          ))}
        </nav>
        <h1 className="m-0 font-display text-[22px] font-bold tracking-tight text-slate-900">{title}</h1>
        {description && <p className="mt-1 text-[11px] text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, subtitle, actions, children, className = "", bodyClassName = "" }) {
  return (
    <section className={cx("rounded-lg border border-slate-200 bg-white shadow-sm", className)}>
      {(title || actions) && (
        <header className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <div>
            {title && <h2 className="m-0 font-display text-[13px] font-bold text-slate-800">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-[10px] text-slate-400">{subtitle}</p>}
          </div>
          {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
        </header>
      )}
      <div className={cx("p-4", bodyClassName)}>{children}</div>
    </section>
  );
}

export function Grid({ cols = 2, children, className = "" }) {
  const map = { 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4" };
  return <div className={cx("grid gap-3 max-[1000px]:grid-cols-1", map[cols], className)}>{children}</div>;
}

const tones = {
  blue: "bg-blue-50 text-blue-700",
  green: "bg-emerald-50 text-emerald-600",
  amber: "bg-amber-50 text-amber-600",
  red: "bg-rose-50 text-rose-600",
  purple: "bg-violet-50 text-violet-600",
  slate: "bg-slate-100 text-slate-500",
};

export function StatCard({ icon: Icon, label, value, hint, tone = "blue", to }) {
  const body = (
    <article className="flex h-full items-start gap-3 rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition hover:border-blue-200">
      {Icon && (
        <span className={cx("grid size-8 shrink-0 place-items-center rounded-md", tones[tone])}>
          <Icon size={17} />
        </span>
      )}
      <div className="min-w-0">
        <div className="text-[10px] text-slate-500">{label}</div>
        <div className="mt-0.5 truncate font-display text-[16px] font-bold text-slate-900">{value}</div>
        {hint && <div className="mt-0.5 text-[9px] text-slate-400">{hint}</div>}
      </div>
    </article>
  );
  return to ? <Link to={to} className="no-underline">{body}</Link> : body;
}

// ---------- status ----------
const badgeTone = (status = "") => {
  const s = String(status).toUpperCase();
  if (/(SUCCEEDED|SUCCESS|PAID|FEE_WAIVED|WAIVED|GENERATED|ACTIVE|VALID$|^VALID|APPROVED|UPHELD|PROCESSED|DELIVERED|SUBMITTED|SEAT_ALLOCATED|ADMIT_CARD_ISSUED|AVAILABLE|VERIFIED|UPLOADED|COMPLETE|PUBLISHED|FINAL)/.test(s)) return "bg-emerald-50 text-emerald-700";
  if (/(FAIL|INVALID|REJECT|WITHDRAWN|SUPERSEDED|NOT_FOUND|MISSING|EXPIRED)/.test(s)) return "bg-rose-50 text-rose-700";
  if (/(PENDING|DRAFT|QUEUED|GENERATING|PROVISIONAL|AWAITING|TIMED_OUT|SENDING|IN_PROGRESS|NOT_PUBLISHED|REQUIRED)/.test(s)) return "bg-amber-50 text-amber-700";
  return "bg-slate-100 text-slate-600";
};

export function StatusBadge({ status, label }) {
  if (!status && !label) return <span className="text-[10px] text-slate-400">—</span>;
  return (
    <span className={cx("inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[9px] font-semibold before:mr-1.5 before:size-1.5 before:rounded-full before:bg-current", badgeTone(status))}>
      {label || String(status).replaceAll("_", " ")}
    </span>
  );
}

// ---------- feedback ----------
export function Alert({ tone = "info", title, children, onClose }) {
  const styles = {
    info: ["border-blue-200 bg-blue-50 text-blue-800", Info],
    success: ["border-emerald-200 bg-emerald-50 text-emerald-800", CheckCircle2],
    error: ["border-rose-200 bg-rose-50 text-rose-800", AlertCircle],
    warning: ["border-amber-200 bg-amber-50 text-amber-800", AlertCircle],
  };
  const [cls, Icon] = styles[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cx("mb-3 flex gap-2 rounded-md border px-3 py-2 text-[11px] leading-relaxed", cls)}>
      <Icon size={15} className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">
        {title && <b className="block font-semibold">{title}</b>}
        {children}
      </div>
      {onClose && (
        <button className="h-fit border-0 bg-transparent p-0 text-current opacity-70 hover:opacity-100" onClick={onClose} aria-label="Dismiss">
          <X size={14} />
        </button>
      )}
    </div>
  );
}

// Shown when the backend has no API for a requested feature.
export function DevPlaceholder({ title = "Not available in the backend yet", children }) {
  return (
    <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-[11px] text-slate-500">
      <b className="mb-0.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">Development placeholder</b>
      <b className="block text-slate-700">{title}</b>
      {children}
    </div>
  );
}

export function Loading({ label = "Loading…" }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-[11px] text-slate-400">
      <Loader2 size={16} className="animate-spin" /> {label}
    </div>
  );
}

export function Empty({ icon: Icon = Search, title = "Nothing here yet", children }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1.5 px-4 py-8 text-center text-slate-400">
      <Icon size={22} />
      <strong className="text-[11px] text-slate-600">{title}</strong>
      {children && <span className="text-[10px]">{children}</span>}
    </div>
  );
}

// Standard page wrapper for a useResource result.
export function Async({ resource, children }) {
  if (resource.loading && !resource.data) return <Loading />;
  if (resource.error && !resource.data)
    return (
      <Alert tone="error" title="Could not load data from the server">
        {resource.error}{" "}
        <button className="border-0 bg-transparent p-0 font-semibold text-rose-800 underline" onClick={resource.reload}>
          Try again
        </button>
      </Alert>
    );
  return children(resource.data);
}

// ---------- buttons & forms ----------
export function Button({ variant = "primary", size = "md", busy, children, className = "", ...props }) {
  const variants = {
    primary: "border-blue-700 bg-blue-700 text-white hover:bg-blue-800",
    secondary: "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
    danger: "border-rose-600 bg-rose-600 text-white hover:bg-rose-700",
    ghost: "border-transparent bg-transparent text-blue-700 hover:bg-blue-50",
  };
  const sizes = { sm: "h-7 px-2.5 text-[10px]", md: "h-[34px] px-3 text-[11px]" };
  return (
    <button
      {...props}
      disabled={busy || props.disabled}
      className={cx("inline-flex items-center justify-center gap-1.5 rounded-md border font-semibold shadow-sm transition disabled:cursor-not-allowed disabled:opacity-60", variants[variant], sizes[size], className)}
    >
      {busy && <Loader2 size={14} className="animate-spin" />}
      {children}
    </button>
  );
}

export function ButtonLink({ to, children, variant = "primary" }) {
  const cls = variant === "primary" ? "border-blue-700 bg-blue-700 text-white hover:bg-blue-800" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50";
  return (
    <Link to={to} className={cx("inline-flex h-7 items-center gap-1 rounded-md border px-2.5 text-[10px] font-semibold no-underline", cls)}>
      {children}
    </Link>
  );
}

export const inputClass =
  "h-[34px] w-full rounded-md border border-slate-200 bg-white px-2.5 text-[11px] text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50 disabled:text-slate-500 aria-[invalid=true]:border-rose-400";

export function Field({ label, error, hint, required, children, className = "" }) {
  return (
    <label className={cx("grid content-start gap-1 text-[10px] font-semibold text-slate-600", className)}>
      <span>
        {label}
        {required && <span className="text-rose-500"> *</span>}
      </span>
      {children}
      {error ? <span className="font-normal text-rose-600">{error}</span> : hint ? <span className="font-normal text-slate-400">{hint}</span> : null}
    </label>
  );
}

export function Input({ error, ...props }) {
  return <input {...props} aria-invalid={Boolean(error)} className={cx(inputClass, props.className)} />;
}

export function Select({ error, options, placeholder, ...props }) {
  return (
    <select {...props} aria-invalid={Boolean(error)} className={cx(inputClass, props.className)}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((option) => {
        const [value, label, disabled] = Array.isArray(option) ? option : [option, option];
        return (
          <option key={value} value={value} disabled={disabled}>
            {label}
          </option>
        );
      })}
    </select>
  );
}

export function Textarea({ error, ...props }) {
  return <textarea {...props} aria-invalid={Boolean(error)} className={cx(inputClass, "h-auto min-h-[90px] py-2", props.className)} />;
}

export function Checkbox({ label, ...props }) {
  return (
    <label className="flex items-center gap-2 text-[11px] text-slate-700">
      <input type="checkbox" className="size-3.5 accent-blue-700" {...props} />
      {label}
    </label>
  );
}

// key / value list
export function DetailList({ items, cols = 2 }) {
  return (
    <dl className={cx("m-0 grid gap-x-4 gap-y-2.5", cols === 2 ? "grid-cols-2 max-[700px]:grid-cols-1" : "grid-cols-3 max-[1000px]:grid-cols-2 max-[700px]:grid-cols-1")}>
      {items.filter(Boolean).map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">{label}</dt>
          <dd className="m-0 mt-0.5 break-words text-[11px] text-slate-800">{value === null || value === undefined || value === "" ? "—" : value}</dd>
        </div>
      ))}
    </dl>
  );
}

// ---------- modal / confirm ----------
export function Modal({ title, subtitle, onClose, children, width = "max-w-[480px]" }) {
  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section role="dialog" aria-modal="true" aria-label={title} className={cx("max-h-[92vh] w-full overflow-auto rounded-xl bg-white p-5 shadow-2xl", width)}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="m-0 font-display text-[16px] font-bold text-slate-900">{title}</h2>
            {subtitle && <p className="mt-1 text-[10px] text-slate-400">{subtitle}</p>}
          </div>
          <button className="grid size-8 place-items-center rounded-md border-0 bg-transparent text-slate-500 hover:bg-slate-100" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

export function ConfirmDialog({ title, children, confirmLabel = "Confirm", busy, error, onConfirm, onClose, danger }) {
  return (
    <Modal title={title} onClose={onClose}>
      <div className="text-[11px] leading-relaxed text-slate-600">{children}</div>
      {error && (
        <div className="mt-3">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button variant={danger ? "danger" : "primary"} busy={busy} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

// ---------- file upload ----------
export function FileUpload({ rule, onSelect, file, disabled, preview }) {
  const [error, setError] = useState("");
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!preview || !file) return setUrl("");
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file, preview]);

  function choose(event) {
    const next = event.target.files?.[0];
    event.target.value = "";
    if (!next) return;
    if (!rule.types.includes(next.type)) {
      setError(`Unsupported file type. Allowed: ${rule.label}.`);
      return onSelect(null);
    }
    if (next.size > rule.maxBytes) {
      setError(`File is too large (${(next.size / 1024).toFixed(0)} KB). Allowed: ${rule.label}.`);
      return onSelect(null);
    }
    setError("");
    onSelect(next);
  }

  return (
    <div>
      <label className={cx("flex cursor-pointer items-center gap-3 rounded-md border border-dashed px-3 py-3", error ? "border-rose-300 bg-rose-50" : "border-slate-300 bg-slate-50 hover:border-blue-400", disabled && "pointer-events-none opacity-60")}>
        {url ? <img src={url} alt="Selected file preview" className="size-16 rounded border border-slate-200 object-cover" /> : <UploadCloud size={20} className="text-slate-400" />}
        <span className="min-w-0 text-[10px] text-slate-500">
          <b className="block truncate text-[11px] text-slate-700">{file ? file.name : "Choose a file"}</b>
          {file ? `${(file.size / 1024).toFixed(0)} KB · ${file.type}` : rule.label}
        </span>
        <input type="file" accept={rule.accept} className="sr-only" onChange={choose} disabled={disabled} />
      </label>
      {error && <p className="mt-1 text-[10px] text-rose-600">{error}</p>}
    </div>
  );
}

// ---------- timeline ----------
export function Timeline({ items }) {
  if (!items.length) return <Empty title="No activity yet" />;
  return (
    <ol className="relative m-0 list-none border-l border-slate-200 p-0 pl-5">
      {items.map((item, index) => {
        const Icon = item.icon || CheckCircle2;
        return (
          <li key={item.key || index} className="relative pb-4 last:pb-0">
            <span className={cx("absolute -left-[31px] grid size-[21px] place-items-center rounded-full ring-4 ring-white", tones[item.tone || "blue"])}>
              <Icon size={12} />
            </span>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <b className="text-[11px] font-semibold text-slate-800">{item.title}</b>
              {item.time && <time className="text-[9px] text-slate-400">{item.time}</time>}
            </div>
            {item.description && <p className="m-0 mt-0.5 text-[10px] text-slate-500">{item.description}</p>}
          </li>
        );
      })}
    </ol>
  );
}

// Step progress (application status etc.)
export function Steps({ steps, current }) {
  return (
    <ol className="m-0 grid list-none gap-2 p-0" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
      {steps.map((step, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li key={step} className="min-w-0">
            <div className={cx("h-1.5 rounded-full", done ? "bg-emerald-500" : active ? "bg-blue-600" : "bg-slate-200")} />
            <div className={cx("mt-1.5 truncate text-[9px] font-semibold", done ? "text-emerald-700" : active ? "text-blue-700" : "text-slate-400")} title={step}>
              {step}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

// ---------- data table with search, filter, pagination ----------
export function DataTable({ columns, rows, rowKey = "id", searchFields, filter, pageSize = 8, empty = "No records found", searchPlaceholder = "Search…" }) {
  const [query, setQuery] = useState("");
  const [filterValue, setFilterValue] = useState("");
  const [page, setPage] = useState(1);
  const filterOptions = useMemo(() => (filter ? [...new Set(rows.map((row) => filter.get(row)).filter(Boolean))] : []), [rows, filter]);
  const filtered = useMemo(
    () =>
      rows.filter((row) => {
        const text = (searchFields || []).map((get) => String(get(row) ?? "")).join(" ").toLowerCase();
        return (!query || text.includes(query.toLowerCase())) && (!filterValue || filter.get(row) === filterValue);
      }),
    [rows, query, filterValue, searchFields, filter],
  );
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const shown = filtered.slice((current - 1) * pageSize, current * pageSize);

  return (
    <div>
      {(searchFields || filter) && (
        <div className="mb-3 flex gap-2">
          {searchFields && (
            <label className="flex h-8 w-[260px] items-center gap-2 rounded-md border border-slate-200 px-2.5 text-slate-400 max-[700px]:flex-1">
              <Search size={14} />
              <input
                aria-label="Search records"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                className="w-full border-0 bg-transparent text-[10px] text-slate-700 outline-none"
                placeholder={searchPlaceholder}
              />
            </label>
          )}
          {filter && (
            <select
              aria-label={filter.label}
              value={filterValue}
              onChange={(event) => {
                setFilterValue(event.target.value);
                setPage(1);
              }}
              className="h-8 rounded-md border border-slate-200 bg-white px-2 text-[10px] text-slate-600"
            >
              <option value="">{filter.label}: All</option>
              {filterOptions.map((option) => (
                <option key={option} value={option}>
                  {String(option).replaceAll("_", " ")}
                </option>
              ))}
            </select>
          )}
        </div>
      )}
      <div className="overflow-auto">
        <table className="w-full min-w-[640px] border-collapse text-left">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.header} className="whitespace-nowrap border-b border-slate-200 bg-slate-50 px-2.5 py-2 text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((row, index) => (
              <tr key={typeof rowKey === "function" ? rowKey(row) : row[rowKey] ?? index} className="hover:bg-slate-50/60">
                {columns.map((column) => (
                  <td key={column.header} className="border-b border-slate-100 px-2.5 py-2 align-top text-[10px] text-slate-700">
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <Empty title={rows.length ? "No matching records" : empty} />}
      </div>
      {filtered.length > pageSize && (
        <div className="flex h-10 items-center justify-between border-t border-slate-100 text-[9px] text-slate-400">
          <span>
            Showing {(current - 1) * pageSize + 1}–{Math.min(current * pageSize, filtered.length)} of {filtered.length}
          </span>
          <div className="flex gap-1">
            <Button size="sm" variant="secondary" disabled={current === 1} onClick={() => setPage(current - 1)}>
              Previous
            </Button>
            <Button size="sm" variant="secondary" disabled={current === pages} onClick={() => setPage(current + 1)}>
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
