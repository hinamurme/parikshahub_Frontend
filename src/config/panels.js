// Staff workspaces: navigation, and the backend endpoint behind every page.
// (The Candidate Portal has its own pages in panels/candidate.)
//
// Panel keys:  permission (any of; decides if the workspace is shown), scope (token scope required)
// Page keys (pageEndpoints):
//   path          GET endpoint; {examId}, {shiftId}, {departmentId}, {revisionId},
//                 {centreId}, {centreCode} are looked up from the backend
//   requires      permissions the page needs (default: the panel's)
//   select        show one field of the response (e.g. "shifts")
//   filter        client-side row filter { field: value }
//   serverStatus  send the status filter to the API; serverSearch: send the search text
//   root          endpoint lives outside /api (e.g. /health)
//   unavailable   message for a page the backend has no API for
//   stats         dashboard cards [{ label, path, icon, tone, requires? }]
//   create        form { title?, path, method?, requires?, fields: [{ name, label, type?, options?, source?, default?, optional?, multiple? }] }
//   actions       header buttons [{ label, path, body?, requires? }]
//   rowActions    per-row buttons [{ label, path, method?, body?, prompt?, promptLabel?, requires? }]

const examField = { name: "examId", label: "Exam", type: "select", source: "exams" };
const reason = { prompt: "reason", promptLabel: "Reason (min 5 characters)" };

export const panelConfigs = [
  {
    key: "admin",
    // Shown to users holding any of these (from the server; the API enforces them again).
    permission: ["platform:admin"],
    base: "/admin",
    name: "Super Admin",
    role: "Super Admin",
    title: "Super Admin Panel",
    pages: [
      "Dashboard",
      "Candidate Management",
      "User Management",
      "Role & Permission Management",
      "Permission Management",
      "Exam Configuration",
      "District Management",
      "Centre Overview",
      "Payment Overview",
      "System Health",
      "Audit Logs",
    ],
  },
  {
    key: "candidate",
    // Shown to users holding any of these (from the server; the API enforces them again).
    permission: ["candidate:self"],
    base: "/candidate",
    name: "Candidate Portal",
    role: "Candidate",
    title: "Candidate Portal",
    pages: [
      "Candidate Dashboard",
      "Registration",
      "Login",
      "Personal Information",
      "Application Form",
      "Document Upload",
      "Photo Upload",
      "Disability Information",
      "Scribe Requirements",
      "District Preferences",
      "Application Status",
      "Fee Payment",
      "Payment History",
      "Admit Card",
      "QR Verification",
      "Provisional Answer Key",
      "Answer Key Objections",
      "Objection Payment",
      "Result & Marks",
      "Application History",
    ],
  },
  {
    key: "operations",
    // Shown to users holding any of these (from the server; the API enforces them again).
    permission: ["exam:manage", "allocation:run"],
    base: "/exam-operations",
    name: "Exam Operations",
    role: "Exam Controller",
    title: "Exam Operations Panel",
    pages: [
      "Operations Dashboard",
      "Exam Schedule",
      "Exam Dates",
      "Shift Management",
      "District Allocation",
      "Centre Allocation",
      "Seat Allocation",
      "Accessibility Allocation",
      "Scribe Management",
      "Centre Cancellation",
      "Candidate Reallocation",
      "Allocation History",
    ],
  },
  {
    key: "finance",
    // Shown to users holding any of these (from the server; the API enforces them again).
    permission: ["payment:manage"],
    base: "/finance",
    name: "Finance & Payments",
    role: "Finance Officer",
    title: "Finance & Payment Panel",
    pages: [
      "Finance Dashboard",
      "Payment Transactions",
      "Successful Payments",
      "Failed Payments",
      "Pending Payments",
      "Fee Waiver Management",
      "Refund Management",
      "Objection Payments",
      "Payment Reconciliation",
      "Gateway Callback Logs",
      "Payment Audit History",
    ],
  },
  {
    key: "scanning",
    // Shown to users holding any of these (from the server; the API enforces them again).
    permission: ["scanning:operate", "answerkey:manage"],
    base: "/scanning",
    name: "Scanning & Evaluation",
    role: "Scanning Operator",
    title: "Scanning & Evaluation Panel",
    pages: [
      "Scanning Dashboard",
      "District Hub Management",
      "Upload Batches",
      "Batch Upload History",
      "Sheet Image Management",
      "Upload Progress",
      "Duplicate Batch Detection",
      "Corrupt Sheet Queue",
      "Manual Review Queue",
      "Answer Key Management",
      "Scoring Management",
      "Re-scoring Jobs",
    ],
  },
  {
    key: "results",
    // Shown to users holding any of these (from the server; the API enforces them again).
    permission: ["result:manage"],
    base: "/results",
    name: "Results & Merit",
    role: "Result Officer",
    title: "Results & Merit Panel",
    pages: [
      "Result Dashboard",
      "Raw Marks",
      "Shift-wise Marks",
      "Normalisation Management",
      "Merit List",
      "Candidate Ranking",
      "Tie-break Management",
      "Result Preview",
      "Result Publication",
      "Result Revision History",
      "Department-wise Selection",
    ],
  },
  {
    key: "notifications",
    // Shown to users holding any of these (from the server; the API enforces them again).
    permission: ["notification:manage"],
    base: "/notifications",
    name: "Notifications",
    role: "Notification Officer",
    title: "Notification Management Panel",
    pages: [
      "Notification Dashboard",
      "SMS Management",
      "WhatsApp Management",
      "Notification Templates",
      "Notification Campaigns",
      "Delivery Reports",
      "Failed Notifications",
      "Retry Management",
      "Notification Logs",
      "Channel Performance",
    ],
  },
  {
    key: "department",
    // Shown to users holding any of these (from the server; the API enforces them again).
    permission: ["department:read"],
    // The portal works on the officer's own department (scope in the login token).
    scope: "DEPARTMENT_OFFICER",
    base: "/department",
    name: "Department Portal",
    role: "Department Officer",
    title: "Department Portal",
    pages: [
      "Department Dashboard",
      "Department Profile",
      "Recruitment Posts",
      "Post-wise Vacancies",
      "Selected Candidates",
      "Merit & Selection Lists",
      "Signed Notifications",
      "Notification History",
      "Department API Status",
      "Result Revision Updates",
    ],
  },
  {
    key: "centre",
    // Shown to users holding any of these (from the server; the API enforces them again).
    permission: ["attendance:mark"],
    base: "/centre",
    name: "Centre Management",
    role: "Centre Manager",
    title: "Centre Management Panel",
    pages: [
      "Centre Dashboard",
      "Centre Profile",
      "Centre Capacity",
      "Seat Management",
      "Shift-wise Candidates",
      "Candidate Attendance",
      "Accessibility & Ground-floor Seats",
      "Scribe Management",
      "Exam Day Operations",
      "Centre Cancellation Status",
      "Sheet Upload Status",
    ],
  },
];

