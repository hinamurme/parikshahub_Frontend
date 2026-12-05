import { getResource } from "./api";
import { tokenClaims } from "../context/AuthContext";

// Resolves the ids that endpoint paths need ({examId}, {shiftId}, ...) from
// the backend, once per session.
let cache = {};

export function clearLookups() {
  cache = {};
}

function once(key, load) {
  if (!cache[key]) cache[key] = load().catch((error) => {
    delete cache[key];
    throw error;
  });
  return cache[key];
}

export const loadExams = () => once("exams", () => getResource("/exams"));
export const loadDistricts = () => once("districts", () => getResource("/districts"));

const resolvers = {
  async examId() {
    const exams = await loadExams();
    if (!exams.length) throw new Error("No exam has been created yet");
    return exams[0].id;
  },
  async shiftId() {
    const exams = await loadExams();
    const shift = exams.flatMap((exam) => exam.shifts || [])[0];
    if (!shift) throw new Error("No exam shift has been created yet");
    return shift.id;
  },
  departmentId: () => once("department", () => getResource("/departments/me")).then((d) => d.id),
  async revisionId() {
    const examId = await resolvers.examId();
    const revisions = await once("revisions", () => getResource("/results/revisions", { examId }));
    if (!revisions.length) throw new Error("No result revision has been created yet");
    return revisions[0].id;
  },
  centreCode: async () => tokenClaims().scopes?.CENTRE_MANAGER || (await resolvers.centre()).code,
  centreId: async () => (await resolvers.centre()).id,
  centre: () =>
    once("centre", async () => {
      const centres = await getResource("/centres");
      const code = tokenClaims().scopes?.CENTRE_MANAGER;
      const centre = centres.find((c) => c.code === code) || centres[0];
      if (!centre) throw new Error("No exam centre found");
      return centre;
    }),
};

// "/exams/{examId}/allocations" -> "/exams/<uuid>/allocations"
// Values from `extra` (row / form values) win over looked-up ids.
export async function resolvePath(path, extra = {}) {
  const names = [...path.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
  let result = path;
  for (const name of names) {
    const value = extra[name] ?? (resolvers[name] ? await resolvers[name]() : undefined);
    if (value === undefined) throw new Error(`Missing value for ${name}`);
    result = result.replace(`{${name}}`, encodeURIComponent(value));
  }
  return result;
}

export async function resolveValue(value) {
  return typeof value === "string" && /^\{\w+\}$/.test(value) ? resolvePath(value) : value;
}
