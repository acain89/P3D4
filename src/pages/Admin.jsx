import React, { useEffect, useMemo, useState } from "react";
import { apiGet, apiPost } from "../lib/api.js";

const HOTKEY_CODE = "893889";

function toDatetimeLocalValue(ms) {
  if (!ms) return "";
  const d = new Date(ms);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function fromDatetimeLocalValue(v) {
  // v like "2026-02-03T18:30"
  const t = Date.parse(v);
  return Number.isNaN(t) ? null : t;
}

export default function Admin() {
  const adminKey = import.meta.env.VITE_ADMIN_KEY || "";

  const [unlocked, setUnlocked] = useState(false);
  const [contest, setContest] = useState(null);

  const [cutoffInput, setCutoffInput] = useState("");
  const [target, setTarget] = useState("");

  const [mode, setMode] = useState("PICK3"); // dark toggle only
  const [status, setStatus] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "t") {
        const attempt = prompt("Admin Code");
        if (attempt === HOTKEY_CODE) setUnlocked(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function refresh() {
    try {
      setErr("");
      const c = await apiGet("/api/contest");
      setContest(c);
      setMode(c?.mode || "PICK3");
      setCutoffInput(toDatetimeLocalValue(c?.cutoffAt || null));
    } catch (e) {
      setErr(e.message || "Failed to load contest.");
    }
  }

  useEffect(() => {
    if (unlocked) refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unlocked]);

  const headers = useMemo(() => ({ "x-admin-key": adminKey }), [adminKey]);

  async function setCutoff() {
    try {
      setStatus("");
      setErr("");
      if (!adminKey) throw new Error("Missing VITE_ADMIN_KEY in frontend env.");

      const ms = fromDatetimeLocalValue(cutoffInput);
      if (!ms) throw new Error("Invalid cutoff datetime.");

      await apiPost("/api/admin/cutoff", { cutoffAt: ms }, { headers });
      setStatus("Cutoff updated.");
      await refresh();
    } catch (e) {
      setErr(e.message || "Failed to set cutoff.");
    }
  }

  async function resolve() {
    try {
      setStatus("");
      setErr("");
      if (!adminKey) throw new Error("Missing VITE_ADMIN_KEY in frontend env.");

      await apiPost("/api/admin/resolve", { targetNumber: target }, { headers });
      setStatus("Winner determined and published.");
      await refresh();
    } catch (e) {
      setErr(e.message || "Failed to resolve contest.");
    }
  }

  async function resetWeek() {
    try {
      setStatus("");
      setErr("");
      if (!adminKey) throw new Error("Missing VITE_ADMIN_KEY in frontend env.");

      await apiPost("/api/admin/reset", {}, { headers });
      setTarget("");
      setStatus("Week reset.");
      await refresh();
    } catch (e) {
      setErr(e.message || "Failed to reset.");
    }
  }

  async function setContestMode(nextMode) {
    try {
      setStatus("");
      setErr("");
      if (!adminKey) throw new Error("Missing VITE_ADMIN_KEY in frontend env.");

      await apiPost("/api/admin/mode", { mode: nextMode }, { headers });
      setStatus(`Mode set to ${nextMode}. (Daily 4 stays hidden unless you expose it)`);
      await refresh();
    } catch (e) {
      setErr(e.message || "Failed to set mode.");
    }
  }

  if (!unlocked) {
    return (
      <main className="adminLocked">
        <h2>Admin Panel</h2>
        <p>Access via secure key sequence.</p>
      </main>
    );
  }

  return (
    <main className="admin">
      <h2>Admin Control</h2>

      <div className="adminCard">
        <div className="row" style={{ marginBottom: 10 }}>
          <span className="label">Status</span>
          <span className="value">
            {contest?.resolved ? "RESOLVED" : "ACTIVE"}
          </span>
        </div>

        <div className="row" style={{ marginBottom: 18 }}>
          <span className="label">Mode</span>
          <span className="value">{mode}</span>
        </div>

        <label>Cutoff (must be 1 hour before draw)</label>
        <input
          type="datetime-local"
          value={cutoffInput}
          onChange={(e) => setCutoffInput(e.target.value)}
        />
        <button onClick={setCutoff}>Set Cutoff</button>

        <label style={{ marginTop: 18 }}>Official Draw Result</label>
        <input
          type="text"
          inputMode="numeric"
          placeholder={mode === "DAILY4" ? "0000–9999" : "000–999"}
          value={target}
          onChange={(e) => setTarget(e.target.value)}
        />
        <button onClick={resolve}>Resolve & Publish Winner</button>

        <button className="danger" onClick={resetWeek}>
          Reset Week
        </button>

        {/* Daily 4 is wired but not advertised; keep this tucked away. */}
        <div style={{ marginTop: 18, opacity: 0.85 }}>
          <div className="label" style={{ marginBottom: 8 }}>
            Internal (not public)
          </div>
          <button onClick={() => setContestMode("PICK3")}>Set Mode: PICK3</button>
          <button onClick={() => setContestMode("DAILY4")} style={{ marginTop: 8 }}>
            Set Mode: DAILY4 (Hidden)
          </button>
        </div>

        {status && <p className="status">{status}</p>}
        {err && <p className="status" style={{ color: "#ffb2b2" }}>{err}</p>}
      </div>
    </main>
  );
}
