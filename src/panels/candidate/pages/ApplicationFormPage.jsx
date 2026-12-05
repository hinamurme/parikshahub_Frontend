import { useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CheckCircle2, FileCheck2 } from "lucide-react";
import { createApplication, formatDate, requiredDocuments, submitApplication, DOCUMENT_TYPES } from "../services/candidateApi";
import { link } from "../services/progress";
import { districtName, examName, useCandidate } from "../hooks/useCandidate";
import { useAction } from "../hooks/useResource";
import PreferencePicker from "../components/PreferencePicker";
import { validatePreferences } from "../services/validation";
import { Alert, Async, Button, ButtonLink, Card, Checkbox, ConfirmDialog, DetailList, Empty, Field, PageHeader, Select, StatusBadge, Steps } from "../components/ui";

const WIZARD = ["Recruitment", "Candidate details", "Eligibility & preferences", "Preview", "Final submission"];

function Preview({ application, profile, exams, districts }) {
  return (
    <DetailList
      items={[
        ["Application number", application.applicationNumber || "Assigned on save"],
        ["Examination", examName(exams, application.examId)],
        ["Candidate", profile.fullName],
        ["Father's name", profile.fatherName],
        ["Date of birth", formatDate(profile.dateOfBirth, false)],
        ["Category", profile.category],
        ["Person with disability", profile.isPwd ? `Yes${profile.disabilityType ? ` (${profile.disabilityType})` : ""}` : "No"],
        ["Scribe required", application.needsScribe ? "Yes" : "No"],
        ["Ground-floor seat", application.needsGroundFloor || application.needsScribe ? "Yes" : "No"],
        ["District preferences", (application.preferences || []).map((p, i) => `${i + 1}. ${districtName(districts, p.districtCode || p)}`).join("  ")],
      ]}
    />
  );
}

// Requirements checked by the backend at submission (applicationService.missingRequirements)
function readiness(account, profile) {
  const docs = new Set((profile.documents || []).map((d) => d.type));
  return [
    ["Mobile number verified", account.phoneVerified, "Registration"],
    ["Photograph uploaded", Boolean(profile.photo), "Photo Upload"],
    ["Address provided", Boolean(profile.address), "Personal Information"],
    ...requiredDocuments(profile).map((type) => [`${DOCUMENT_TYPES.find((d) => d.type === type).label} uploaded`, docs.has(type), "Document Upload"]),
  ];
}

function ExistingApplication({ data, application, reload }) {
  const { account, profile, exams = [], districts = [] } = data;
  const [confirm, setConfirm] = useState(false);
  const action = useAction();
  const checks = readiness(account, profile);
  const ready = checks.every(([, ok]) => ok);

  async function submit() {
    const { ok } = await action.run(() => submitApplication(application.id), "Application submitted successfully. Your fee payment has been generated.");
    if (ok) {
      setConfirm(false);
      reload();
    }
  }

  const submitted = application.status !== "DRAFT";
  return (
    <div className="grid gap-3">
      <Card title="Application progress">
        <Steps steps={WIZARD} current={submitted ? WIZARD.length : 4} />
      </Card>
      {action.success && <Alert tone="success">{action.success}</Alert>}
      <Card
        title={`Application ${application.applicationNumber}`}
        subtitle={submitted ? `Submitted on ${formatDate(application.submittedAt)}` : `Draft saved on ${formatDate(application.createdAt)}`}
        actions={<StatusBadge status={application.status} />}
      >
        <Preview application={application} profile={profile} exams={exams} districts={districts} />
      </Card>
      {!submitted ? (
        <Card title="Final submission" subtitle="After submission your application details and preferences are locked">
          <ul className="m-0 mb-3 grid list-none gap-1.5 p-0">
            {checks.map(([label, ok, page]) => (
              <li key={label} className="flex items-center gap-2 text-[11px]">
                {ok ? <CheckCircle2 size={14} className="text-emerald-600" /> : <AlertTriangle size={14} className="text-amber-500" />}
                <span className={ok ? "text-slate-600" : "font-semibold text-slate-800"}>{label}</span>
                {!ok && <ButtonLink variant="secondary" to={link(page)}>Complete</ButtonLink>}
              </li>
            ))}
          </ul>
          {!ready && <Alert tone="warning">Complete the items above. The server will reject the submission until they are done.</Alert>}
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => { action.clear(); setConfirm(true); }}>
              <FileCheck2 size={14} /> Submit application
            </Button>
            <ButtonLink variant="secondary" to={link("District Preferences")}>Change preferences</ButtonLink>
          </div>
        </Card>
      ) : (
        <Alert tone="success" title="Application submitted">
          Next step: <Link to={link("Fee Payment")} className="font-semibold text-emerald-800">pay the examination fee</Link> (unless your fee is waived).
        </Alert>
      )}
      {confirm && (
        <ConfirmDialog title="Confirm final submission" confirmLabel="Yes, submit application" busy={action.busy} error={action.error} onConfirm={submit} onClose={() => setConfirm(false)}>
          <p className="mt-0">I declare that the information given in this application is true and correct. I understand that after final submission I cannot change my district preferences or accessibility requirements.</p>
          <p className="mb-0">Application: <b>{application.applicationNumber}</b></p>
        </ConfirmDialog>
      )}
    </div>
  );
}

