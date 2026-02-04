import React, { useEffect, useMemo, useState } from "react";
import { apiGet } from "../lib/api.js";

function dollars(cents) {
  const n = Number(cents || 0);
  return (n / 100).toFixed(2);
}

function formatDate(ts) {
  if (!ts) return "—";
  return new Date(ts).toLocaleString();
}

function winnerCardFromRecord(r) {
  return {
    winner: r.winner,
    guess: r.guess,
    target: r.target,
    diff: r.diff,
    prizeCents: r.prizeCents,
    submittedAt: r.timestamp,
    resolvedAt: r.resolvedAt,
    mode: r.mode,
  };
}

export default function Reveal() {
  const [contest, setContest] = useState(null);
  const [history, setHistory] = useState([]);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  async function refresh() {
    try {
      setErr("");
      setLoading(true);
      const [c, w] = await Promise.all([
        apiGet("/api/contest"),
        apiGet("/api/winners"),
      ]);
      setContest(c);
      setHistory(Array.isArray(w) ? w : []);
    } catch (e) {
      setErr(e.message || "Failed to load results.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentWinner = useMemo(() => {
    // Show the most recent record if contest is resolved
    if (contest?.resolved && history.length > 0) return winnerCardFromRecord(history[0]);
    return null;
  }, [contest?.resolved, history]);

  return (
    <main className="reveal">
      <section className="hero">
        <h1>Results</h1>
        <p className="sub">Weekly contest · Closest Wins</p>
      </section>

      {loading && (
        <section className="panel">
          <p className="fineprint">Loading…</p>
        </section>
      )}

      {!loading && err && (
        <section className="panel">
          <p className="fineprint">{err}</p>
        </section>
      )}

      {!loading && !err && !contest?.resolved && (
        <section className="panel">
          <p className="fineprint">Results not yet published.</p>
        </section>
      )}

      {!loading && !err && currentWinner && (
        <section className="panel">
          <div className="row">
            <span className="label">Official Result</span>
            <span className="value">{currentWinner.target}</span>
          </div>

          <div className="row">
            <span className="label">Winning Entry</span>
            <span className="value">{currentWinner.guess}</span>
          </div>

          <div className="row">
            <span className="label">Difference</span>
            <span className="value">{currentWinner.diff}</span>
          </div>

          <div className="row">
            <span className="label">Prize</span>
            <span className="value">${dollars(currentWinner.prizeCents)}</span>
          </div>

          <div className="row">
            <span className="label">Winner</span>
            <span className="value">{currentWinner.winner}</span>
          </div>

          <div className="row">
            <span className="label">Submitted</span>
            <span className="value">{formatDate(currentWinner.submittedAt)}</span>
          </div>

          <div className="row">
            <span className="label">Published</span>
            <span className="value">{formatDate(currentWinner.resolvedAt)}</span>
          </div>
        </section>
      )}

      {!loading && !err && history.length > 0 && (
        <section className="panel history">
          <h2>Past Winners (52 weeks)</h2>

          <div className="historyList">
            {history.map((w) => (
              <div className="historyRow" key={w.id}>
                <div>
                  <strong>{w.winner}</strong>
                  <div className="meta">
                    Result {w.target} · Guess {w.guess} · Δ {w.diff}
                  </div>
                  <div className="meta">
                    Submitted {formatDate(w.timestamp)}
                  </div>
                </div>
                <div className="meta right">
                  ${dollars(w.prizeCents)}
                  <br />
                  {formatDate(w.resolvedAt)}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
