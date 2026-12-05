import { useState } from "react";
import { Download, ImageIcon, Upload } from "lucide-react";
import { DOCUMENT_TYPES, UPLOAD_RULES, downloadDocumentBlob, formatDate, requiredDocuments, saveBlob, updateProfile, uploadDocument, uploadPhoto } from "../services/candidateApi";
import { link } from "../services/progress";
import { useCandidate } from "../hooks/useCandidate";
import { useAction } from "../hooks/useResource";
import { Alert, Async, Button, ButtonLink, Card, DetailList, DevPlaceholder, Field, FileUpload, Grid, Input, Modal, PageHeader, StatusBadge } from "../components/ui";

const kb = (bytes) => (bytes ? `${(bytes / 1024).toFixed(0)} KB` : "—");

function UploadDialog({ docType, onClose, onUploaded }) {
  const [file, setFile] = useState(null);
  const action = useAction();
  async function submit() {
    if (!file) return;
    const { ok } = await action.run(() => uploadDocument(docType.type, file));
    if (ok) {
      onUploaded(`${docType.label} uploaded successfully.`);
      onClose();
    }
  }
  return (
    <Modal title={`Upload ${docType.label}`} subtitle={docType.hint} onClose={onClose}>
      {action.error && <Alert tone="error">{action.error}</Alert>}
      <FileUpload rule={UPLOAD_RULES.document} file={file} onSelect={setFile} disabled={action.busy} />
      <p className="mb-0 mt-2 text-[10px] text-slate-400">The server checks the real file type from its contents, not just the extension.</p>
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose} disabled={action.busy}>Cancel</Button>
        <Button busy={action.busy} disabled={!file} onClick={submit}>
          <Upload size={14} /> Upload
        </Button>
      </div>
    </Modal>
  );
}

