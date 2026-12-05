import { useCallback, useState } from "react";
import { RefreshCw } from "lucide-react";
import { formatDate, getApplicationStatus, updatePreferences } from "../services/candidateApi";
import { APPLICATION_FLOW, flowIndex, link } from "../services/progress";
import { districtName, examName, useCandidate } from "../hooks/useCandidate";
import { useAction, useResource } from "../hooks/useResource";
import PreferencePicker from "../components/PreferencePicker";
import { validatePreferences } from "../services/validation";
import { Alert, Async, Button, ButtonLink, Card, DetailList, Empty, Grid, PageHeader, StatusBadge, Steps } from "../components/ui";

function NoApplication() {
  return (
    <Card>
      <Empty title="You have not started an application">
        <span className="mt-2 block">
          <ButtonLink to={link("Application Form")}>Start application</ButtonLink>
        </span>
      </Empty>
    </Card>
  );
}

function allocationText(status) {
  if (status === "SEAT_ALLOCATED" || status === "ADMIT_CARD_ISSUED") return ["SEAT_ALLOCATED", "Seat allocated"];
  if (status === "PAID" || status === "FEE_WAIVED") return ["PENDING", "Awaiting allocation run"];
  if (status === "SUBMITTED") return ["PENDING", "Fee payment pending"];
  return ["DRAFT", "Not submitted"];
}

export function DistrictPreferencesPage() {
  const resource = useCandidate(["applications", "districts"]);
  const [draft, setDraft] = useState(null);
  const [errors, setErrors] = useState([]);
  const action = useAction();

  return (
    <>
      <PageHeader title="District Preferences" crumbs={["District Preferences"]} description="Choose three different districts where you would like to take the examination." />
      <Async resource={resource}>
        {({ applications = [], districts = [] }) => {
          const application = applications[0];
          if (!application) return <NoApplication />;
          const saved = (application.preferences || []).map((p) => p.districtCode);
          const value = draft ?? [...saved, "", "", ""].slice(0, 3);
          const editable = application.status === "DRAFT";
          const [allocStatus, allocLabel] = allocationText(application.status);

          async function save() {
            const found = validatePreferences(value);
            setErrors(found);
            if (found.some(Boolean)) return;
            const { ok } = await action.run(() => updatePreferences(application.id, value), "Preferences saved.");
            if (ok) {
              setDraft(null);
              resource.reload();
            }
          }

          return (
            <div className="grid gap-3">
              <Grid cols={2}>
                <Card title="Saved preferences" subtitle={`Application ${application.applicationNumber}`}>
                  <ol className="m-0 grid list-none gap-2 p-0">
                    {saved.map((code, i) => (
                      <li key={code} className="flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-[11px]">
                        <span className="grid size-6 place-items-center rounded-full bg-blue-50 text-[10px] font-bold text-blue-700">{i + 1}</span>
                        <b className="text-slate-800">{districtName(districts, code)}</b>
                      </li>
                    ))}
                  </ol>
                </Card>
                <Card title="Allocation status">
                  <DetailList
                    items={[
                      ["Status", <StatusBadge key="a" status={allocStatus} label={allocLabel} />],
                      ["Application status", application.status.replaceAll("_", " ")],
                      ["Application time", application.submittedAt ? formatDate(application.submittedAt) : "Not submitted"],
                    ]}
                  />
                  <p className="mb-0 mt-3 text-[10px] leading-relaxed text-slate-500">
                    Allocation rule: candidates are placed in their first available preferred district, in order of application time. Scribe and ground-floor needs are honoured first, and no centre is filled beyond its capacity.
                  </p>
                </Card>
              </Grid>
              <Card title="Change preferences" subtitle={editable ? "You can change preferences until final submission" : "Preferences are locked after final submission"}>
                {action.error && <Alert tone="error">{action.error}</Alert>}
                {action.success && <Alert tone="success">{action.success}</Alert>}
                <PreferencePicker value={value} onChange={(next) => { action.clear(); setDraft(next); }} districts={districts} errors={errors} disabled={!editable} />
                {editable && (
                  <div className="mt-3 flex gap-2">
                    <Button busy={action.busy} onClick={save} disabled={!draft}>Save preferences</Button>
                    {draft && <Button variant="secondary" onClick={() => { setDraft(null); setErrors([]); }}>Reset</Button>}
                  </div>
                )}
              </Card>
            </div>
          );
        }}
      </Async>
    </>
  );
}

function LiveStatus({ id }) {
  const status = useResource(useCallback(() => getApplicationStatus(id), [id]));
  return (
    <Card title="Live status" subtitle="Fetched from the application service" actions={<Button size="sm" variant="secondary" onClick={status.reload} busy={status.loading}><RefreshCw size={12} /> Refresh</Button>}>
      {status.error ? (
        <Alert tone="error">{status.error}</Alert>
      ) : status.data ? (
        <DetailList items={[["Status", <StatusBadge key="s" status={status.data.status} />], ["Submitted", formatDate(status.data.submittedAt)], ["Last updated", formatDate(status.data.updatedAt)]]} />
      ) : (
        <p className="m-0 text-[10px] text-slate-400">Loading…</p>
      )}
    </Card>
  );
}

export function ApplicationStatusPage() {
  const resource = useCandidate(["applications", "exams"]);
  return (
    <>
      <PageHeader title="Application Status" crumbs={["Application Status"]} description="Track your application from draft to admit card." />
      <Async resource={resource}>
        {({ applications = [], exams = [] }) => {
          if (!applications.length) return <NoApplication />;
          return (
            <div className="grid gap-3">
              {applications.map((application) => (
                <div key={application.id} className="grid gap-3">
                  <Card title={`${application.applicationNumber} · ${examName(exams, application.examId)}`} actions={<StatusBadge status={application.status} />}>
                    {application.status === "WITHDRAWN" ? (
                      <Alert tone="error">This application has been withdrawn.</Alert>
                    ) : (
                      <Steps steps={APPLICATION_FLOW.map((s) => s.replaceAll("_", " "))} current={flowIndex(application.status) + (application.status === "ADMIT_CARD_ISSUED" ? 1 : 0)} />
                    )}
                    <div className="mt-4">
                      <DetailList
                        cols={3}
                        items={[
                          ["Created", formatDate(application.createdAt)],
                          ["Submitted", formatDate(application.submittedAt)],
                          ["Last updated", formatDate(application.updatedAt)],
                        ]}
                      />
                    </div>
                  </Card>
                  <LiveStatus id={application.id} />
                </div>
              ))}
            </div>
          );
        }}
      </Async>
    </>
  );
}
