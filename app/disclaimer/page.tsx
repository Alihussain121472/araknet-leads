export default function DisclaimerPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <h1 className="text-4xl font-bold">Service disclaimer</h1>
      <div className="mt-6 space-y-4 leading-7 text-text-secondary">
        <p>Araknet’s garment order checker provides advisory planning support for late-shipment risk. It does not predict every cause of delay, recommend fabric or trim quantities, or guarantee an order’s delivery outcome.</p>
        <p>The model’s score is not calibrated to a real-world probability. Public submissions treat factory ID as unknown, and performance at a new factory has not been validated. Results may not match your factory’s actual operations.</p>
        <p>Use the score as one input for human review, validate it against comparable orders, and make production decisions using your team’s experience and current information.</p>
      </div>
    </main>
  );
}