function DocumentRows({ profile, types, onChange }) {
  const [uploading, setUploading] = useState(null);
  const [notice, setNotice] = useState("");
  const download = useAction();
  const required = requiredDocuments(profile);
  const uploaded = Object.fromEntries((profile.documents || []).map((d) => [d.type, d]));

  async function view(doc) {
    await download.run(async () => saveBlob(await downloadDocumentBlob(doc.type), doc.fileName || `${doc.type}.pdf`));
  }

  return (
    <>
      {notice && <Alert tone="success" onClose={() => setNotice("")}>{notice}</Alert>}
      {download.error && <Alert tone="error">{download.error}</Alert>}
      <div className="overflow-auto">
        <table className="w-full min-w-[640px] border-collapse text-left">
          <thead>
            <tr>
              {["Document", "Requirement", "File", "Uploaded", "Status", ""].map((h) => (
                <th key={h} className="border-b border-slate-200 bg-slate-50 px-2.5 py-2 text-[9px] font-semibold uppercase tracking-wider text-slate-400">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {types.map((docType) => {
              const doc = uploaded[docType.type];
              const isRequired = required.includes(docType.type);
              return (
                <tr key={docType.type}>
                  <td className="border-b border-slate-100 px-2.5 py-2 text-[10px]">
                    <b className="block text-slate-800">{docType.label}</b>
                    <span className="text-slate-400">{docType.hint}</span>
                  </td>
                  <td className="border-b border-slate-100 px-2.5 py-2 text-[10px] text-slate-600">{isRequired ? "Mandatory for you" : "Optional"}</td>
                  <td className="border-b border-slate-100 px-2.5 py-2 text-[10px] text-slate-600">{doc ? `${doc.fileName} · ${kb(doc.sizeBytes)}` : "—"}</td>
                  <td className="border-b border-slate-100 px-2.5 py-2 text-[10px] text-slate-600">{doc ? formatDate(doc.uploadedAt) : "—"}</td>
                  <td className="border-b border-slate-100 px-2.5 py-2 text-[10px]">
                    {doc ? <StatusBadge status="UPLOADED" label="Uploaded" /> : isRequired ? <StatusBadge status="MISSING" label="Missing" /> : <StatusBadge label="Not uploaded" />}
                  </td>
                  <td className="whitespace-nowrap border-b border-slate-100 px-2.5 py-2 text-right">
                    {doc && (
                      <Button size="sm" variant="ghost" onClick={() => view(doc)}>
                        <Download size={12} /> Download
                      </Button>
                    )}
                    <Button size="sm" variant={doc ? "secondary" : "primary"} onClick={() => setUploading(docType)}>
                      <Upload size={12} /> {doc ? "Replace" : "Upload"}
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {uploading && <UploadDialog docType={uploading} onClose={() => setUploading(null)} onUploaded={(text) => { setNotice(text); onChange(); }} />}
    </>
  );
}

export function DocumentUploadPage() {
  const resource = useCandidate(["profile"]);
  return (
    <>
      <PageHeader title="Document Upload" crumbs={["Document Upload"]} description="Upload the certificates required for your application. PDF, JPG or PNG, up to 2 MB each." />
      <Async resource={resource}>
        {({ profile }) => (
          <div className="grid gap-3">
            <Card title="Your documents" subtitle={`Mandatory for your profile (${profile.category}${profile.isPwd ? ", PwD" : ""}): ${requiredDocuments(profile).map((t) => DOCUMENT_TYPES.find((d) => d.type === t).label).join(", ")}`}>
              <DocumentRows profile={profile} types={DOCUMENT_TYPES} onChange={resource.reload} />
            </Card>
            <DevPlaceholder title="Separate Aadhaar and PAN uploads, and officer document verification status">
              The backend accepts one identity document (ID_PROOF) — upload either Aadhaar or PAN there. It does not yet expose a document verification status to candidates.
            </DevPlaceholder>
          </div>
        )}
      </Async>
    </>
  );
}

export function PhotoUploadPage() {
  const resource = useCandidate(["profile"]);
  const [file, setFile] = useState(null);
  const action = useAction();

  async function submit() {
    const { ok } = await action.run(() => uploadPhoto(file), "Photograph uploaded successfully.");
    if (ok) {
      setFile(null);
      resource.reload();
    }
  }

  return (
    <>
      <PageHeader title="Photo Upload" crumbs={["Photo Upload"]} description="Recent passport-size colour photograph with a plain light background." />
      <Async resource={resource}>
        {({ profile }) => (
          <Grid cols={2}>
            <Card title="Current photograph" actions={<StatusBadge status={profile.photo ? "UPLOADED" : "MISSING"} label={profile.photo ? "Uploaded" : "Not uploaded"} />}>
              {profile.photo ? (
                <DetailList items={[["File", profile.photo.fileName], ["Type", profile.photo.mimeType], ["Size", kb(profile.photo.sizeBytes)], ["Uploaded", formatDate(profile.photo.uploadedAt)]]} />
              ) : (
                <div className="flex items-center gap-2 text-[11px] text-slate-500"><ImageIcon size={16} /> No photograph uploaded yet. A photograph is required before submission.</div>
              )}
              <p className="mb-0 mt-3 text-[10px] text-slate-400">For privacy the server does not return your stored photo to the browser; it is printed on your admit card. Changing the photo after an admit card is issued regenerates the card and invalidates the old one.</p>
            </Card>
            <Card title={profile.photo ? "Replace photograph" : "Upload photograph"}>
              {action.error && <Alert tone="error">{action.error}</Alert>}
              {action.success && <Alert tone="success">{action.success}</Alert>}
              <FileUpload rule={UPLOAD_RULES.photo} file={file} onSelect={(f) => { action.clear(); setFile(f); }} preview disabled={action.busy} />
              <ul className="mb-0 mt-3 pl-4 text-[10px] text-slate-500">
                <li>JPG or PNG only, maximum 500 KB</li>
                <li>Face clearly visible, no caps or sunglasses</li>
              </ul>
              <div className="mt-3">
                <Button busy={action.busy} disabled={!file} onClick={submit}>
                  <Upload size={14} /> Upload photograph
                </Button>
              </div>
            </Card>
          </Grid>
        )}
      </Async>
    </>
  );
}

export function DisabilityPage() {
  const resource = useCandidate(["profile", "applications"]);
  const [value, setValue] = useState(null);
  const action = useAction();
  return (
    <>
      <PageHeader title="Disability Information" crumbs={["Disability Information"]} description="Persons with benchmark disability (PwD) status, accessibility needs and supporting certificate." />
      <Async resource={resource}>
        {({ profile, applications = [] }) => {
          const application = applications[0];
          const current = value ?? profile.disabilityType ?? "";
          async function save(event) {
            event.preventDefault();
            if (!current.trim()) return action.run(async () => { throw new Error("Enter the type of disability"); });
            const { ok } = await action.run(() => updateProfile({ disabilityType: current.trim() }), "Disability information updated.");
            if (ok) resource.reload();
          }
          return (
            <div className="grid gap-3">
              <Grid cols={2}>
                <Card title="PwD status">
                  <DetailList
                    items={[
                      ["Person with disability", profile.isPwd ? "Yes" : "No"],
                      ["Type of disability", profile.disabilityType],
                      ["Ground-floor seat", application ? (application.needsGroundFloor || application.needsScribe ? "Requested" : "Not requested") : "Set in the application form"],
                      ["Scribe", application ? (application.needsScribe ? "Requested" : "Not requested") : "Set in the application form"],
                    ]}
                  />
                  {!profile.isPwd && <p className="mb-0 mt-3 text-[10px] text-slate-400">PwD status is recorded at registration and cannot be changed online.</p>}
                </Card>
                <Card title="Update disability type">
                  {profile.isPwd ? (
                    <form onSubmit={save} className="grid gap-3" noValidate>
                      {action.error && <Alert tone="error">{action.error}</Alert>}
                      {action.success && <Alert tone="success">{action.success}</Alert>}
                      <Field label="Type of disability" required hint="As written on your disability certificate">
                        <Input value={current} onChange={(e) => setValue(e.target.value)} />
                      </Field>
                      <div><Button type="submit" busy={action.busy}>Save</Button></div>
                    </form>
                  ) : (
                    <p className="m-0 text-[11px] text-slate-500">Not applicable — you did not register as a person with disability.</p>
                  )}
                </Card>
              </Grid>
              {profile.isPwd && (
                <Card title="Supporting certificate" subtitle="Mandatory for PwD candidates">
                  <DocumentRows profile={profile} types={DOCUMENT_TYPES.filter((d) => d.type === "DISABILITY_CERTIFICATE")} onChange={resource.reload} />
                </Card>
              )}
            </div>
          );
        }}
      </Async>
    </>
  );
}

export function ScribePage() {
  const resource = useCandidate(["profile", "applications"]);
  return (
    <>
      <PageHeader title="Scribe Requirements" crumbs={["Scribe Requirements"]} description="Request and track the scribe facility for the examination." />
      <Async resource={resource}>
        {({ profile, applications = [] }) => {
          const application = applications[0];
          return (
            <div className="grid gap-3">
              <Grid cols={2}>
                <Card title="Scribe request">
                  {application ? (
                    <DetailList
                      items={[
                        ["Application", application.applicationNumber],
                        ["Scribe required", application.needsScribe ? "Yes" : "No"],
                        ["Accessible seat", application.needsScribe || application.needsGroundFloor ? "Ground floor (automatic for scribe candidates)" : "Not requested"],
                        ["Application status", <StatusBadge key="s" status={application.status} />],
                      ]}
                    />
                  ) : (
                    <div className="grid gap-2 text-[11px] text-slate-500">
                      You have not started an application. The scribe requirement is selected in the application form.
                      <div><ButtonLink to={link("Application Form")}>Open application form</ButtonLink></div>
                    </div>
                  )}
                  {application?.status === "DRAFT" && <p className="mb-0 mt-3 text-[10px] text-slate-400">The scribe choice is recorded when the application is created and cannot be edited online afterwards.</p>}
                </Card>
                <Card title="Scribe verification">
                  <DevPlaceholder title="Scribe verification status, scribe name and extra time">
                    The exam controller reviews scribe requests in the backend (PATCH /api/scribes/:id), but there is no candidate-facing API that returns the review result yet.
                  </DevPlaceholder>
                </Card>
              </Grid>
              {profile.isPwd && (
                <Card title="Supporting documentation">
                  <DocumentRows profile={profile} types={DOCUMENT_TYPES.filter((d) => d.type === "DISABILITY_CERTIFICATE")} onChange={resource.reload} />
                </Card>
              )}
            </div>
          );
        }}
      </Async>
    </>
  );
}
