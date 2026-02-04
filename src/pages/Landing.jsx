import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

const API_BASE = (import.meta.env.VITE_API_BASE || "").replace(/\/+$/, "");

const MODES = {
  PICK3: { min: 0, max: 999, digits: 3, label: "Texas Pick 3 — Saturday Night" },
  DAILY4: { min: 0, max: 9999, digits: 4, label: "Daily 4 (Hidden)" } // dark
};

function pad2(n) {
  return String(n).padStart(2, "0");
}

function formatCountdown(ms) {
  const x = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(x / 3600);
  const m = Math.floor((x % 3600) / 60);
  const s = x % 60;
  return `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
}

function normalizeGuess(raw, digits) {
  const s = String(raw ?? "").replace(/[^\d]/g, "");
  if (!s) return "";
  return s.slice(0, digits);
}

async function apiGet(path) {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) throw new Error("Request failed");
  return await res.json();
}

async function apiPost(path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Request failed");
  return json;
}

export default function Landing() {
  const [now, setNow] = useState(Date.now());
  const [contest, setContest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const [username, setUsername] = useState("");
  const [guessRaw, setGuessRaw] = useState("");

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        const c = await apiGet("/api/contest");
        if (!alive) return;
        setContest(c);
        setErr("");
      } catch (e) {
        if (!alive) return;
        setErr("Contest state unavailable. Check backend/API URL.");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const modeKey = contest?.mode || "PICK3";
  const mode = MODES[modeKey] || MODES.PICK3;

  const cutoffAt = contest?.cutoffAt ?? null;
  const remaining = cutoffAt ? cutoffAt - now : 0;

  const prizeCents = contest?.prizeCents ?? 0;
  const prizePool = useMemo(() => (prizeCents / 100).toFixed(2), [prizeCents]);

  const resolved = !!contest?.resolved;
  const cutoffPassed = cutoffAt ? now > cutoffAt : false;

  const guess = normalizeGuess(guessRaw, mode.digits);

  const canEnter =
    !loading &&
    !!contest &&
    !resolved &&
    !cutoffPassed &&
    cutoffAt &&
    username.trim().length >= 2 &&
    guess.length === mode.digits;

  async function startCheckout() {
    try {
      setErr("");
      const cleanUser = username.trim();
      const n = Number(guess);

      if (Number.isNaN(n) || n < mode.min || n > mode.max) {
        setErr("Invalid number.");
        return;
      }

      const r = await apiPost("/api/checkout", { username: cleanUser, guess });
      window.location.assign(r.url);
    } catch (e) {
      setErr(e.message || "Checkout failed.");
    }
  }

  return (
    <main className="landing">
      <section className="hero">
        <h1>Closest Wins</h1>
        <p className="sub">Weekly contest · One decision · One winner</p>
      </section>

      <section className="panel">
        <div className="row">
          <span className="label">Contest</span>
          <span className="value">{mode.label}</span>
        </div>

        <div className="row">
          <span className="label">Entry Fee</span>
          <span className="value">$5.00</span>
        </div>

        <div className="row">
          <span className="label">Prize Pool</span>
          <span className="value">${prizePool}</span>
        </div>

        <div className="countdown">
          <span className="countdown-label">
            {resolved
              ? "Results published"
              : cutoffAt
              ? "Entries close in"
              : "Cutoff time not set"}
          </span>
          <span className="countdown-time">
            {resolved ? "—" : cutoffAt ? formatCountdown(remaining) : "—"}
          </span>
        </div>

        <div className="form">
          <label className="fieldLabel">Username</label>
          <input
            className="field"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Your username"
            maxLength={24}
            autoComplete="off"
          />

          <label className="fieldLabel">
            Your number ({mode.digits} digits)
          </label>
          <input
            className="field"
            value={guess}
            onChange={(e) => setGuessRaw(e.target.value)}
            placeholder={mode.digits === 3 ? "000–999" : "0000–9999"}
            inputMode="numeric"
            autoComplete="off"
          />

          <button className="primary" disabled={!canEnter} onClick={startCheckout}>
            Enter ($5)
          </button>
        </div>

        {err && <p className="error">{err}</p>}

        <p className="fineprint">
          One entry per person per week. Entries are final.
        </p>

        <div className="footerRow">
          <Link to="/terms">Terms &amp; Conditions</Link>
          <span className="dot">·</span>
          <Link to="/reveal">Results</Link>
        </div>
      </section>

      {loading && <p className="fineprint">Loading contest…</p>}
    </main>
  );
}
