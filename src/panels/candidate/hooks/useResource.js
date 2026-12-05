import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "../../../services/api";

// Loads data from the backend: { data, loading, error, reload, setData }.
// `loader` must be stable (module function or useCallback).
export function useResource(loader, initial = null) {
  const [state, setState] = useState({ data: initial, loading: true, error: "" });
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let active = true;
    setState((s) => ({ ...s, loading: true, error: "" }));
    loader()
      .then((data) => active && setState({ data, loading: false, error: "" }))
      .catch((error) => active && setState({ data: initial, loading: false, error: error?.isAxiosError ? errorMessage(error) : error?.message || "Something went wrong" }));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loader, tick]);

  return { ...state, reload, setData: (data) => setState((s) => ({ ...s, data })) };
}

// Runs a backend action and tracks busy / error / success for a form.
export function useAction() {
  const [state, setState] = useState({ busy: false, error: "", success: "" });
  const run = useCallback(async (fn, successText) => {
    setState({ busy: true, error: "", success: "" });
    try {
      const result = await fn();
      setState({ busy: false, error: "", success: successText || "" });
      return { ok: true, result };
    } catch (error) {
      setState({ busy: false, error: error?.isAxiosError ? errorMessage(error) : error?.message || "Something went wrong", success: "" });
      return { ok: false, error };
    }
  }, []);
  const clear = useCallback(() => setState({ busy: false, error: "", success: "" }), []);
  return { ...state, run, clear };
}
