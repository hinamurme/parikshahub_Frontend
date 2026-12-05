import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { register } from "../services/candidateApi";
import { useAction } from "../hooks/useResource";
import { useAuth } from "../../../context/AuthContext";
import OtpVerify from "../components/OtpVerify";
import { Alert, Button, Checkbox, Field, Input, Select } from "../components/ui";

const TODAY = new Date().toISOString().slice(0, 10);
const empty = { fullName: "", fatherName: "", email: "", phone: "", password: "", confirmPassword: "", dateOfBirth: "", gender: "", category: "", isPwd: false, disabilityType: "" };

// Mirrors backend/src/services/application-service/validators/authValidators.js
function validateRegistration(form) {
  const errors = {};
  if (form.fullName.trim().length < 2) errors.fullName = "Enter your full name";
  if (form.fatherName.trim().length < 2) errors.fatherName = "Enter your father's name";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errors.email = "Enter a valid email address";
  if (!/^[6-9]\d{9}$/.test(form.phone)) errors.phone = "Enter a valid 10-digit Indian mobile number";
  if (form.password.length < 8) errors.password = "At least 8 characters";
  else if (!/[A-Z]/.test(form.password)) errors.password = "Needs an uppercase letter";
  else if (!/\d/.test(form.password)) errors.password = "Needs a digit";
  if (form.confirmPassword !== form.password) errors.confirmPassword = "Passwords do not match";
  if (!form.dateOfBirth) errors.dateOfBirth = "Enter your date of birth";
  else if (new Date(form.dateOfBirth) >= new Date()) errors.dateOfBirth = "Date of birth must be in the past";
  if (!form.gender) errors.gender = "Select gender";
  if (!form.category) errors.category = "Select category";
  if (form.isPwd && !form.disabilityType.trim()) errors.disabilityType = "Describe the disability";
  return errors;
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [registered, setRegistered] = useState(null);
  const action = useAction();
  const signIn = useAction();
  const set = (name) => (event) => setForm({ ...form, [name]: event.target.type === "checkbox" ? event.target.checked : event.target.value });

  async function submit(event) {
    event.preventDefault();
    const found = validateRegistration(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    const payload = {
      fullName: form.fullName.trim(),
      fatherName: form.fatherName.trim(),
      email: form.email.trim(),
      phone: form.phone,
      password: form.password,
      dateOfBirth: form.dateOfBirth,
      gender: form.gender,
      category: form.category,
      isPwd: form.isPwd,
      ...(form.isPwd ? { disabilityType: form.disabilityType.trim() } : {}),
    };
    const { ok, result } = await action.run(() => register(payload));
    if (ok) setRegistered(result);
  }

  async function continueToPortal() {
    const { ok, result } = await signIn.run(() => login(form.phone, form.password));
    if (ok) navigate(result);
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 p-5">
      <section className="w-full max-w-[620px] rounded-xl border border-slate-200 bg-white p-7 shadow-xl max-[700px]:p-5">
        <div className="flex items-center gap-3">
          <div className="grid size-[42px] place-items-center rounded-lg bg-blue-50 text-blue-700">
            <ShieldCheck size={22} />
          </div>
          <div>
            <h1 className="m-0 font-display text-[19px] font-bold tracking-tight text-slate-900">Candidate Registration</h1>
            <p className="m-0 text-[11px] text-slate-500">ParikshaHub · Government Recruitment Examination Platform</p>
          </div>
        </div>
        <hr className="my-5 border-slate-100" />

        {!registered ? (
          <form onSubmit={submit} noValidate className="grid grid-cols-2 gap-3 max-[600px]:grid-cols-1">
            {action.error && (
              <div className="col-span-2 max-[600px]:col-span-1">
                <Alert tone="error">{action.error}</Alert>
              </div>
            )}
            <Field label="Full name (as per Class 10 certificate)" required error={errors.fullName}>
              <Input value={form.fullName} onChange={set("fullName")} autoComplete="name" error={errors.fullName} />
            </Field>
            <Field label="Father's name" required error={errors.fatherName}>
              <Input value={form.fatherName} onChange={set("fatherName")} error={errors.fatherName} />
            </Field>
            <Field label="Email address" required error={errors.email}>
              <Input type="email" value={form.email} onChange={set("email")} autoComplete="email" error={errors.email} />
            </Field>
            <Field label="Mobile number" required error={errors.phone} hint="Used for login and OTP">
              <Input inputMode="numeric" maxLength={10} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "") })} autoComplete="tel-national" error={errors.phone} />
            </Field>
            <Field label="Password" required error={errors.password} hint="Min. 8 characters, one uppercase letter and one digit">
              <Input type="password" value={form.password} onChange={set("password")} autoComplete="new-password" error={errors.password} />
            </Field>
            <Field label="Confirm password" required error={errors.confirmPassword}>
              <Input type="password" value={form.confirmPassword} onChange={set("confirmPassword")} autoComplete="new-password" error={errors.confirmPassword} />
            </Field>
            <Field label="Date of birth" required error={errors.dateOfBirth}>
              <Input type="date" max={TODAY} value={form.dateOfBirth} onChange={set("dateOfBirth")} error={errors.dateOfBirth} />
            </Field>
            <Field label="Gender" required error={errors.gender}>
              <Select value={form.gender} onChange={set("gender")} placeholder="Select" options={[["MALE", "Male"], ["FEMALE", "Female"], ["OTHER", "Other"]]} error={errors.gender} />
            </Field>
            <Field label="Category" required error={errors.category}>
              <Select value={form.category} onChange={set("category")} placeholder="Select" options={[["UR", "UR (Unreserved)"], ["OBC", "OBC"], ["SC", "SC"], ["ST", "ST"], ["EWS", "EWS"]]} error={errors.category} />
            </Field>
            <div className="grid content-end gap-2">
              <Checkbox label="I am a person with benchmark disability (PwD)" checked={form.isPwd} onChange={set("isPwd")} />
            </div>
            {form.isPwd && (
              <Field label="Type of disability" required error={errors.disabilityType} className="col-span-2 max-[600px]:col-span-1">
                <Input value={form.disabilityType} onChange={set("disabilityType")} error={errors.disabilityType} />
              </Field>
            )}
            <div className="col-span-2 mt-1 flex items-center justify-between gap-3 max-[600px]:col-span-1 max-[600px]:flex-col max-[600px]:items-stretch">
              <span className="text-[10px] text-slate-500">
                Already registered? <Link to="/login" className="font-semibold text-blue-700">Sign in</Link>
              </span>
              <Button type="submit" busy={action.busy}>
                Register & send OTP
              </Button>
            </div>
          </form>
        ) : (
          <div className="grid gap-4">
            <Alert tone="success" title="Registration successful">
              Candidate ID: <code>{registered.candidateId}</code>. {registered.message}.
            </Alert>
            <OtpVerify phone={form.phone} initialDevOtp={registered.devOtp} onVerified={() => setRegistered({ ...registered, verified: true })} />
            {signIn.error && <Alert tone="error">{signIn.error}</Alert>}
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button variant={registered.verified ? "primary" : "secondary"} busy={signIn.busy} onClick={continueToPortal}>
                {registered.verified ? "Continue to Candidate Portal" : "Skip for now and sign in"}
              </Button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
