import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { KeyRound, LogOut, Smartphone } from "lucide-react";
import { useAuth, tokenClaims } from "../../../context/AuthContext";
import { formatDate, requestOtp, resetPassword } from "../services/candidateApi";
import { useCandidate } from "../hooks/useCandidate";
import { useAction } from "../hooks/useResource";
import OtpVerify from "../components/OtpVerify";
import { Alert, Async, Button, Card, DetailList, Field, Grid, Input, PageHeader, StatusBadge } from "../components/ui";

// "Registration" - registration record + mobile verification
export function RegistrationPage() {
  const resource = useCandidate(["account", "profile"]);
  return (
    <>
      <PageHeader title="Registration" crumbs={["Registration"]} description="Your one-time registration record and mobile number verification." />
      <Async resource={resource}>
        {({ account, profile }) => (
          <Grid cols={2}>
            <Card title="Registration details" subtitle="Registered details cannot be changed after registration">
              <DetailList
                items={[
                  ["Candidate ID", <code key="id" className="text-[10px]">{profile.id}</code>],
                  ["Registered on", formatDate(profile.createdAt)],
                  ["Full name", profile.fullName],
                  ["Father's name", profile.fatherName],
                  ["Date of birth", formatDate(profile.dateOfBirth, false)],
                  ["Gender", profile.gender],
                  ["Category", profile.category],
                  ["Person with disability", profile.isPwd ? "Yes" : "No"],
                  ["Mobile number", profile.phone],
                  ["Email", profile.email],
                ]}
              />
            </Card>
            <Card title="Mobile verification" actions={<StatusBadge status={account.phoneVerified ? "VERIFIED" : "PENDING"} label={account.phoneVerified ? "Verified" : "Not verified"} />}>
              {account.phoneVerified ? (
                <Alert tone="success" title="Your mobile number is verified">
                  OTPs and examination alerts will be sent to +91 {account.phone}.
                </Alert>
              ) : (
                <>
                  <Alert tone="warning">A verified mobile number is required before you can submit an application.</Alert>
                  <OtpVerify phone={account.phone} onVerified={resource.reload} />
                </>
              )}
            </Card>
          </Grid>
        )}
      </Async>
    </>
  );
}

// "Login" - session & password security
export function LoginSecurityPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const claims = tokenClaims();
  const [step, setStep] = useState("idle");
  const [form, setForm] = useState({ code: "", password: "", confirm: "" });
  const [devOtp, setDevOtp] = useState("");
  const [error, setError] = useState("");
  const sendAction = useAction();
  const resetAction = useAction();

  async function sendOtp() {
    const { ok, result } = await sendAction.run(() => requestOtp(user.phone, "PASSWORD_RESET"), "OTP sent to your registered mobile number.");
    if (ok) {
      setStep("otp");
      setDevOtp(result?.devOtp || "");
    }
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (!/^\d{6}$/.test(form.code)) return setError("Enter the 6-digit OTP");
    if (form.password.length < 8 || !/[A-Z]/.test(form.password) || !/\d/.test(form.password)) return setError("Password needs 8+ characters, an uppercase letter and a digit");
    if (form.password !== form.confirm) return setError("Passwords do not match");
    const { ok } = await resetAction.run(() => resetPassword(user.phone, form.code, form.password), "Password changed. Use the new password next time you sign in.");
    if (ok) {
      setStep("done");
      setForm({ code: "", password: "", confirm: "" });
    }
  }

  return (
    <>
      <PageHeader
        title="Login & Security"
        crumbs={["Login"]}
        description="Your current session and password settings."
        actions={
          <Button variant="secondary" onClick={() => { logout(); navigate("/login"); }}>
            <LogOut size={14} /> Sign out
          </Button>
        }
      />
      <Grid cols={2}>
        <Card title="Current session">
          <DetailList
            items={[
              ["Signed in as", user?.fullName],
              ["Login ID", user?.phone],
              ["Email", user?.email],
              ["Session expires", claims.exp ? formatDate(claims.exp * 1000) : "—"],
              ["Signed in at", claims.iat ? formatDate(claims.iat * 1000) : "—"],
            ]}
          />
          <p className="mb-0 mt-3 text-[10px] text-slate-400">
            <Smartphone size={11} className="mr-1 inline" />
            You can sign in with your mobile number or email address. Never share your password or OTP.
          </p>
        </Card>
        <Card title="Change password" subtitle="Verified with an OTP sent to your registered mobile number">
          {sendAction.error && <Alert tone="error">{sendAction.error}</Alert>}
          {resetAction.success && <Alert tone="success">{resetAction.success}</Alert>}
          {step !== "otp" ? (
            <Button busy={sendAction.busy} onClick={sendOtp}>
              <KeyRound size={14} /> Send OTP to +91 {user?.phone}
            </Button>
          ) : (
            <form onSubmit={submit} className="grid gap-3" noValidate>
              {sendAction.success && <Alert tone="success">{sendAction.success}</Alert>}
              {devOtp && (
                <Alert tone="info" title="Development mode">
                  Simulated SMS OTP: <b className="font-mono">{devOtp}</b>
                </Alert>
              )}
              {(error || resetAction.error) && <Alert tone="error">{error || resetAction.error}</Alert>}
              <Field label="OTP" required>
                <Input inputMode="numeric" maxLength={6} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.replace(/\D/g, "") })} />
              </Field>
              <Field label="New password" required hint="Min. 8 characters, one uppercase letter and one digit">
                <Input type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </Field>
              <Field label="Confirm new password" required>
                <Input type="password" autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
              </Field>
              <div className="flex gap-2">
                <Button type="submit" busy={resetAction.busy}>
                  Change password
                </Button>
                <Button type="button" variant="secondary" onClick={() => setStep("idle")}>
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </Card>
      </Grid>
    </>
  );
}
