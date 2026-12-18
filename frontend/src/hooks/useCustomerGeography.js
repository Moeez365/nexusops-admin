import { useEffect, useState } from "react";
import { getUsers } from "../api/users";
import { loadCustomerGeography } from "../utils/customerGeography";

export default function useCustomerGeography(range) {
  const [state, setState] = useState({ range, loading: true, data: null, error: "" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState({ range, loading: true, data: null, error: "" });
    loadCustomerGeography(getUsers, range, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setState({ range, loading: false, data, error: "" });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setState({ range, loading: false, data: null, error: "Customer locations could not be loaded. Please try again." });
        }
      });
    return () => controller.abort();
  }, [range, attempt]);

  const current = state.range === range ? state : { loading: true, data: null, error: "" };
  return { ...current, retry: () => setAttempt((value) => value + 1) };
}
