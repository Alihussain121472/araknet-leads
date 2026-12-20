export function GoogleButton() {
  const content = <><svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48"><path fill="var(--google-blue)" d="M43.6 20.5H42V20H24v8h11.3A12 12 0 1 1 32.5 14l5.7-5.7A20 20 0 1 0 44 24c0-1.2-.1-2.4-.4-3.5Z"/><path fill="var(--google-yellow)" d="m6.3 14.7 6.6 4.8A12 12 0 0 1 32.5 14l5.7-5.7A20 20 0 0 0 6.3 14.7Z"/><path fill="var(--google-green)" d="M24 44a20 20 0 0 0 13.4-5.2L31.2 34a12 12 0 0 1-18.5-5.5l-6.5 5A20 20 0 0 0 24 44Z"/><path fill="var(--google-red)" d="M24 4a20 20 0 0 0-17.7 10.7l6.6 4.8A12 12 0 0 1 32.5 14l5.7-5.7A20 20 0 0 0 24 4Z"/></svg><span>Continue with Google</span></>;
  return <a href="/api/auth/google" className="google-button">{content}</a>;
}
