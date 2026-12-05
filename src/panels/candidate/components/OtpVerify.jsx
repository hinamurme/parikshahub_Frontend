import { useState } from "react";
import { requestOtp, verifyOtp } from "../services/candidateApi";
import { useAction } from "../hooks/useResource";
import { Alert, Button, Field, Input } from "./ui";

// Mobile OTP verification (POST /auth/otp/request, /auth/otp/verify).
// `devOtp` is only returned by the backend in development (EXPOSE_DEV_OTP).
export default function OtpVerify({ phone, initialDevOtp, onVerified }) {
  const [code, setCode] = useState("");
  const [devOtp, setDevOtp] = useState(initialDevOtp || "");
  // Registration already requested the first OTP. Show the input while SMS
  // delivery runs asynchronously, even when no development code is exposed.
  const [sent, setSent] = useState(true);
  const verify = useAction();
  const resend = useAction();

  async function submit(event) {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) return verify.run(async () => { throw new Error("Enter the 6-digit OTP"); });
    const { ok } = await verify.run(() => verifyOtp(phone, code), "Mobile number verified successfully.");
    if (ok) onVerified?.();
  }

  async function send() {
    const { ok, result } = await resend.run(() => requestOtp(phone), "A new OTP has been sent to your mobile number.");
    if (ok) {
      setSent(true);
      setCode("");
      setDevOtp(result?.devOtp || "");
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-3" noValidate>
      <p className="m-0 text-[11px] text-slate-600">
        {sent ? "Enter the 6-digit OTP sent to" : "Verify your mobile number"} <b>+91 {phone}</b>.
      </p>
      {devOtp && (
        <Alert tone="info" title="Development mode">
          The backend exposed this OTP because SMS delivery is simulated: <b className="font-mono">{devOtp}</b>
        </Alert>
      )}
      {resend.error && <Alert tone="error">{resend.error}</Alert>}
      {resend.success && <Alert tone="success">{resend.success}</Alert>}
      {verify.error && <Alert tone="error">{verify.error}</Alert>}
      {verify.success && <Alert tone="success">{verify.success}</Alert>}
      {sent && (
        <Field label="One-time password" required>
          <Input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="6-digit OTP" />
        </Field>
      )}
      <div className="flex flex-wrap gap-2">
        {sent && (
          <Button type="submit" busy={verify.busy} disabled={Boolean(verify.success)}>
            Verify OTP
          </Button>
        )}
        <Button type="button" variant="secondary" busy={resend.busy} onClick={send} disabled={Boolean(verify.success)}>
          {sent ? "Resend OTP" : "Send OTP"}
        </Button>
      </div>
    </form>
  );
}
