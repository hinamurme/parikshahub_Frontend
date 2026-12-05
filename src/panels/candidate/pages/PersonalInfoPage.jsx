import { useState } from "react";
import { formatDate, saveAddress, updateProfile } from "../services/candidateApi";
import { districtName, useCandidate } from "../hooks/useCandidate";
import { useAction } from "../hooks/useResource";
import { Alert, Async, Button, Card, DetailList, Field, Grid, Input, PageHeader, Select } from "../components/ui";

function ProfileForm({ profile, onSaved }) {
  const [form, setForm] = useState({ fatherName: profile.fatherName || "", email: profile.email || "" });
  const [errors, setErrors] = useState({});
  const action = useAction();

  async function submit(event) {
    event.preventDefault();
    const found = {};
    if (form.fatherName.trim().length < 2) found.fatherName = "Enter at least 2 characters";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) found.email = "Enter a valid email address";
    setErrors(found);
    if (Object.keys(found).length) return;
    const changes = {};
    if (form.fatherName.trim() !== (profile.fatherName || "")) changes.fatherName = form.fatherName.trim();
    if (form.email.trim() !== (profile.email || "")) changes.email = form.email.trim();
    if (!Object.keys(changes).length) return action.run(async () => { throw new Error("No changes to save"); });
    const { ok } = await action.run(() => updateProfile(changes), "Profile updated.");
    if (ok) onSaved();
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-3">
      {action.error && <Alert tone="error">{action.error}</Alert>}
      {action.success && <Alert tone="success">{action.success}</Alert>}
      <Field label="Father's name" required error={errors.fatherName}>
        <Input value={form.fatherName} onChange={(e) => setForm({ ...form, fatherName: e.target.value })} error={errors.fatherName} />
      </Field>
      <Field label="Email address" required error={errors.email}>
        <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} />
      </Field>
      <div>
        <Button type="submit" busy={action.busy}>
          Save changes
        </Button>
      </div>
    </form>
  );
}

function AddressForm({ address, districts, onSaved }) {
  const blank = { line1: "", line2: "", city: "", districtCode: "", state: "", pincode: "" };
  const [form, setForm] = useState({ ...blank, ...(address || {}) });
  const [errors, setErrors] = useState({});
  const action = useAction();
  const set = (name) => (event) => setForm({ ...form, [name]: event.target.value });

  // Picking a district also fills its state (if still empty).
  function chooseDistrict(event) {
    const district = districts.find((d) => d.code === event.target.value);
    setForm({ ...form, districtCode: event.target.value, state: form.state || district?.state || "" });
  }

  async function submit(event) {
    event.preventDefault();
    const found = {};
    if (form.line1.trim().length < 3) found.line1 = "Enter house / street (min. 3 characters)";
    if (form.city.trim().length < 2) found.city = "Enter city";
    if (!form.districtCode) found.districtCode = "Select district";
    if (form.state.trim().length < 2) found.state = "Enter state";
    if (!/^\d{6}$/.test(form.pincode)) found.pincode = "Pincode must be 6 digits";
    setErrors(found);
    if (Object.keys(found).length) return;
    const payload = { line1: form.line1.trim(), city: form.city.trim(), districtCode: form.districtCode, state: form.state.trim(), pincode: form.pincode };
    if (form.line2?.trim()) payload.line2 = form.line2.trim();
    const { ok } = await action.run(() => saveAddress(payload), "Address saved.");
    if (ok) onSaved();
  }

  return (
    <form onSubmit={submit} noValidate className="grid grid-cols-2 gap-3 max-[700px]:grid-cols-1">
      {(action.error || action.success) && (
        <div className="col-span-2 max-[700px]:col-span-1">
          {action.error && <Alert tone="error">{action.error}</Alert>}
          {action.success && <Alert tone="success">{action.success}</Alert>}
        </div>
      )}
      <Field label="Address line 1" required error={errors.line1} className="col-span-2 max-[700px]:col-span-1">
        <Input value={form.line1} onChange={set("line1")} error={errors.line1} autoComplete="address-line1" />
      </Field>
      <Field label="Address line 2" className="col-span-2 max-[700px]:col-span-1">
        <Input value={form.line2 || ""} onChange={set("line2")} autoComplete="address-line2" />
      </Field>
      <Field label="City / town" required error={errors.city}>
        <Input value={form.city} onChange={set("city")} error={errors.city} />
      </Field>
      <Field label="District" required error={errors.districtCode}>
        <Select value={form.districtCode} onChange={chooseDistrict} placeholder="Select district" options={districts.map((d) => [d.code, `${d.name} (${d.state})`])} error={errors.districtCode} />
      </Field>
      <Field label="State" required error={errors.state}>
        <Input value={form.state} onChange={set("state")} error={errors.state} />
      </Field>
      <Field label="Pincode" required error={errors.pincode}>
        <Input inputMode="numeric" maxLength={6} value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, "") })} error={errors.pincode} />
      </Field>
      <div className="col-span-2 max-[700px]:col-span-1">
        <Button type="submit" busy={action.busy}>
          {address ? "Update address" : "Save address"}
        </Button>
      </div>
    </form>
  );
}

export default function PersonalInfoPage() {
  const resource = useCandidate(["profile", "districts"]);
  return (
    <>
      <PageHeader title="Personal Information" crumbs={["Personal Information"]} description="View your registered details and update the fields you are allowed to change." />
      <Async resource={resource}>
        {({ profile, districts = [] }) => (
          <div className="grid gap-3">
            <Card title="Registered details" subtitle="Name, date of birth, gender, category and mobile number are locked after registration">
              <DetailList
                cols={3}
                items={[
                  ["Full name", profile.fullName],
                  ["Date of birth", formatDate(profile.dateOfBirth, false)],
                  ["Gender", profile.gender],
                  ["Category", profile.category],
                  ["Mobile", profile.phone],
                  ["Last updated", formatDate(profile.updatedAt)],
                  ["Current address", profile.address ? `${profile.address.line1}${profile.address.line2 ? ", " + profile.address.line2 : ""}, ${profile.address.city}, ${districtName(districts, profile.address.districtCode)}, ${profile.address.state} - ${profile.address.pincode}` : "Not provided"],
                ]}
              />
            </Card>
            <Grid cols={2} className="!grid-cols-[1fr_1.4fr] max-[1000px]:!grid-cols-1">
              <Card title="Editable details">
                <ProfileForm profile={profile} onSaved={resource.reload} />
              </Card>
              <Card title="Correspondence address" subtitle="Required before you submit an application">
                {resource.data.errors.districts && <Alert tone="warning">District list could not be loaded.</Alert>}
                <AddressForm address={profile.address} districts={districts} onSaved={resource.reload} />
              </Card>
            </Grid>
          </div>
        )}
      </Async>
    </>
  );
}
