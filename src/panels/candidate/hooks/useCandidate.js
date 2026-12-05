import { useCallback } from "react";
import * as api from "../services/candidateApi";
import { useResource } from "./useResource";

// Settles every call: one failing service never blanks the whole page.
const settle = (promise) => promise.then((value) => ({ value })).catch((error) => ({ error }));

// Everything a candidate page usually needs, loaded in parallel.
// parts: subset of "account","profile","applications","payments","exams","districts","cards"
export function useCandidate(parts) {
  const key = parts.join(",");
  const loader = useCallback(async () => {
    const wanted = key.split(",");
    const calls = {
      account: api.getAccount,
      profile: api.getProfile,
      applications: api.getApplications,
      payments: api.getPayments,
      exams: api.getExams,
      districts: api.getDistricts,
      cards: api.getAdmitCards,
    };
    const results = await Promise.all(wanted.map((name) => settle(calls[name]())));
    const data = {};
    const errors = {};
    wanted.forEach((name, i) => {
      if (results[i].error) errors[name] = results[i].error;
      else data[name] = results[i].value;
    });
    // A failing core call (profile / account) is a real error for the page.
    const fatal = errors.profile || errors.account;
    if (fatal) throw fatal;
    return { ...data, errors };
  }, [key]);
  return useResource(loader);
}

export const examName = (exams, examId) => {
  const exam = (exams || []).find((e) => e.id === examId);
  return exam ? `${exam.name} (${exam.code})` : examId;
};

export const districtName = (districts, code) => {
  const district = (districts || []).find((d) => d.code === code);
  return district ? `${district.name} (${code})` : code;
};