// ---------- shared page definitions ----------
const exams = {
  path: "/exams",
  create: {
    path: "/exams",
    fields: [
      { name: "code", label: "Exam code" },
      { name: "name", label: "Exam name" },
      { name: "totalQuestions", label: "Total questions", type: "number" },
    ],
  },
  rowActions: [
    { label: "Open", method: "patch", path: "/exams/{id}", body: { status: "OPEN" } },
    { label: "Close", method: "patch", path: "/exams/{id}", body: { status: "CLOSED" } },
  ],
};
const centres = {
  path: "/centres",
  create: {
    path: "/centres",
    fields: [
      { name: "code", label: "Centre code" },
      { name: "name", label: "Centre name" },
      { name: "address", label: "Address" },
      { name: "districtCode", label: "District", type: "select", source: "districts" },
    ],
  },
  rowActions: [{ label: "Cancel", path: "/centres/{id}/cancel", requires: ["allocation:run"], ...reason }],
};
const allocations = { path: "/exams/{examId}/allocations", serverStatus: true };
const scribes = {
  path: "/exams/{examId}/scribes",
  rowActions: [
    { label: "Approve", method: "patch", path: "/scribes/{id}", body: { status: "APPROVED" } },
    { label: "Reject", method: "patch", path: "/scribes/{id}", body: { status: "REJECTED" } },
  ],
};
const payments = (query = "") => ({
  path: "/payments" + query,
  serverStatus: !query.includes("status"),
  rowActions: [
    { label: "Waive", path: "/payments/{id}/waiver", requires: ["payment:manage"], ...reason },
    { label: "Refund", path: "/payments/{id}/refunds", requires: ["payment:manage"], ...reason },
  ],
});
const batches = (query = "") => ({ path: "/scanning/batches" + query, serverStatus: !query });
const reviews = (query = "") => ({
  path: "/scanning/reviews" + query,
  rowActions: [
    { label: "Approve", path: "/scanning/reviews/{id}/resolve", body: { decision: "APPROVE" } },
    { label: "Reject", path: "/scanning/reviews/{id}/resolve", body: { decision: "REJECT" } },
  ],
});
const answerKeys = { path: "/scoring/answer-keys?examId={examId}" };
const revisions = {
  path: "/results/revisions?examId={examId}",
  create: { path: "/results/exams/{examId}/revisions", fields: [{ name: "reason", label: "Reason" }] },
  rowActions: [{ label: "Schedule release", requires: ["result:publish"], path: "/results/revisions/{id}/schedule", prompt: "releaseAt", promptLabel: "Release at (e.g. 2026-12-31T10:00:00+05:30)" }],
};
const ranks = { path: "/results/revisions/{revisionId}/ranks" };
const notifications = (query = "") => ({ path: "/notifications" + query, serverStatus: !query });
const failedNotifications = {
  path: "/notifications/failed",
  actions: [{ label: "Retry all", path: "/notifications/failed/retry" }],
  rowActions: [{ label: "Retry", path: "/notifications/{id}/retry" }],
};
const posts = {
  path: "/departments/{departmentId}/posts",
  create: {
    path: "/departments/{departmentId}/posts",
    fields: [
      examField,
      { name: "code", label: "Post code" },
      { name: "title", label: "Post title" },
      { name: "vacancies", label: "Vacancies (JSON)", type: "json", default: '{"UR":0,"OBC":0,"SC":0,"ST":0,"EWS":0}' },
      { name: "priority", label: "Priority", type: "number", default: "1" },
    ],
  },
};
const selections = { path: "/departments/{departmentId}/selections" };
const deliveries = {
  path: "/departments/{departmentId}/deliveries",
  rowActions: [{ label: "Retry", path: "/departments/deliveries/{id}/retry" }],
};
const seating = { path: "/centres/{centreId}/seating?shiftId={shiftId}" };
const attendance = {
  path: "/scanning/attendance/summary?examId={examId}&shiftId={shiftId}",
  create: {
    path: "/scanning/attendance",
    fields: [
      { name: "examId", type: "hidden", default: "{examId}" },
      { name: "shiftId", type: "hidden", default: "{shiftId}" },
      { name: "centreCode", type: "hidden", default: "{centreCode}" },
      { name: "records", label: 'Records (JSON) e.g. [{"rollNumber":"R-0001","status":"PRESENT"}]', type: "json", default: "[]" },
    ],
  },
};

