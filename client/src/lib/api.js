import { useCallback, useEffect, useState } from "react";

/** Calls the API. Failures throw an Error with `status` and per-field messages in `fields`. */
export async function api(path, { method = "GET", body } = {}) {
  let res;
  // Reads are retried while the server is still waking up. Writes never are.
  for (let retries = method === "GET" ? 5 : 0; ; retries--) {
    try {
      res = await fetch(`/api${path}`, {
        method,
        headers: body && { "Content-Type": "application/json" },
        body: body && JSON.stringify(body),
      });
    } catch {
      throw new Error("Can't reach the server. Check your connection and try again.");
    }
    if (retries <= 0 || ![502, 503, 504].includes(res.status)) break;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw Object.assign(new Error(data?.message ?? "Something went wrong. Please try again."), {
      status: res.status,
      fields: data?.fields ?? {},
    });
  }
  return data;
}

/** Loads a path when the component appears; pass null to skip. */
export function useApi(path) {
  const [state, setState] = useState({ data: null, error: null });
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!path) return;
    let current = true;
    api(path).then(
      (data) => current && setState({ data, error: null }),
      (error) => current && setState({ data: null, error }),
    );
    return () => {
      current = false;
    };
  }, [path, version]);
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { ...state, reload };
}
