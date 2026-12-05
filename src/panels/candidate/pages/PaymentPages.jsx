import { useCallback, useState } from "react";
import { CreditCard, Eye, ReceiptIndianRupee } from "lucide-react";
import { formatDate, getPayment, getPaymentReceipt, rupees, saveBlob } from "../services/candidateApi";
import { link } from "../services/progress";
import { useCandidate } from "../hooks/useCandidate";
import { useResource } from "../hooks/useResource";
import PaymentCheckout from "../components/PaymentCheckout";
import { Alert, Async, Button, ButtonLink, Card, DataTable, DetailList, Empty, Grid, Loading, Modal, PageHeader, StatCard, StatusBadge } from "../components/ui";

const purposeLabel = (p) => (p === "OBJECTION_FEE" ? "Objection fee" : "Application fee");

// Full record of one payment: attempts, transaction ids, waiver, refunds.
function PaymentDetail({ paymentId }) {
  const detail = useResource(useCallback(() => getPayment(paymentId), [paymentId]));
  if (detail.loading) return <Loading />;
  if (detail.error) return <Alert tone="error">{detail.error}</Alert>;
  const p = detail.data;
  const success = p.attempts.find((a) => a.status === "SUCCEEDED");
  return (
    <div className="grid gap-4">
      <DetailList
        items={[
          ["Purpose", purposeLabel(p.purpose)],
          ["Amount", rupees(p.amountPaise)],
          ["Status", <StatusBadge key="s" status={p.status} />],
          ["Paid on", formatDate(p.paidAt)],
          ["Transaction ID", success?.gatewayPaymentId || "—"],
          ["Order ID", success?.gatewayOrderId || p.attempts[0]?.gatewayOrderId || "—"],
          p.feeWaiver && ["Fee waiver", `${p.feeWaiver.reason}`],
          p.objectionPayment && ["Objection", `Question ${p.objectionPayment.questionNumber}`],
        ]}
      />
      <div>
        <h3 className="m-0 mb-2 text-[11px] font-bold text-slate-700">Payment attempts</h3>
        {p.attempts.length ? (
          <ul className="m-0 grid list-none gap-1.5 p-0">
            {p.attempts.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 px-2.5 py-1.5 text-[10px]">
                <span className="font-mono text-slate-600">{a.gatewayOrderId}</span>
                <span className="text-slate-400">{formatDate(a.createdAt)}</span>
                {a.failureReason && <span className="text-rose-600">{a.failureReason}</span>}
                <StatusBadge status={a.status} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="m-0 text-[10px] text-slate-400">No payment attempts yet.</p>
        )}
      </div>
      {p.refunds?.length > 0 && (
        <div>
          <h3 className="m-0 mb-2 text-[11px] font-bold text-slate-700">Refunds</h3>
          <ul className="m-0 grid list-none gap-1.5 p-0">
            {p.refunds.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 px-2.5 py-1.5 text-[10px]">
                <span>{rupees(r.amountPaise)} · {String(r.reason || "").replaceAll("_", " ")}</span>
                <span className="text-slate-400">{formatDate(r.createdAt)}</span>
                <StatusBadge status={r.status} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function PaymentsTable({ payments, onPay, onView, showPurpose = true }) {
  return (
    <DataTable
      rows={payments}
      searchFields={[(p) => p.id, (p) => p.status, (p) => purposeLabel(p.purpose)]}
      searchPlaceholder="Search by payment ID or status…"
      filter={{ label: "Status", get: (p) => p.status }}
      empty="No payments yet"
      columns={[
        { header: "Payment ID", render: (p) => <code className="text-[10px]">{p.id.slice(0, 8)}…</code> },
        showPurpose && { header: "Purpose", render: (p) => purposeLabel(p.purpose) },
        { header: "Amount", render: (p) => rupees(p.amountPaise) },
        { header: "Created", render: (p) => formatDate(p.createdAt) },
        { header: "Paid on", render: (p) => formatDate(p.paidAt) },
        { header: "Status", render: (p) => <StatusBadge status={p.status} /> },
        {
          header: "Actions",
          render: (p) => (
            <span className="flex gap-1">
              {p.status === "PENDING" && onPay && (
                <Button size="sm" onClick={() => onPay(p)}>
                  <CreditCard size={12} /> Pay
                </Button>
              )}
              {["SUCCEEDED", "WAIVED", "REFUNDED"].includes(p.status) && (
                <Button size="sm" variant="ghost" onClick={async () => saveBlob(await getPaymentReceipt(p.id), `parikshahub-receipt-${p.id}.pdf`)}>
                  <ReceiptIndianRupee size={12} /> Receipt
                </Button>
              )}
              <Button size="sm" variant="ghost" onClick={() => onView(p)}>
                <Eye size={12} /> Details
              </Button>
            </span>
          ),
        },
      ].filter(Boolean)}
    />
  );
}

function usePaymentModals(reload) {
  const [paying, setPaying] = useState(null);
  const [viewing, setViewing] = useState(null);
  const modals = (
    <>
      {paying && <PaymentCheckout payment={paying} onClose={() => { setPaying(null); reload(); }} onSettled={reload} />}
      {viewing && (
        <Modal title="Payment details" subtitle={viewing.id} onClose={() => setViewing(null)} width="max-w-[560px]">
          <PaymentDetail paymentId={viewing.id} />
        </Modal>
      )}
    </>
  );
  return { onPay: setPaying, onView: setViewing, modals };
}

export function FeePaymentPage() {
  const resource = useCandidate(["applications", "payments"]);
  const { onPay, modals } = usePaymentModals(resource.reload);
  return (
    <>
      <PageHeader title="Fee Payment" crumbs={["Fee Payment"]} description="Pay your examination fee securely. SC, ST, PwD and women candidates receive a full fee waiver." />
      <Async resource={resource}>
        {({ applications = [], payments = [] }) => {
          const application = applications[0];
          if (!application || application.status === "DRAFT")
            return (
              <Card>
                <Empty icon={ReceiptIndianRupee} title="No fee due yet">
                  The fee is generated after you make the final submission of your application.
                  <span className="mt-2 block"><ButtonLink to={link("Application Form")}>Go to application</ButtonLink></span>
                </Empty>
              </Card>
            );
          const fee = payments.find((p) => p.purpose === "APPLICATION_FEE" && p.referenceId === application.id);
          return (
            <div className="grid gap-3">
              {!fee && <Alert tone="info">Your fee record is being generated after submission. Refresh in a few seconds.</Alert>}
              {fee && (
                <>
                  <div className="grid grid-cols-3 gap-3 max-[800px]:grid-cols-1">
                    <StatCard icon={ReceiptIndianRupee} label="Examination fee" value={rupees(fee.amountPaise)} hint={fee.status === "WAIVED" ? "Full fee waiver applied" : "Amount set by the server"} />
                    <StatCard icon={CreditCard} label="Payment status" value={fee.status} tone={fee.status === "SUCCEEDED" || fee.status === "WAIVED" ? "green" : "amber"} />
                    <StatCard icon={CreditCard} label="Paid on" value={fee.paidAt ? formatDate(fee.paidAt, false) : "—"} hint={application.applicationNumber} tone="slate" />
                  </div>
                  {fee.status === "WAIVED" && <Alert tone="success" title="Fee waived">You are eligible for a full fee waiver. No payment is required.</Alert>}
                  {fee.status === "SUCCEEDED" && <Alert tone="success" title="Fee paid">Your payment has been confirmed by the payment gateway.</Alert>}
                  {fee.status === "PENDING" && (
                    <Card title="Pay now" subtitle="You will be taken through the gateway simulator. Paying twice is prevented by the server.">
                      <Button onClick={() => onPay(fee)}>
                        <CreditCard size={14} /> Pay {rupees(fee.amountPaise)}
                      </Button>
                    </Card>
                  )}
                  <Card title="Payment record">
                    <PaymentDetail paymentId={fee.id} key={`${fee.id}-${fee.status}`} />
                  </Card>
                </>
              )}
              {modals}
            </div>
          );
        }}
      </Async>
    </>
  );
}

export function PaymentHistoryPage() {
  const resource = useCandidate(["payments"]);
  const { onPay, onView, modals } = usePaymentModals(resource.reload);
  return (
    <>
      <PageHeader title="Payment History" crumbs={["Payment History"]} description="All application and objection fee payments on your account." />
      <Async resource={resource}>
        {({ payments = [] }) => (
          <>
            <Grid cols={3} className="mb-3">
              <StatCard icon={CreditCard} label="Total payments" value={payments.length} />
              <StatCard icon={CreditCard} label="Successful" value={payments.filter((p) => p.status === "SUCCEEDED").length} tone="green" hint={rupees(payments.filter((p) => p.status === "SUCCEEDED").reduce((s, p) => s + p.amountPaise, 0))} />
              <StatCard icon={CreditCard} label="Pending" value={payments.filter((p) => p.status === "PENDING").length} tone="amber" />
            </Grid>
            <Card title="Transactions">
              <PaymentsTable payments={payments} onPay={onPay} onView={onView} />
            </Card>
            {modals}
          </>
        )}
      </Async>
    </>
  );
}

export function ObjectionPaymentPage() {
  const resource = useCandidate(["payments"]);
  const { onPay, onView, modals } = usePaymentModals(resource.reload);
  return (
    <>
      <PageHeader title="Objection Payment" crumbs={["Objection Payment"]} description="Fee for each answer key objection. The fee is refunded if your objection is upheld." />
      <Async resource={resource}>
        {({ payments = [] }) => {
          const objectionPayments = payments.filter((p) => p.purpose === "OBJECTION_FEE");
          return (
            <>
              {objectionPayments.length > 0 && (
                <Grid cols={3} className="mb-3">
                  <StatCard icon={CreditCard} label="Fee per question" value={rupees(objectionPayments[0].amountPaise)} hint="Amount set by the server" />
                  <StatCard icon={CreditCard} label="Awaiting payment" value={objectionPayments.filter((p) => p.status === "PENDING").length} tone="amber" />
                  <StatCard icon={CreditCard} label="Refunded" value={objectionPayments.filter((p) => p.status === "REFUNDED").length} tone="green" />
                </Grid>
              )}
              <Card title="Objection fees" subtitle="An objection is reviewed only after its fee is paid">
                {objectionPayments.length ? (
                  <PaymentsTable payments={objectionPayments} onPay={onPay} onView={onView} showPurpose={false} />
                ) : (
                  <Empty title="No objection fees">
                    Raise an objection from Answer Key Objections; its fee will appear here.
                    <span className="mt-2 block"><ButtonLink to={link("Answer Key Objections")}>Raise objection</ButtonLink></span>
                  </Empty>
                )}
              </Card>
              {modals}
            </>
          );
        }}
      </Async>
    </>
  );
}
