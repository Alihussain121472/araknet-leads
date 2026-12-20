import { Brand } from '@/components/Brand';
import Link from 'next/link';

export default function TermsPage() {
  return (
    <div style={{ background: 'var(--bg-page)', minHeight: '100%', padding: '40px 20px', color: 'var(--text-primary)' }}>
      <header style={{ maxWidth: '680px', margin: '0 auto 48px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Brand />
        <Link href="/" className="auth-link">Back to home</Link>
      </header>
      <main style={{ maxWidth: '680px', margin: '0 auto', fontSize: '15px', lineHeight: '1.7', color: 'var(--text-secondary)' }}>
        <h1 style={{ fontSize: '32px', color: 'var(--text-primary)', marginBottom: '24px' }}>Terms of Service</h1>
        <p style={{ marginBottom: '16px' }}>Last updated: {new Date().toLocaleDateString()}</p>
        
        <h2 style={{ fontSize: '20px', color: 'var(--text-primary)', marginTop: '32px', marginBottom: '16px' }}>1. Acceptance of Terms</h2>
        <p style={{ marginBottom: '16px' }}>
          By accessing or using the Araknet platform, you agree to be bound by these Terms of Service. If you disagree with any part of these terms, you may not access the service.
        </p>
        
        <h2 style={{ fontSize: '20px', color: 'var(--text-primary)', marginTop: '32px', marginBottom: '16px' }}>2. Description of Service</h2>
        <p style={{ marginBottom: '16px' }}>
          Araknet provides a planning-time garment order checker that returns an advisory late-shipment risk score from a trained machine-learning model.
        </p>

        <h2 style={{ fontSize: '20px', color: 'var(--text-primary)', marginTop: '32px', marginBottom: '16px' }}>3. Acceptable Use</h2>
        <p style={{ marginBottom: '16px' }}>
          You agree to submit only planning-time order information that you are authorized to use. Do not submit actual post-planning outcomes as model inputs or attempt to disrupt, reverse engineer, or overload the service.
        </p>

        <h2 style={{ fontSize: '20px', color: 'var(--text-primary)', marginTop: '32px', marginBottom: '16px' }}>4. API Usage and Limits</h2>
        <p style={{ marginBottom: '16px' }}>
          The prediction is advisory, uncalibrated, and not a delivery guarantee. You are responsible for reviewing the output and making production decisions using appropriate current information and professional judgment.
        </p>

        <h2 style={{ fontSize: '20px', color: 'var(--text-primary)', marginTop: '32px', marginBottom: '16px' }}>5. Limitation of Liability</h2>
        <p style={{ marginBottom: '16px' }}>
          Araknet shall not be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your use of or inability to use the service.
        </p>
      </main>
    </div>
  );
}
