const API_BASE = (import.meta.env.VITE_API_BASE || "").replace(/\/+$/, "");

async function readJson(res) {
  const j = await res.json().catch(() => ({}));
  return j;
}

export async function apiGet(path) {
  const res = await fetch(`${API_BASE}${path}`);
  const j = await readJson(res);
  if (!res.ok) throw new Error(j.error || "Request failed");
  return j;
}

export async function apiPost(path, body, opts = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(opts.headers || {}),
    },
    body: JSON.stringify(body || {}),
  });
  const j = await readJson(res);
  if (!res.ok) throw new Error(j.error || "Request failed");
  return j;
}
