import type { Metadata } from 'next';
import { AuthForm } from '@/components/AuthForm';
import { AuthShell } from '@/components/AuthShell';

export const metadata: Metadata = { title: 'Create your Araknet account' };

export default function SignupPage() {
  const googleEnabled = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
  );

  return (
    <AuthShell
      title="Create your account"
      description="Set up a workspace to research local businesses and manage your prospect pipeline."
    >
      <AuthForm mode="signup" googleEnabled={googleEnabled} />
    </AuthShell>
  );
}
