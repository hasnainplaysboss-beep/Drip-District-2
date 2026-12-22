

import Link from "next/link";

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ redirect?: string }> }) {
  const params = await searchParams;
  const requestedRedirect = params.redirect || "/account";
  const redirectTo = requestedRedirect.startsWith("/") && !requestedRedirect.startsWith("//") ? requestedRedirect : "/account";
  return (
    <main className="auth-container">
      <div className="auth-card">
        <Link href="/" className="auth-logo">
          DRIP PLUGZ
        </Link>

        <h1>Join Drip Plugz.</h1>
        <p>Create your account to get started.</p>

        <form action="/api/auth/signup" method="POST">
          <input type="hidden" name="redirect" value={redirectTo} />
          <label htmlFor="name">Full name</label>
          <input
            id="name"
            type="text"
            name="name"
            placeholder="Your full name"
            required
          />

          <label htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            name="email"
            placeholder="you@example.com"
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            name="password"
            placeholder="Create a password"
            minLength={8}
            required
          />

          <label htmlFor="confirmPassword">Confirm password</label>
          <input
            id="confirmPassword"
            type="password"
            name="confirmPassword"
            placeholder="Confirm your password"
            minLength={8}
            required
          />

          <button type="submit">CREATE ACCOUNT</button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link href={`/login?redirect=${encodeURIComponent(redirectTo)}`}>Sign in</Link>
        </p>
      </div>
    </main>
  );
}
