
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function WelcomeGate({
  isLoggedIn,
}: {
  isLoggedIn: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    if (isLoggedIn) {
      setVisible(false);
      return;
    }

    if (pathname === "/login" || pathname === "/signup") {
      setVisible(false);
      return;
    }

    const dismissed = localStorage.getItem("dd-welcome-dismissed");

    if (!dismissed) {
      setVisible(true);
    }
  }, [isLoggedIn, pathname]);

  function continueAsGuest() {
    localStorage.setItem("dd-welcome-dismissed", "true");
    setVisible(false);
  }

  if (!visible || isLoggedIn) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-title"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 99999,
        background: "rgba(0,0,0,0.96)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "480px",
          textAlign: "center",
          padding: "35px 24px",
          border: "1px solid #333",
          borderRadius: "12px",
          background: "#090909",
        }}
      >
        <p
          style={{
            letterSpacing: "5px",
            fontSize: "12px",
            color: "#aaa",
            marginBottom: "20px",
          }}
        >
          DRIP DISTRICT
        </p>

        <h1
          id="welcome-title"
          style={{
            fontSize: "clamp(34px, 8vw, 52px)",
            fontWeight: 900,
            letterSpacing: "2px",
            marginBottom: "12px",
          }}
        >
          WELCOME.
        </h1>

        <p
          style={{
            color: "#aaa",
            lineHeight: 1.6,
            marginBottom: "30px",
          }}
        >
          Your style. Your district. Discover the latest drops.
        </p>

        <div style={{ display: "grid", gap: "13px" }}>
          <Link
            href="/login"
            style={{
              display: "block",
              padding: "15px",
              background: "#fff",
              color: "#000",
              textDecoration: "none",
              fontWeight: 800,
              borderRadius: "6px",
            }}
          >
            LOG IN
          </Link>

          <Link
            href="/signup"
            style={{
              display: "block",
              padding: "15px",
              border: "1px solid #fff",
              color: "#fff",
              textDecoration: "none",
              fontWeight: 800,
              borderRadius: "6px",
            }}
          >
            SIGN UP
          </Link>

          <button
            type="button"
            onClick={continueAsGuest}
            style={{
              padding: "15px",
              background: "transparent",
              border: "1px solid #444",
              color: "#ccc",
              fontWeight: 700,
              borderRadius: "6px",
              cursor: "pointer",
            }}
          >
            CONTINUE AS GUEST
          </button>
        </div>

        <p
          style={{
            color: "#666",
            fontSize: "12px",
            marginTop: "22px",
          }}
        >
          Browse and shop without creating an account.
        </p>
      </div>
    </div>
  );
}
