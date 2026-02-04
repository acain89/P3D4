import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import admin from "firebase-admin";
import Stripe from "stripe";

dotenv.config();

const app = express();
app.use(cors());

const PORT = process.env.PORT || 3001;

/* =========================================================
   FIRESTORE INIT (ADMIN SDK)
========================================================= */

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FB_PROJECT_ID,
      clientEmail: process.env.FB_CLIENT_EMAIL,
      privateKey: process.env.FB_PRIVATE_KEY.replace(/\\n/g, "\n"),
    }),
  });
}

const db = admin.firestore();

/* =========================================================
   STRIPE INIT
========================================================= */

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

/* =========================================================
   CONSTANTS / FLAGS
========================================================= */

const MODES = {
  PICK3: { min: 0, max: 999, digits: 3 },
  DAILY4: { min: 0, max: 9999, digits: 4 }, // DARK — READY
};

const HISTORY_LIMIT = 52;

/* =========================================================
   HELPERS
========================================================= */

function normalizeNumber(n, digits) {
  return String(n).padStart(digits, "0");
}

function absDiff(a, b) {
  return Math.abs(Number(a) - Number(b));
}

async function getCurrentContest() {
  const snap = await db.collection("contest").doc("current").get();
  return snap.exists ? snap.data() : null;
}

function requireAdmin(req, res, next) {
  const expected = String(process.env.ADMIN_KEY || "").trim();
  if (!expected) {
    return res.status(500).json({ error: "ADMIN_KEY not configured." });
  }
  const got = String(req.headers["x-admin-key"] || "").trim();
  if (got !== expected) return res.status(401).json({ error: "Unauthorized." });
  next();
}

/* =========================================================
   STRIPE WEBHOOK (RAW BODY ONLY)
========================================================= */

app.post(
  "/api/stripe/webhook",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    const sig = req.headers["stripe-signature"];

    let event;
    try {
      event = stripe.webhooks.constructEvent(
        req.body,
        sig,
        process.env.STRIPE_WEBHOOK_SECRET
      );
    } catch (err) {
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object;

      const contestSnap = await db.collection("contest").doc("current").get();
      if (!contestSnap.exists) return res.json({ received: true });

      const contest = contestSnap.data();
      if (contest.resolved) return res.json({ received: true });
      if (!contest.cutoffAt) return res.json({ received: true });
      if (Date.now() > contest.cutoffAt) return res.json({ received: true });

      const username = String(session.metadata?.username || "").trim();
      const guess = String(session.metadata?.guess || "").trim();

      const mode = MODES[contest.mode] || MODES.PICK3;
      const n = Number(guess);

      if (!username || username.length < 2) return res.json({ received: true });
      if (Number.isNaN(n) || n < mode.min || n > mode.max) {
        return res.json({ received: true });
      }

      await db
        .collection("entries")
        .doc(contest.id)
        .collection("items")
        .add({
          username,
          guess: normalizeNumber(n, mode.digits),
          timestamp: Date.now(),
          type: "PAID",
        });

      await db.collection("contest").doc("current").update({
        entryCount: admin.firestore.FieldValue.increment(1),
        prizeCents: admin.firestore.FieldValue.increment(355),
      });
    }

    res.json({ received: true });
  }
);

/* =========================================================
   JSON FOR ALL OTHER ROUTES
========================================================= */

app.use(express.json());

/* =========================================================
   PUBLIC — CONTEST STATE
========================================================= */

app.get("/api/contest", async (req, res) => {
  const contest = await getCurrentContest();
  res.json(contest);
});

/* =========================================================
   PUBLIC — WINNERS LIST (52 MAX)
========================================================= */

app.get("/api/winners", async (req, res) => {
  const snap = await db
    .collection("winners")
    .orderBy("resolvedAt", "desc")
    .limit(HISTORY_LIMIT)
    .get();

  res.json(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
});

/* =========================================================
   ENTRY (AMOE ONLY)
========================================================= */

app.post("/api/entry", async (req, res) => {
  const { username, guess, type } = req.body;

  const contest = await getCurrentContest();
  if (!contest || contest.resolved) {
    return res.status(400).json({ error: "Contest not available." });
  }
  if (!contest.cutoffAt || Date.now() > contest.cutoffAt) {
    return res.status(400).json({ error: "Entry cutoff passed." });
  }
  if (type !== "AMOE") {
    return res.status(400).json({ error: "Paid entries must use checkout." });
  }

  const mode = MODES[contest.mode] || MODES.PICK3;
  const n = Number(guess);

  const cleanUser = String(username || "").trim();
  if (!cleanUser || cleanUser.length < 2) {
    return res.status(400).json({ error: "Invalid username." });
  }
  if (Number.isNaN(n) || n < mode.min || n > mode.max) {
    return res.status(400).json({ error: "Invalid number." });
  }

  await db
    .collection("entries")
    .doc(contest.id)
    .collection("items")
    .add({
      username: cleanUser,
      guess: normalizeNumber(n, mode.digits),
      timestamp: Date.now(),
      type: "AMOE",
    });

  res.json({ ok: true });
});

/* =========================================================
   STRIPE CHECKOUT (PAID ENTRY)
========================================================= */

app.post("/api/checkout", async (req, res) => {
  const { username, guess } = req.body;

  const contest = await getCurrentContest();
  if (!contest || contest.resolved) {
    return res.status(400).json({ error: "Contest unavailable." });
  }
  if (!contest.cutoffAt || Date.now() > contest.cutoffAt) {
    return res.status(400).json({ error: "Entry cutoff passed." });
  }

  const mode = MODES[contest.mode] || MODES.PICK3;
  const n = Number(guess);

  const cleanUser = String(username || "").trim();
  if (!cleanUser || cleanUser.length < 2) {
    return res.status(400).json({ error: "Invalid username." });
  }
  if (Number.isNaN(n) || n < mode.min || n > mode.max) {
    return res.status(400).json({ error: "Invalid number." });
  }

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    line_items: [
      {
        price_data: {
          currency: "usd",
          product_data: { name: "Weekly Contest Entry" },
          unit_amount: 500,
        },
        quantity: 1,
      },
    ],
    metadata: { username: cleanUser, guess: String(n) },
    success_url: process.env.FRONTEND_URL + "/?success=1",
    cancel_url: process.env.FRONTEND_URL + "/?canceled=1",
  });

  res.json({ url: session.url });
});