export const pageEndpoints = {
  admin: {
    Dashboard: {
      path: "/candidates",
      stats: [
        { label: "Total Candidates", path: "/candidates", icon: "users", tone: "blue" },
        { label: "Applications", path: "/applications", icon: "file", tone: "green" },
        { label: "Successful Payments", path: "/payments?status=SUCCEEDED", icon: "credit", tone: "purple" },
        { label: "Exam Centres", path: "/centres", icon: "building", tone: "orange" },
        { label: "Admit Cards", path: "/admit-cards", icon: "ticket", tone: "blue" },
        { label: "Exams", path: "/exams", icon: "activity", tone: "green" },
      ],
    },
    "Candidate Management": { path: "/candidates", serverSearch: true, requires: ["candidate:read"] },
    "User Management": {
      path: "/admin/users",
      requires: ["platform:admin"],
    },
    "Role & Permission Management": { path: "/admin/roles", requires: ["platform:admin"] },
    "Permission Management": { path: "/admin/permissions", requires: ["platform:admin"] },
    "Exam Configuration": { ...exams, requires: ["exam:manage"] },
    "District Management": {
      requires: ["exam:manage"],
      path: "/districts",
      create: {
        path: "/districts",
        fields: [
          { name: "code", label: "District code" },
          { name: "name", label: "District name" },
          { name: "state", label: "State" },
        ],
      },
    },
    "Centre Overview": { ...centres, requires: ["centre:read"] },
    "Payment Overview": { ...payments(), requires: ["payment:manage"] },
    "System Health": { path: "/health", root: true },
    "Audit Logs": { path: "/admin/audit", requires: ["platform:admin"] },
  },
  operations: {
    "Operations Dashboard": {
      path: "/applications",
      serverStatus: true,
      stats: [
        { label: "Total Candidates", path: "/candidates", icon: "users", tone: "blue", requires: ["candidate:read"] },
        { label: "Applications", path: "/applications", icon: "file", tone: "green", requires: ["application:read"] },
        { label: "Exam Centres", path: "/centres", icon: "building", tone: "orange", requires: ["centre:read"] },
        { label: "Seat Allocations", path: "/exams/{examId}/allocations", icon: "activity", tone: "purple" },
        { label: "Admit Cards", path: "/admit-cards", icon: "ticket", tone: "blue" },
        { label: "Exams", path: "/exams", icon: "activity", tone: "green" },
      ],
    },
    "Exam Schedule": exams,
    "Exam Dates": { path: "/exams/{examId}", select: "shifts" },
    "Shift Management": {
      path: "/exams/{examId}",
      select: "shifts",
      create: {
        path: "/exams/{examId}/shifts",
        fields: [
          { name: "code", label: "Shift code" },
          { name: "startsAt", label: "Starts at", type: "datetime" },
          { name: "endsAt", label: "Ends at", type: "datetime" },
        ],
      },
    },
    "District Allocation": {
      path: "/exams/{examId}/allocations/summary",
      actions: [{ label: "Run allocation", path: "/exams/{examId}/allocations/run", body: {} }],
    },
    "Centre Allocation": centres,
    "Seat Allocation": allocations,
    "Accessibility Allocation": allocations,
    "Scribe Management": scribes,
    "Centre Cancellation": centres,
    "Candidate Reallocation": { path: "/exams/{examId}/allocations?status=NEEDS_REALLOCATION" },
    "Allocation History": {
      path: "/admit-cards",
      serverStatus: true,
      actions: [{ label: "Retry failed admit cards", path: "/admit-cards/jobs/retry-failed" }],
    },
  },
  finance: {
    "Finance Dashboard": {
      ...payments(),
      stats: [
        { label: "Payments", path: "/payments/reports/summary", metric: "payments", icon: "credit", tone: "blue" },
        { label: "Collected", path: "/payments/reports/summary", metric: "collectedPaise", format: "rupees", icon: "activity", tone: "green" },
        { label: "Pending / Unknown", path: "/payments/reports/summary", metric: "pendingTransactions", icon: "file", tone: "orange" },
        { label: "Failed Transactions", path: "/payments/reports/summary", metric: "failedTransactions", icon: "activity", tone: "orange" },
        { label: "Fee Waived", path: "/payments/reports/summary", metric: "waivedApplications", icon: "ticket", tone: "purple" },
        { label: "Refunded", path: "/payments/reports/summary", metric: "refundedPayments", icon: "credit", tone: "blue" },
      ],
    },
    "Payment Transactions": payments(),
    "Successful Payments": payments("?status=SUCCEEDED"),
    "Failed Payments": { path: "/payments/attempts?status=FAILED", serverStatus: true },
    "Pending Payments": payments("?status=PENDING"),
    "Fee Waiver Management": payments("?status=WAIVED"),
    "Refund Management": {
      path: "/payments/refunds",
      serverStatus: true,
      rowActions: [{ label: "Retry refund", path: "/payments/refunds/{id}/retry", requires: ["payment:manage"] }],
    },
    "Objection Payments": payments("?purpose=OBJECTION_FEE"),
    "Payment Reconciliation": {
      path: "/payments/reports/ledger",
      actions: [{ label: "Run reconciliation", path: "/payments/reconcile" }],
    },
    "Gateway Callback Logs": { path: "/payments/callbacks", serverStatus: true },
    "Payment Audit History": { path: "/payments/audit", serverStatus: false },
  },
  scanning: {
    "Scanning Dashboard": {
      ...batches(),
      requires: ["scanning:operate"],
      stats: [
        { label: "Scanning Hubs", path: "/scanning/hubs", icon: "building", tone: "blue" },
        { label: "Batches", path: "/scanning/batches", icon: "file", tone: "green" },
        { label: "Uploading", path: "/scanning/batches?status=UPLOADING", icon: "activity", tone: "orange" },
        { label: "Completed", path: "/scanning/batches?status=COMPLETED", icon: "ticket", tone: "purple" },
        { label: "Open Reviews", path: "/scanning/reviews?status=OPEN", icon: "users", tone: "orange" },
        { label: "Scoring Jobs", path: "/scoring/jobs", icon: "activity", tone: "blue", requires: ["answerkey:manage"] },
      ],
    },
    "District Hub Management": {
      requires: ["scanning:operate"],
      path: "/scanning/hubs",
      create: {
        requires: ["hub:manage"],
        path: "/scanning/hubs",
        fields: [
          { name: "code", label: "Hub code" },
          { name: "name", label: "Hub name" },
          { name: "city", label: "City" },
        ],
      },
    },
    "Upload Batches": { ...batches("?status=UPLOADING"), requires: ["scanning:operate"] },
    "Batch Upload History": { ...batches("?status=COMPLETED"), requires: ["scanning:operate"] },
    "Sheet Image Management": { ...batches(), requires: ["scanning:operate"] },
    "Upload Progress": { ...batches("?status=UPLOADING"), requires: ["scanning:operate"] },
    "Duplicate Batch Detection": { ...reviews("?reason=DUPLICATE_ROLL_NUMBER"), requires: ["scanning:operate"] },
    "Corrupt Sheet Queue": { ...reviews("?reason=CORRUPT_IMAGE"), requires: ["scanning:operate"] },
    "Manual Review Queue": { ...reviews(), requires: ["scanning:operate"] },
    "Answer Key Management": { ...answerKeys, requires: ["answerkey:manage"] },
    "Scoring Management": { path: "/scoring/scores?examId={examId}", requires: ["answerkey:manage"] },
    "Re-scoring Jobs": {
      path: "/scoring/jobs",
      requires: ["answerkey:manage"],
      serverStatus: true,
      actions: [{ label: "Request re-scoring", path: "/scoring/jobs", body: { examId: "{examId}", shiftId: "{shiftId}" } }],
    },
  },
  results: {
    "Result Dashboard": {
      ...revisions,
      stats: [
        { label: "Result Revisions", path: "/results/revisions?examId={examId}", icon: "file", tone: "blue" },
        { label: "Raw Marks", path: "/results/exams/{examId}/raw-marks", icon: "activity", tone: "green" },
        { label: "Ranked Candidates", path: "/results/revisions/{revisionId}/ranks", icon: "users", tone: "purple" },
      ],
    },
    "Raw Marks": { path: "/results/exams/{examId}/raw-marks" },
    "Shift-wise Marks": { path: "/results/exams/{examId}/shift-statistics" },
    "Normalisation Management": { path: "/results/revisions/{revisionId}", select: "normalisation" },
    "Merit List": { path: "/results/revisions/{revisionId}", select: "meritLists" },
    "Candidate Ranking": ranks,
    "Tie-break Management": ranks,
    "Result Preview": ranks,
    "Result Publication": revisions,
    "Result Revision History": { path: "/results/revisions?examId={examId}" },
    "Department-wise Selection": { path: "/results/revisions/{revisionId}", select: "meritLists" },
  },
  notifications: {
    "Notification Dashboard": {
      ...notifications(),
      stats: [
        { label: "All Notifications", path: "/notifications", icon: "activity", tone: "blue" },
        { label: "Delivered", path: "/notifications?status=DELIVERED", icon: "ticket", tone: "green" },
        { label: "Awaiting Delivery", path: "/notifications?status=AWAITING_DELIVERY", icon: "file", tone: "orange" },
        { label: "Failed", path: "/notifications?status=FAILED", icon: "activity", tone: "purple" },
        { label: "Templates", path: "/notifications/templates", icon: "file", tone: "blue" },
      ],
    },
    "SMS Management": notifications(),
    "WhatsApp Management": notifications(),
    "Notification Templates": {
      path: "/notifications/templates",
      create: {
        path: "/notifications/templates",
        fields: [
          { name: "code", label: "Template code" },
          { name: "body", label: "Message body", type: "textarea" },
        ],
      },
      rowActions: [
        { label: "Activate", method: "patch", path: "/notifications/templates/{code}", body: { isActive: true } },
        { label: "Deactivate", method: "patch", path: "/notifications/templates/{code}", body: { isActive: false } },
      ],
    },
    "Notification Campaigns": {
      ...notifications(),
      create: {
        title: "Send campaign",
        path: "/notifications/campaigns",
        fields: [
          { name: "name", label: "Campaign name (lowercase-with-dashes)" },
          { name: "templateCode", label: "Template", type: "select", source: "templates" },
          { name: "variables", label: "Variables (JSON)", type: "json", default: "{}" },
        ],
      },
    },
    "Delivery Reports": notifications("?status=DELIVERED"),
    "Failed Notifications": failedNotifications,
    "Retry Management": failedNotifications,
    "Notification Logs": notifications(),
    "Channel Performance": notifications(),
  },
  department: {
    "Department Dashboard": {
      ...selections,
      stats: [
        { label: "Recruitment Posts", path: "/departments/{departmentId}/posts", icon: "file", tone: "blue" },
        { label: "Selected Candidates", path: "/departments/{departmentId}/selections", icon: "users", tone: "green" },
        { label: "Notifications Sent", path: "/departments/{departmentId}/deliveries", icon: "activity", tone: "purple" },
      ],
    },
    "Department Profile": {
      path: "/departments/me",
      create: {
        title: "Update department",
        path: "/departments/{departmentId}",
        method: "patch",
        fields: [
          { name: "name", label: "Department name", optional: true },
          { name: "contactEmail", label: "Contact email", type: "email", optional: true },
        ],
      },
    },
    "Recruitment Posts": posts,
    "Post-wise Vacancies": posts,
    "Selected Candidates": selections,
    "Merit & Selection Lists": selections,
    "Signed Notifications": deliveries,
    "Notification History": deliveries,
    "Department API Status": {
      path: "/departments/me",
      select: "webhooks",
      create: { title: "Add webhook", path: "/departments/{departmentId}/webhooks", fields: [{ name: "url", label: "Webhook URL" }] },
    },
    "Result Revision Updates": deliveries,
  },
  centre: {
    "Centre Dashboard": {
      ...seating,
      stats: [
        { label: "Seated Candidates", path: "/centres/{centreId}/seating?shiftId={shiftId}", icon: "users", tone: "blue" },
        { label: "Exam Centres", path: "/centres", icon: "building", tone: "orange" },
      ],
    },
    "Centre Profile": { path: "/centres/{centreId}" },
    "Centre Capacity": { path: "/centres/{centreId}", select: "capacities" },
    "Seat Management": seating,
    "Shift-wise Candidates": seating,
    "Candidate Attendance": attendance,
    "Accessibility & Ground-floor Seats": { ...seating, filter: { needsGroundFloor: true } },
    "Scribe Management": { ...seating, filter: { needsScribe: true } },
    "Exam Day Operations": {
      ...seating,
      create: {
        title: "Verify admit card QR",
        path: "/admit-cards/verify",
        method: "get",
        fields: [{ name: "token", label: "QR token" }],
      },
    },
    "Centre Cancellation Status": { path: "/centres/{centreId}" },
    "Sheet Upload Status": { path: "/scanning/attendance/summary?examId={examId}&shiftId={shiftId}" },
  },
};

// URL of a page: "Exam Schedule" -> "<base>/exam-schedule"; the first page is the panel's index.
export function pagePath(panel, page) {
  return page === panel.pages[0] ? panel.base : `${panel.base}/${page.toLowerCase().replaceAll(" ", "-")}`;
}

// What a page needs: its own `requires`, otherwise the panel's permission.
export function pageRequires(panel, page) {
  return pageEndpoints[panel.key]?.[page]?.requires || panel.permission;
}
