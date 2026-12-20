import type { Metadata } from 'next';
import { AuthForm } from '@/components/AuthForm';
import { AuthShell } from '@/components/AuthShell';

export const metadata: Metadata = { title: 'Create your workspace | Araknet' };

export default function SignupPage() {
  const googleEnabled = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
  );

  return (
    <AuthShell
      title="Create your workspace"
      description="Set up your account to discover businesses and organize your pipeline."
    >
      <AuthForm mode="signup" googleEnabled={googleEnabled} />
    </AuthShell>
  );
}