/* =========================================================
   ADMIN — SET CUTOFF
========================================================= */

app.post("/api/admin/cutoff", requireAdmin, async (req, res) => {
  const { cutoffAt } = req.body;
  const t = Number(cutoffAt);
  if (Number.isNaN(t) || t < Date.now()) {
    return res.status(400).json({ error: "Invalid cutoff time." });
  }

  await db.collection("contest").doc("current").update({
    cutoffAt: t,
  });

  res.json({ ok: true });
});

/* =========================================================
   ADMIN — SET MODE (DAILY4 WIRED, DARK)
========================================================= */

app.post("/api/admin/mode", requireAdmin, async (req, res) => {
  const { mode } = req.body;
  const m = String(mode || "").toUpperCase();

  if (!MODES[m]) return res.status(400).json({ error: "Invalid mode." });

  await db.collection("contest").doc("current").update({
    mode: m,
  });

  res.json({ ok: true, mode: m });
});

/* =========================================================
   ADMIN — RESOLVE CONTEST
========================================================= */

app.post("/api/admin/resolve", requireAdmin, async (req, res) => {
  const { targetNumber } = req.body;

  const contestRef = db.collection("contest").doc("current");
  const contestSnap = await contestRef.get();

  if (!contestSnap.exists) {
    return res.status(400).json({ error: "No active contest." });
  }

  const contest = contestSnap.data();
  if (contest.resolved) {
    return res.status(400).json({ error: "Already resolved." });
  }

  const mode = MODES[contest.mode] || MODES.PICK3;
  const target = Number(targetNumber);

  if (Number.isNaN(target) || target < mode.min || target > mode.max) {
    return res.status(400).json({ error: "Invalid target." });
  }

  const entriesSnap = await db
    .collection("entries")
    .doc(contest.id)
    .collection("items")
    .get();

  if (entriesSnap.empty) {
    return res.status(400).json({ error: "No entries." });
  }

  let winner = null;

  entriesSnap.forEach((doc) => {
    const e = doc.data();
    const diff = absDiff(e.guess, target);

    if (
      !winner ||
      diff < winner.diff ||
      (diff === winner.diff && e.timestamp < winner.timestamp)
    ) {
      winner = { ...e, diff };
    }
  });

  const prizeCents = Number(contest.prizeCents || 0);

  const record = {
    contestId: contest.id,
    mode: contest.mode,
    target: normalizeNumber(target, mode.digits),
    winner: winner.username,
    guess: winner.guess,
    diff: winner.diff,
    prizeCents,
    resolvedAt: Date.now(),
    timestamp: winner.timestamp,
  };

  await db.collection("winners").add(record);

  // Enforce 52-week retention
  const winnersSnap = await db
    .collection("winners")
    .orderBy("resolvedAt", "desc")
    .get();

  const batch = db.batch();
  winnersSnap.docs.slice(HISTORY_LIMIT).forEach((d) => batch.delete(d.ref));
  await batch.commit();

  await contestRef.update({
    resolved: true,
    resolvedAt: record.resolvedAt,
    targetNumber: record.target,
  });

  res.json(record);
});

/* =========================================================
   ADMIN — RESET WEEK (MANUAL ONLY)
========================================================= */

app.post("/api/admin/reset", requireAdmin, async (req, res) => {
  const id = Date.now().toString();

  await db.collection("contest").doc("current").set({
    id,
    mode: "PICK3", // DAILY4 ready but hidden
    cutoffAt: null,
    resolved: false,
    resolvedAt: null,
    entryCount: 0,
    targetNumber: null,
    prizeCents: 0,
  });

  res.json({ ok: true });
});

/* =========================================================
   START SERVER
========================================================= */

app.listen(PORT, () => {
  console.log(`Backend running on port ${PORT}`);
});
