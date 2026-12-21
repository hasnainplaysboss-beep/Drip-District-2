import Link from "next/link";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; redirect?: string; step?: string }>;
}) {
  const { error, redirect, step } = await searchParams;
  const showOtp = step === "otp";

  const messages: Record<string, string> = {
    missing: "Please enter your email and password.",
    invalid: "Incorrect email or password. Please try again.",
    server: "Something went wrong on our server. Please try again.",
    "otp-config": "Email verification is not configured yet. Please contact the store.",
    "otp-send": "We couldn't send your code. Please try again.",
    "otp-wait": "Please wait 60 seconds before requesting another code.",
    "otp-invalid": "That code is incorrect. Please check it and try again.",
    "otp-expired": "Your code has expired. Sign in again to get a new one.",
  };

  return (
    <main className="auth-container">
      <div className="auth-card">
        <Link href="/" className="auth-logo">DRIP PLUGZ</Link>

        {showOtp ? (
          <>
            <h1>Check your email.</h1>
            <p>We sent a 6-digit sign-in code to your email address. Enter it below to finish signing in.</p>
            {error && messages[error] && (
              <p style={{ color: "#dc2626", marginBottom: 16 }}>{messages[error]}</p>
            )}
            <form action="/api/auth/verify-otp" method="POST">
              <label htmlFor="code">6-digit verification code</label>
              <input
                id="code"
                type="text"
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                placeholder="000000"
                required
                autoFocus
              />
              <button type="submit">VERIFY &amp; SIGN IN</button>
            </form>
            <p className="auth-footer">
              Code expires in 10 minutes. <Link href="/login">Back to sign in</Link>
            </p>
          </>
        ) : (
          <>
            <h1>Welcome back.</h1>
            <p>Sign in to your Drip Plugz account.</p>
            {error && messages[error] && (
              <p style={{ color: "#dc2626", marginBottom: 16 }}>{messages[error]}</p>
            )}
            <form action="/api/auth/login" method="POST">
              <input type="hidden" name="redirect" value={redirect || "/account"} />
              <label htmlFor="email">Email address</label>
              <input id="email" type="email" name="email" placeholder="you@example.com" required />
              <label htmlFor="password">Password</label>
              <input id="password" type="password" name="password" placeholder="Enter your password" required />
              <button type="submit">CONTINUE</button>
            </form>
            <p className="auth-footer">
              Don&apos;t have an account? <Link href="/signup">Create one</Link>
            </p>
          </>
        )}
      </div>
    </main>
  );
}
