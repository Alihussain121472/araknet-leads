export default function AboutPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <p className="text-sm font-bold uppercase tracking-[0.16em] text-brand-link">About Araknet</p>
      <h1 className="mt-3 text-4xl font-bold">Planning support for garment factories.</h1>
      <div className="mt-6 space-y-4 text-lg leading-8 text-text-secondary">
        <p>Araknet helps factory owners and production teams review late-shipment risk for planned garment orders using a trained machine-learning model.</p>
        <p>Planning-time order details are validated by the web app and sent server-side to a Django API. The model artifact stays private and is never loaded in the browser.</p>
        <p>The score is advisory, uncalibrated, and has not been validated at new factories. Use it alongside your own production data and judgment—not as a substitute for them.</p>
      </div>
    </main>
  );
}
