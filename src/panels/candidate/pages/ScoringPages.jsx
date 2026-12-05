import { useCallback, useState } from "react";
import { Download, FileQuestion, Send, Trophy } from "lucide-react";
import { fileObjection, formatDate, getAnswerKey, getAnswerKeys, getObjections, getResult } from "../services/candidateApi";
import { link } from "../services/progress";
import { examName, useCandidate } from "../hooks/useCandidate";
import { useAction, useResource } from "../hooks/useResource";
import { Alert, Async, Button, ButtonLink, Card, Checkbox, DataTable, DetailList, DevPlaceholder, Empty, Field, Grid, Loading, PageHeader, Select, StatCard, StatusBadge, Textarea } from "../components/ui";

const OPTIONS = ["A", "B", "C", "D"];

// exam the candidate applied for, else the latest exam
function useExamChoice(data) {
  const applied = data?.applications?.[0]?.examId;
  return applied || data?.exams?.[0]?.id || "";
}

function shiftCode(exams, version) {
  const shift = (exams || []).flatMap((e) => e.shifts || []).find((s) => s.id === version.answerKey?.shiftId);
  return shift ? shift.code : version.answerKey?.shiftId?.slice(0, 8);
}

function downloadKeyCsv(version, exams) {
  const rows = [["Question", "Correct options", "Dropped"], ...version.questions.map((q) => [q.questionNumber, q.correctOptions.join("|"), q.isDropped ? "Yes" : "No"])];
  const blob = new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `answer-key-${shiftCode(exams, version)}-v${version.version}-${version.status.toLowerCase()}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function KeyVersionView({ versionId, exams }) {
  const version = useResource(useCallback(() => getAnswerKey(versionId), [versionId]));
  if (version.loading) return <Loading />;
  if (version.error) return <Alert tone="error">{version.error}</Alert>;
  const v = version.data;
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <DetailList cols={3} items={[["Shift", shiftCode(exams, v)], ["Version", `v${v.version}`], ["Published", formatDate(v.publishedAt)]]} />
        <Button variant="secondary" onClick={() => downloadKeyCsv(v, exams)}>
          <Download size={14} /> Download (CSV)
        </Button>
      </div>
      {v.reason && <Alert tone="info">Revision note: {v.reason}</Alert>}
      <DataTable
        rows={v.questions}
        pageSize={15}
        searchFields={[(q) => q.questionNumber]}
        searchPlaceholder="Find question number…"
        columns={[
          { header: "Question", render: (q) => <b>Q{q.questionNumber}</b> },
          { header: "Correct answer(s)", render: (q) => (q.isDropped ? <span className="text-slate-400">—</span> : q.correctOptions.join(", ")) },
          { header: "Note", render: (q) => (q.isDropped ? <StatusBadge status="DROPPED" label="Dropped — +1 to everyone" /> : q.correctOptions.length > 1 ? "Any listed option is accepted" : "") },
        ]}
      />
    </>
  );
}

export function AnswerKeyPage() {
  const resource = useCandidate(["applications", "exams"]);
  return (
    <>
      <PageHeader title="Provisional Answer Key" crumbs={["Provisional Answer Key"]} description="Published answer keys for your examination, shift-wise." />
      <Async resource={resource}>{(data) => <AnswerKeyBody data={data} />}</Async>
    </>
  );
}

function AnswerKeyBody({ data }) {
  const examId = useExamChoice(data);
  const keys = useResource(useCallback(() => (examId ? getAnswerKeys(examId) : Promise.resolve([])), [examId]), []);
  const [chosen, setChosen] = useState("");
  // Default: the provisional key, else the latest one.
  const selected = chosen || keys.data?.find((k) => k.status === "PROVISIONAL")?.id || keys.data?.[keys.data.length - 1]?.id || "";

  if (keys.loading) return <Loading />;
  if (keys.error) return <Alert tone="error">{keys.error}</Alert>;
  if (!keys.data.length) return <Card><Empty icon={FileQuestion} title="No answer key published yet">The provisional answer key will appear here once it is released for {examName(data.exams, examId)}.</Empty></Card>;
  return (
    <div className="grid gap-3">
      <Card title={examName(data.exams, examId)}>
        <Field label="Answer key version">
          <Select value={selected} onChange={(e) => setChosen(e.target.value)} options={keys.data.map((k) => [k.id, `Shift ${shiftCode(data.exams, k)} · v${k.version} · ${k.status}`])} />
        </Field>
      </Card>
      {selected && (
        <Card title="Answers">
          <KeyVersionView versionId={selected} exams={data.exams} />
        </Card>
      )}
    </div>
  );
}

function ObjectionForm({ data, onFiled }) {
  const examId = useExamChoice(data);
  const keys = useResource(useCallback(() => (examId ? getAnswerKeys(examId) : Promise.resolve([])), [examId]), []);
  const provisional = (keys.data || []).filter((k) => k.status === "PROVISIONAL");
  const [form, setForm] = useState({ versionId: "", questionNumber: "", claimed: [], justification: "" });
  const [errors, setErrors] = useState({});
  // Default: the first provisional key.
  const versionId = form.versionId || provisional[0]?.id || "";
  const version = useResource(useCallback(() => (versionId ? getAnswerKey(versionId) : Promise.resolve(null)), [versionId]));
  const action = useAction();

  if (keys.loading) return <Loading />;
  if (keys.error) return <Alert tone="error">{keys.error}</Alert>;
  if (!provisional.length) return <Empty icon={FileQuestion} title="Objection window is closed">Objections can only be raised while a provisional answer key is published.</Empty>;

  const question = version.data?.questions?.find((q) => String(q.questionNumber) === form.questionNumber);

  async function submit(event) {
    event.preventDefault();
    const found = {};
    if (!form.questionNumber) found.questionNumber = "Select a question";
    if (!form.claimed.length) found.claimed = "Select the answer you believe is correct";
    if (form.justification.trim().length < 10) found.justification = "Explain in at least 10 characters";
    if (form.justification.length > 2000) found.justification = "Maximum 2000 characters";
    setErrors(found);
    if (Object.keys(found).length) return;
    const { ok } = await action.run(
      () => fileObjection({ answerKeyVersionId: versionId, questionNumber: Number(form.questionNumber), claimedOptions: form.claimed, justification: form.justification.trim() }),
      "Objection submitted. Pay the objection fee to send it for expert review.",
    );
    if (ok) {
      setForm({ ...form, questionNumber: "", claimed: [], justification: "" });
      onFiled();
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-3" noValidate>
      {action.error && <Alert tone="error">{action.error}</Alert>}
      {action.success && (
        <Alert tone="success">
          {action.success} <ButtonLink to={link("Objection Payment")}>Pay objection fee</ButtonLink>
        </Alert>
      )}
      <Grid cols={2}>
        <Field label="Answer key (shift)" required>
          <Select value={versionId} onChange={(e) => setForm({ ...form, versionId: e.target.value, questionNumber: "" })} options={provisional.map((k) => [k.id, `Shift ${shiftCode(data.exams, k)} · v${k.version}`])} />
        </Field>
        <Field label="Question" required error={errors.questionNumber}>
          <Select value={form.questionNumber} placeholder={version.loading ? "Loading…" : "Select question"} error={errors.questionNumber} onChange={(e) => setForm({ ...form, questionNumber: e.target.value })} options={(version.data?.questions || []).map((q) => [String(q.questionNumber), `Q${q.questionNumber} — key: ${q.isDropped ? "dropped" : q.correctOptions.join(", ")}`])} />
        </Field>
      </Grid>
      {question && <p className="m-0 text-[10px] text-slate-500">Provisional answer for Q{question.questionNumber}: <b>{question.isDropped ? "Dropped" : question.correctOptions.join(", ")}</b></p>}
      <Field label="Answer you claim is correct" required error={errors.claimed}>
        <div className="flex gap-4 pt-1">
          {OPTIONS.map((o) => (
            <Checkbox key={o} label={`Option ${o}`} checked={form.claimed.includes(o)} onChange={(e) => setForm({ ...form, claimed: e.target.checked ? [...form.claimed, o].sort() : form.claimed.filter((c) => c !== o) })} />
          ))}
        </div>
      </Field>
      <Field label="Explanation" required error={errors.justification} hint={`${form.justification.length}/2000 · cite the reference / source supporting your answer`}>
        <Textarea maxLength={2000} value={form.justification} onChange={(e) => setForm({ ...form, justification: e.target.value })} error={errors.justification} />
      </Field>
      <DevPlaceholder title="Objection type and supporting evidence upload">The backend objection API accepts the claimed answer and explanation only; it has no objection type field or evidence file upload.</DevPlaceholder>
      <div>
        <Button type="submit" busy={action.busy}>
          <Send size={14} /> Submit objection
        </Button>
      </div>
    </form>
  );
}

export function ObjectionsPage() {
  const resource = useCandidate(["applications", "exams"]);
  const objections = useResource(useCallback(() => getObjections(), []), []);
  return (
    <>
      <PageHeader title="Answer Key Objections" crumbs={["Answer Key Objections"]} description="Challenge an answer in the provisional key. Each objection needs a fee, refunded if upheld." />
      <Async resource={resource}>
        {(data) => (
          <div className="grid gap-3">
            <Card title="Raise an objection">
              <ObjectionForm data={data} onFiled={objections.reload} />
            </Card>
            <Card title="My objections">
              {objections.error ? (
                <Alert tone="error">{objections.error}</Alert>
              ) : objections.loading ? (
                <Loading />
              ) : (
                <DataTable
                  rows={objections.data}
                  searchFields={[(o) => o.questionNumber, (o) => o.status]}
                  searchPlaceholder="Search by question or status…"
                  filter={{ label: "Status", get: (o) => o.status }}
                  empty="You have not raised any objections"
                  columns={[
                    { header: "Question", render: (o) => <b>Q{o.questionNumber}</b> },
                    { header: "Claimed", render: (o) => o.claimedOptions.join(", ") },
                    { header: "Explanation", render: (o) => <span className="line-clamp-2 max-w-[280px]">{o.justification}</span> },
                    { header: "Raised", render: (o) => formatDate(o.createdAt) },
                    { header: "Status", render: (o) => <StatusBadge status={o.status} /> },
                    { header: "Expert remarks", render: (o) => o.review?.remarks || "—" },
                    { header: "", render: (o) => (o.status === "PAYMENT_PENDING" ? <ButtonLink to={link("Objection Payment")}>Pay fee</ButtonLink> : null) },
                  ]}
                />
              )}
            </Card>
          </div>
        )}
      </Async>
    </>
  );
}

export function ResultPage() {
  const resource = useCandidate(["applications", "exams"]);
  return (
    <>
      <PageHeader title="Result & Marks" crumbs={["Result & Marks"]} description="Your score, normalised marks and merit rank once the result is officially published." />
      <Async resource={resource}>{(data) => <ResultBody data={data} />}</Async>
    </>
  );
}

function ResultBody({ data }) {
  const examId = useExamChoice(data);
  const result = useResource(useCallback(() => (examId ? getResult(examId) : Promise.resolve(null)), [examId]));
  if (!examId) return <Card><Empty title="No examination found" /></Card>;
  if (result.loading) return <Loading />;
  if (result.error) return <Alert tone="error">{result.error}</Alert>;
  const r = result.data;

  return (
    <div className="grid gap-3">
      {!r?.published ? (
        <Card>
          <Empty icon={Trophy} title="Result not published yet">
            Results for {examName(data.exams, examId)} are shown only after the official publication time.
          </Empty>
        </Card>
      ) : r.found === false ? (
        <Card title={`Result · Revision ${r.revisionNumber}`}>
          <Alert tone="warning">The result has been published, but no score is recorded for your account in this revision.</Alert>
        </Card>
      ) : (
        <>
          <Alert tone="success" title={`Final result published · Revision ${r.revisionNumber}`}>
            Published on {formatDate(r.publishedAt)}. Roll number {r.rollNumber}.
          </Alert>
          <div className="grid grid-cols-4 gap-3 max-[1000px]:grid-cols-2 max-[500px]:grid-cols-1">
            <StatCard icon={Trophy} label="Raw marks" value={r.rawScore} />
            <StatCard icon={Trophy} label="Normalised marks" value={r.normalisedScore} tone="purple" />
            <StatCard icon={Trophy} label="Overall merit rank" value={r.overallRank ?? "—"} tone="green" />
            <StatCard icon={Trophy} label={`Category rank (${r.category})`} value={r.categoryRank ?? "—"} tone="amber" />
          </div>
          <Card title="Result details">
            <DetailList cols={3} items={[["Result status", <StatusBadge key="s" status="PUBLISHED" label="Published" />], ["Result revision", `Revision ${r.revisionNumber}`], ["Category", r.category], ["Roll number", r.rollNumber]]} />
          </Card>
        </>
      )}
      <Grid cols={2}>
        <Card title="Marking scheme">
          <ul className="m-0 grid list-none gap-1.5 p-0 text-[11px] text-slate-700">
            <li>Correct answer: <b>+1</b></li>
            <li>Wrong answer: <b>−0.25</b></li>
            <li>Unanswered: <b>0</b></li>
            <li>Dropped question: <b>+1 for every candidate</b></li>
            <li>Question with multiple correct options: <b>any listed option earns +1</b></li>
          </ul>
          <p className="mb-0 mt-2 text-[10px] text-slate-400">Marks of different shifts are normalised before the merit list is prepared.</p>
        </Card>
        <DevPlaceholder title="Question-wise breakdown, answer key / normalisation version and revision reasons">
          The candidate result API (GET /api/results/me) returns raw marks, normalised marks, ranks and the revision number only. Correct / wrong / unanswered counts, the version details and earlier revisions with reasons are not exposed to candidates yet.
        </DevPlaceholder>
      </Grid>
    </div>
  );
}