function NewApplication({ data, reload }) {
  const { profile, exams = [], districts = [] } = data;
  const openExams = exams.filter((e) => e.status === "OPEN");
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ examId: openExams[0]?.id || "", preferences: ["", "", ""], needsScribe: false, needsGroundFloor: false });
  const [prefErrors, setPrefErrors] = useState([]);
  const action = useAction();

  if (!openExams.length) return <Card><Empty title="No examination is open for applications right now">Please check back when the next recruitment notice is published.</Empty></Card>;

  function next() {
    if (step === 2) {
      const errors = validatePreferences(form.preferences);
      setPrefErrors(errors);
      if (errors.some(Boolean)) return;
    }
    setStep(step + 1);
  }

  async function save() {
    const { ok } = await action.run(
      () => createApplication({ examId: form.examId, preferences: form.preferences, needsScribe: form.needsScribe, needsGroundFloor: form.needsGroundFloor || form.needsScribe }),
      "Application saved as draft.",
    );
    if (ok) reload();
  }

  const exam = exams.find((e) => e.id === form.examId);
  return (
    <div className="grid gap-3">
      <Card>
        <Steps steps={WIZARD} current={step} />
      </Card>
      <Card title={WIZARD[step]}>
        {step === 0 && (
          <div className="grid gap-3">
            <Field label="Recruitment examination" required>
              <Select value={form.examId} onChange={(e) => setForm({ ...form, examId: e.target.value })} options={openExams.map((e) => [e.id, `${e.name} (${e.code})`])} />
            </Field>
            {exam && (
              <DetailList
                cols={3}
                items={[
                  ["Exam code", exam.code],
                  ["Status", <StatusBadge key="s" status={exam.status} label="Open for applications" />],
                  ["Total questions", exam.totalQuestions],
                  ["Shifts", (exam.shifts || []).map((s) => `${s.code}: ${formatDate(s.startsAt)}`).join(" · ") || "To be announced"],
                ]}
              />
            )}
          </div>
        )}
        {step === 1 && (
          <>
            <Alert tone="info">These details come from your registration. Use Personal Information to update permitted fields.</Alert>
            <DetailList
              items={[
                ["Full name", profile.fullName],
                ["Father's name", profile.fatherName],
                ["Date of birth", formatDate(profile.dateOfBirth, false)],
                ["Gender", profile.gender],
                ["Mobile", profile.phone],
                ["Email", profile.email],
              ]}
            />
          </>
        )}
        {step === 2 && (
          <div className="grid gap-4">
            <DetailList
              cols={3}
              items={[
                ["Category", profile.category],
                ["Person with disability", profile.isPwd ? "Yes" : "No"],
                ["Fee", "Calculated by the server on submission (SC/ST, PwD and women candidates are exempt)"],
              ]}
            />
            <div>
              <h3 className="m-0 mb-2 text-[11px] font-bold text-slate-700">Examination district preferences</h3>
              <PreferencePicker value={form.preferences} onChange={(preferences) => setForm({ ...form, preferences })} districts={districts} errors={prefErrors} />
              <p className="mb-0 mt-2 text-[10px] text-slate-400">Seats are allocated by district preference first, then by application time, subject to centre capacity and accessibility needs.</p>
            </div>
            <div className="grid gap-2">
              <h3 className="m-0 text-[11px] font-bold text-slate-700">Accessibility requirements</h3>
              <Checkbox label="I require a scribe" checked={form.needsScribe} onChange={(e) => setForm({ ...form, needsScribe: e.target.checked })} />
              <Checkbox label="I require a ground-floor / accessible seat" checked={form.needsGroundFloor || form.needsScribe} disabled={form.needsScribe} onChange={(e) => setForm({ ...form, needsGroundFloor: e.target.checked })} />
              {form.needsScribe && <p className="m-0 text-[10px] text-slate-400">Scribe candidates are always given a ground-floor seat.</p>}
            </div>
          </div>
        )}
        {step === 3 && (
          <>
            <Preview application={form} profile={profile} exams={exams} districts={districts} />
            <div className="mt-3">
              <Alert tone="info">Saving creates your application as a draft. You can still change district preferences until final submission.</Alert>
            </div>
          </>
        )}
        {action.error && <Alert tone="error">{action.error}</Alert>}
        <div className="mt-4 flex justify-between gap-2 border-t border-slate-100 pt-3">
          <Button variant="secondary" disabled={step === 0} onClick={() => setStep(step - 1)}>
            Back
          </Button>
          {step < 3 ? (
            <Button onClick={next}>Continue</Button>
          ) : (
            <Button busy={action.busy} onClick={save}>
              Save application
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}

export default function ApplicationFormPage() {
  const resource = useCandidate(["account", "profile", "applications", "exams", "districts"]);
  return (
    <>
      <PageHeader title="Application Form" crumbs={["Application Form"]} description="Apply for an open recruitment examination, review the preview and make the final submission." />
      <Async resource={resource}>
        {(data) => {
          const application = (data.applications || [])[0];
          return application ? <ExistingApplication data={data} application={application} reload={resource.reload} /> : <NewApplication data={data} reload={resource.reload} />;
        }}
      </Async>
    </>
  );
}
