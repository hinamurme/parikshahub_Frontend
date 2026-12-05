import { useCallback } from "react";
import { Link } from "react-router-dom";
import { Bell, CalendarClock, CheckCircle2, Circle, CreditCard, FileText, MapPin, TicketCheck, UserRound } from "lucide-react";
import { getNotifications, formatDate, rupees } from "../services/candidateApi";
import { candidateSteps, cardState, completion, link } from "../services/progress";
import { districtName, examName, useCandidate } from "../hooks/useCandidate";
import { useResource } from "../hooks/useResource";
import { Alert, Async, ButtonLink, Card, DetailList, Empty, Grid, PageHeader, StatCard, StatusBadge } from "../components/ui";

export default function DashboardPage() {
  const resource = useCandidate(["account", "profile", "applications", "payments", "exams", "districts", "cards"]);
  const notifications = useResource(useCallback(() => getNotifications(), []), []);

  return (
    <>
      <PageHeader title="Candidate Dashboard" description="Your registration, application, payment and admit card status at a glance." />
      <Async resource={resource}>
        {(data) => {
          const { account, profile, applications = [], payments = [], exams = [], districts = [], cards = [] } = data;
          const steps = candidateSteps(data);
          const percent = completion(steps);
          const application = applications[0];
          const fee = application && payments.find((p) => p.purpose === "APPLICATION_FEE" && p.referenceId === application.id);
          const docsStep = steps.find((s) => s.key === "docs");
          const card = cards[0];
          const cardInfo = cardState(card);
          const exam = exams.find((e) => e.id === application?.examId) || exams[0];
          const upcoming = (exam?.shifts || []).filter((s) => new Date(s.startsAt) > new Date());
          const pending = steps.filter((s) => !s.done && s.action);

          return (
            <>
              {Object.keys(data.errors).length > 0 && (
                <Alert tone="warning" title="Some services did not respond">
                  {Object.keys(data.errors).join(", ")} could not be loaded. The rest of the dashboard is up to date.
                </Alert>
              )}
              <Grid cols={4} className="mb-3 max-[1000px]:!grid-cols-2 max-[500px]:!grid-cols-1">
                <StatCard icon={UserRound} label="Registration" value={account?.phoneVerified ? "Verified" : "Mobile not verified"} hint={profile?.phone} tone={account?.phoneVerified ? "green" : "amber"} to={link("Registration")} />
                <StatCard icon={FileText} label="Application" value={application?.applicationNumber || "Not started"} hint={application ? application.status.replaceAll("_", " ") : "Start your application"} tone={application ? "blue" : "amber"} to={link("Application Status")} />
                <StatCard icon={CreditCard} label="Fee payment" value={fee ? fee.status : "—"} hint={fee ? rupees(fee.amountPaise) : "Generated after submission"} tone={fee?.status === "SUCCEEDED" || fee?.status === "WAIVED" ? "green" : "amber"} to={link("Fee Payment")} />
                <StatCard icon={TicketCheck} label="Admit card" value={cardInfo.label} hint={card ? `Roll no. ${card.rollNumber}` : "Issued after seat allocation"} tone={cardInfo.status === "AVAILABLE" ? "green" : cardInfo.status === "INVALID" ? "red" : "amber"} to={link("Admit Card")} />
              </Grid>

              <Grid cols={3} className="mb-3 !grid-cols-[1.2fr_1fr_1fr] max-[1000px]:!grid-cols-1">
                <Card title="Profile summary" actions={<ButtonLink variant="secondary" to={link("Personal Information")}>Edit</ButtonLink>}>
                  <DetailList
                    items={[
                      ["Full name", profile.fullName],
                      ["Father's name", profile.fatherName],
                      ["Date of birth", formatDate(profile.dateOfBirth, false)],
                      ["Gender", profile.gender],
                      ["Category", profile.category],
                      ["PwD", profile.isPwd ? `Yes${profile.disabilityType ? " · " + profile.disabilityType : ""}` : "No"],
                      ["Mobile", profile.phone],
                      ["Email", profile.email],
                    ]}
                  />
                </Card>

                <Card title="Application completion" subtitle="Calculated from your saved records">
                  <div className="flex items-end justify-between">
                    <div className="font-display text-[30px] font-bold text-slate-900">{percent}%</div>
                    <span className="text-[10px] text-slate-400">
                      {steps.filter((s) => s.done).length} of {steps.length} steps
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
                    <div className="h-full rounded-full bg-blue-700" style={{ width: `${percent}%` }} />
                  </div>
                  <ul className="m-0 mt-3 grid list-none gap-1.5 p-0">
                    {steps.map((step) => (
                      <li key={step.key} className="flex items-center gap-2 text-[10px]">
                        {step.done ? <CheckCircle2 size={14} className="text-emerald-600" /> : <Circle size={14} className="text-slate-300" />}
                        <span className={step.done ? "text-slate-600" : "font-semibold text-slate-800"}>{step.label}</span>
                        {!step.done && step.action && (
                          <Link to={link(step.page)} className="ml-auto text-[10px] font-semibold text-blue-700 no-underline">
                            {step.action} →
                          </Link>
                        )}
                      </li>
                    ))}
                  </ul>
                </Card>

                <Card title="Status overview">
                  <DetailList
                    cols={2}
                    items={[
                      ["Application no.", application?.applicationNumber],
                      ["Application status", application ? <StatusBadge status={application.status} /> : "Not started"],
                      ["Documents", docsStep.done ? <StatusBadge status="UPLOADED" label="Uploaded" /> : <StatusBadge status="MISSING" label={`${docsStep.detail.length} missing`} />],
                      ["Document verification", <span key="dv" className="text-slate-400">Not exposed by backend</span>],
                      ["District preferences", application?.preferences?.length ? application.preferences.map((p) => p.districtCode).join(" › ") : "Not set"],
                      ["Allocation", application?.status === "SEAT_ALLOCATED" || application?.status === "ADMIT_CARD_ISSUED" ? <StatusBadge status="SEAT_ALLOCATED" label="Seat allocated" /> : "Pending"],
                      ["Admit card", <StatusBadge key="ac" status={cardInfo.status} label={cardInfo.label} />],
                      ["Fee", fee ? <StatusBadge status={fee.status} /> : "—"],
                    ]}
                  />
                </Card>
              </Grid>

              {pending.length > 0 && (
                <Alert tone="warning" title="Action required">
                  <div className="mt-1 flex flex-wrap gap-2">
                    {pending.map((step) => (
                      <ButtonLink key={step.key} to={link(step.page)}>
                        {step.action}
                      </ButtonLink>
                    ))}
                  </div>
                </Alert>
              )}

              <Grid cols={3} className="!grid-cols-[1fr_1fr_1.2fr] max-[1000px]:!grid-cols-1">
                <Card title="Examination information">
                  {exam ? (
                    <DetailList
                      cols={2}
                      items={[
                        ["Examination", exam.name],
                        ["Code", exam.code],
                        ["Status", <StatusBadge key="s" status={exam.status} />],
                        ["Questions", exam.totalQuestions],
                        ["Shifts", (exam.shifts || []).map((s) => s.code).join(", ") || "Not scheduled"],
                        ["Preferences", application?.preferences?.map((p) => districtName(districts, p.districtCode)).join(", ")],
                      ]}
                    />
                  ) : (
                    <Empty title="No examination published yet" />
                  )}
                </Card>

                <Card title="Upcoming deadlines & schedule" subtitle="From the exam schedule">
                  {upcoming.length ? (
                    <ul className="m-0 grid list-none gap-2 p-0">
                      {upcoming.map((shift) => (
                        <li key={shift.id} className="flex items-start gap-2 text-[10px]">
                          <CalendarClock size={14} className="mt-0.5 text-blue-700" />
                          <span>
                            <b className="block text-slate-800">
                              {examName(exams, shift.examId)} · Shift {shift.code}
                            </b>
                            <span className="text-slate-500">
                              {formatDate(shift.startsAt)} – {new Date(shift.endsAt).toLocaleTimeString("en-IN", { timeStyle: "short" })}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Empty icon={MapPin} title="No upcoming exam dates" />
                  )}
                </Card>

                <Card title="Latest notifications" subtitle="SMS / WhatsApp messages sent to you">
                  {notifications.loading ? (
                    <p className="text-[10px] text-slate-400">Loading…</p>
                  ) : notifications.error ? (
                    <p className="text-[10px] text-rose-600">{notifications.error}</p>
                  ) : notifications.data.length ? (
                    <ul className="m-0 grid list-none gap-2 p-0">
                      {notifications.data.slice(0, 5).map((n) => (
                        <li key={n.id} className="flex gap-2 border-b border-slate-100 pb-2 text-[10px] last:border-0">
                          <Bell size={13} className="mt-0.5 shrink-0 text-blue-700" />
                          <span className="min-w-0">
                            <span className="block text-slate-700">{n.body}</span>
                            <span className="text-slate-400">
                              {formatDate(n.createdAt)} · {n.deliveredChannel || n.status}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Empty icon={Bell} title="No notifications yet" />
                  )}
                </Card>
              </Grid>
            </>
          );
        }}
      </Async>
    </>
  );
}
