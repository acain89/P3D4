import React from "react";

/**
 * Terms & Conditions
 * Weekly Pick 3 Closest-Wins Contest
 * Publicly accessible. No paywall.
 */

export default function Terms() {
  return (
    <main className="terms">
      <h1>Terms & Conditions</h1>

      <section>
        <h2>Overview</h2>
        <p>
          This website operates a weekly promotional contest. The contest is
          skill-adjacent and not gambling. Winners are determined by relative
          performance based on the rules below.
        </p>
      </section>

      <section>
        <h2>Contest Format</h2>
        <ul>
          <li>Weekly contest only</li>
          <li>One entry per person per week</li>
          <li>Entry selection: one number between 000 and 999</li>
          <li>Entries are final once submitted</li>
          <li>Entries close one (1) hour before the official draw</li>
        </ul>
      </section>

      <section>
        <h2>Target Number</h2>
        <p>
          The target number is the official <strong>Texas Pick 3 Saturday Night
          (Evening Draw)</strong> result.
        </p>
      </section>

      <section>
        <h2>Winning Rules</h2>
        <ol>
          <li>
            The entry with the smallest absolute numerical difference from the
            official Pick 3 result wins.
          </li>
          <li>
            If two or more entries are equally close, the earliest timestamped
            entry wins.
          </li>
          <li>One winner only. No split prizes.</li>
        </ol>
      </section>

      <section>
        <h2>Entry Fee & Prize Pool</h2>
        <p>
          Paid entry is $5.00 USD. Each paid entry contributes $3.55 to the prize
          pool. Processing fees are charged by third-party payment processors.
          A host fee of $1.00 per entry is retained.
        </p>
        <p>
          The total prize pool equals $3.55 multiplied by the number of paid
          entries. No minimums or guarantees are advertised.
        </p>
      </section>

      <section>
        <h2>No Purchase Necessary (AMOE)</h2>
        <p>
          No purchase is necessary to enter or win. One free mail-in entry per
          person per weekly contest is available.
        </p>
        <p>
          To enter by mail, send the following information:
        </p>
        <ul>
          <li>Full name</li>
          <li>Email address</li>
          <li>Weekly contest date</li>
          <li>One number guess (000–999)</li>
        </ul>
        <p>
          Mail must be postmarked before the entry cutoff time and sent to:
        </p>
        <address>
          P.O. Box C4<br />
          Liberty Texas, 77575
        </address>
        <p>
          AMOE entries are subject to the same rules, cutoff, and winner
          determination process as paid entries.
        </p>
      </section>

      <section>
        <h2>Payouts</h2>
        <p>
          Winners are notified via email. Prizes are paid promptly, typically
          the same night results are determined. Prizes are paid from a
          business-owned account separate from entry processing.
        </p>
        <p>
          Taxes are the sole responsibility of the winner.
        </p>
      </section>

      <section>
        <h2>Transparency</h2>
        <p>After each contest, the following information is publicly displayed:</p>
        <ul>
          <li>Official Pick 3 result</li>
          <li>Winning guess</li>
          <li>Numerical difference</li>
          <li>Prize amount</li>
          <li>Timestamp of winning entry</li>
          <li>Total number of entries</li>
        </ul>
        <p>
          Individual entry lists, distributions, or odds are never displayed.
        </p>
      </section>

      <section>
        <h2>Payment Processing</h2>
        <p>
          Stripe is used solely to process entry payments. Stripe funds are
          treated as business revenue. No customer funds are held in escrow,
          custody, or user accounts.
        </p>
      </section>

      <section>
        <h2>Restrictions</h2>
        <p>
          This contest is offered only where legally permitted. The operator
          reserves the right to restrict participation by jurisdiction.
        </p>
      </section>

      <section>
        <h2>Changes</h2>
        <p>
          Rules will not be changed during an active contest. Any future changes
          will be announced clearly before implementation.
        </p>
      </section>

      <footer className="termsFooter">
        <p>© Weekly Pick 3 Closest-Wins Contest</p>
      </footer>
    </main>
  );
}
