import { useEffect, useRef, useState } from "react";
import { CreditCard, ShieldCheck } from "lucide-react";
import { errorMessage } from "../../../services/api";
import { forgetIdempotencyKey, getPaymentStatus, initiatePayment, rupees, simulatorPay } from "../services/candidateApi";
import { Alert, Button, DetailList, Modal, StatusBadge } from "./ui";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Real payment flow:
//  1. POST /payments/:id/attempts (Idempotency-Key)  -> gateway order
//  2. candidate completes checkout on the gateway SIMULATOR
//  3. gateway -> signed callback -> backend settles the payment
//  4. we poll GET /payments/:id/status and show what the backend says
// Success is only ever shown when the backend reports SUCCEEDED.
export default function PaymentCheckout({ payment, onClose, onSettled }) {
  const [step, setStep] = useState("starting"); // starting | checkout | paying | waiting | done | error
  const [attempt, setAttempt] = useState(null);
  const [status, setStatus] = useState(null);
  const [error, setError] = useState("");
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return; // StrictMode double-run guard; the key makes it idempotent anyway
    startedRef.current = true;
    initiatePayment(payment.id)
      .then((result) => {
        setAttempt(result);
        if (result.status === "FAILED") {
          forgetIdempotencyKey(payment.id);
          setError(result.message || "The payment gateway is unavailable. Please retry.");
          setStep("error");
        } else if (result.status === "TIMED_OUT" || result.resumed || result.idempotentReplay) {
          setStep("waiting");
          poll();
        } else if (result.status === "SUCCEEDED") {
          poll();
        } else setStep("checkout");
      })
      .catch((err) => {
        setError(errorMessage(err));
        setStep("error");
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function poll() {
    setStep("waiting");
    for (let i = 0; i < 15; i++) {
      try {
        const current = await getPaymentStatus(payment.id);
        setStatus(current);
        const latest = current.attempts?.[0];
        if (current.status !== "PENDING" || latest?.status === "FAILED") {
          if (current.status !== "SUCCEEDED") forgetIdempotencyKey(payment.id);
          setStep("done");
          onSettled?.();
          return;
        }
      } catch (err) {
        setError(errorMessage(err));
      }
      await sleep(1500);
    }
    setStep("done");
    onSettled?.();
  }

  async function pay(outcome) {
    setStep("paying");
    setError("");
    try {
      await simulatorPay(attempt.orderId, outcome);
      await poll();
    } catch (err) {
      setError(
        err.response
          ? errorMessage(err)
          : "The payment gateway simulator is not reachable. Start it with `npm run sim:payment` in the backend folder.",
      );
      setStep("checkout");
    }
  }

  const finalStatus = status?.status;
  const latestAttempt = status?.attempts?.[0];

  return (
    <Modal title="Pay examination fee" subtitle="Payment gateway simulator · assessment environment, no real money is charged" onClose={onClose}>
      <DetailList
        items={[
          ["Purpose", payment.purpose === "OBJECTION_FEE" ? "Answer key objection fee" : "Application fee"],
          ["Amount", rupees(payment.amountPaise)],
          ["Payment ID", <code key="id" className="text-[10px]">{payment.id}</code>],
          ["Gateway order", attempt?.orderId || "—"],
        ]}
      />
      <div className="mt-4">
        {step === "starting" && <Alert tone="info">Creating a secure payment order…</Alert>}
        {error && <Alert tone="error">{error}</Alert>}
        {attempt?.resumed && step === "checkout" && <Alert tone="info">You already have an open payment attempt. Continuing that attempt instead of creating a new one.</Alert>}

        {step === "checkout" && (
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
            <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-slate-700">
              <ShieldCheck size={15} className="text-blue-700" /> Gateway simulator checkout
            </div>
            <p className="m-0 mb-3 text-[10px] text-slate-500">Choose the outcome the simulated gateway should send back. The backend only marks the fee as paid after it receives the signed gateway callback.</p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => pay("SUCCESS")}>
                <CreditCard size={14} /> Pay {rupees(attempt?.amountPaise ?? payment.amountPaise)}
              </Button>
              <Button variant="secondary" onClick={() => pay("FAILED")}>
                Simulate failed payment
              </Button>
            </div>
          </div>
        )}

        {(step === "paying" || step === "waiting") && <Alert tone="info">Waiting for the bank / gateway confirmation. Please do not close this window…</Alert>}

        {step === "done" && (
          <>
            {finalStatus === "SUCCEEDED" && (
              <Alert tone="success" title="Payment confirmed by the server">
                Transaction reference: {latestAttempt?.orderId}
              </Alert>
            )}
            {finalStatus === "PENDING" && latestAttempt?.status === "FAILED" && (
              <Alert tone="error" title="Payment failed">
                The gateway declined this payment. No amount was charged. You can try again.
              </Alert>
            )}
            {finalStatus === "PENDING" && latestAttempt?.status !== "FAILED" && (
              <Alert tone="warning" title="Payment not confirmed yet">
                The gateway has not confirmed this payment. Its status will update automatically after reconciliation — do not pay again.
              </Alert>
            )}
            {finalStatus && !["SUCCEEDED", "PENDING"].includes(finalStatus) && <Alert tone="info">Payment status: {finalStatus}</Alert>}
            <div className="flex items-center gap-2 text-[10px] text-slate-500">
              Server status: <StatusBadge status={finalStatus} />
              {latestAttempt && (
                <>
                  Attempt: <StatusBadge status={latestAttempt.status} />
                </>
              )}
            </div>
          </>
        )}
      </div>
      <div className="mt-4 flex justify-end">
        <Button variant="secondary" onClick={onClose} disabled={step === "paying"}>
          Close
        </Button>
      </div>
    </Modal>
  );
}
