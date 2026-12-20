import { Brand } from '@/components/Brand';
import Link from 'next/link';

export default function PrivacyPage() {
  return (
    <div style={{ background: 'var(--bg-page)', minHeight: '100%', padding: '40px 20px', color: 'var(--text-primary)' }}>
      <header style={{ maxWidth: '680px', margin: '0 auto 48px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Brand />
        <Link href="/" className="auth-link">Back to home</Link>
      </header>
      <main style={{ maxWidth: '680px', margin: '0 auto', fontSize: '15px', lineHeight: '1.7', color: 'var(--text-secondary)' }}>
        <h1 style={{ fontSize: '32px', color: 'var(--text-primary)', marginBottom: '24px' }}>Privacy Policy</h1>
        <p style={{ marginBottom: '16px' }}>Last updated: {new Date().toLocaleDateString()}</p>
        
        <h2 style={{ fontSize: '20px', color: 'var(--text-primary)', marginTop: '32px', marginBottom: '16px' }}>1. Information We Collect</h2>
        <p style={{ marginBottom: '16px' }}>
          When you use the garment order risk checker, the planning-time order fields you submit are processed to request a prediction. Do not enter confidential buyer or order information that you do not want processed by the service.
        </p>
        
        <h2 style={{ fontSize: '20px', color: 'var(--text-primary)', marginTop: '32px', marginBottom: '16px' }}>2. How We Use Your Information</h2>
        <p style={{ marginBottom: '16px' }}>
          Submitted planning fields are sent to the server-side model API to return a risk score. The prediction service is stateless: Araknet does not save submitted orders in an application database or use them to retrain the model.
        </p>

        <h2 style={{ fontSize: '20px', color: 'var(--text-primary)', marginTop: '32px', marginBottom: '16px' }}>3. Data Security</h2>
        <p style={{ marginBottom: '16px' }}>
          We implement appropriate technical and organizational measures to protect the security of your personal information. However, please note that no method of transmission over the Internet or electronic storage is completely secure.
        </p>

        <h2 style={{ fontSize: '20px', color: 'var(--text-primary)', marginTop: '32px', marginBottom: '16px' }}>4. Third-Party Services</h2>
        <p style={{ marginBottom: '16px' }}>
          The website is hosted by Vercel, and prediction requests are forwarded to the configured Django model service. These providers process requests as needed to deliver and operate the service.
        </p>

        <h2 style={{ fontSize: '20px', color: 'var(--text-primary)', marginTop: '32px', marginBottom: '16px' }}>5. Contact Us</h2>
        <p style={{ marginBottom: '16px' }}>
          If you have any questions about this Privacy Policy, please contact us at privacy@araknet.tech.
        </p>
      </main>
    </div>
  );
}
