
"use client";

import { useState } from "react";

export default function ContactForm() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setMessage("");
    setSuccess(false);

    const form = e.currentTarget;
    const formData = new FormData(form);

    const details = {
      name: String(formData.get("name") || ""),
      phone: String(formData.get("phone") || ""),
      email: String(formData.get("email") || ""),
      reason: String(formData.get("reason") || ""),
    };

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(details),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Something went wrong.");
      }

      setSuccess(true);
      setMessage("Thank you! Your message has been sent successfully.");
      form.reset();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "We couldn't send your message. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        display: "grid",
        gap: "18px",
        textAlign: "left",
        marginTop: "35px",
      }}
    >
      <label>
        Full name
        <input
          name="name"
          type="text"
          placeholder="Enter your full name"
          required
          maxLength={100}
          autoComplete="name"
          style={inputStyle}
        />
      </label>

      <label>
        Phone number
        <input
          name="phone"
          type="tel"
          placeholder="Enter your phone number"
          required
          maxLength={30}
          autoComplete="tel"
          style={inputStyle}
        />
      </label>

      <label>
        Email address
        <input
          name="email"
          type="email"
          placeholder="Enter your email address"
          required
          maxLength={254}
          autoComplete="email"
          style={inputStyle}
        />
      </label>

      <label>
        Reason for contacting
        <textarea
          name="reason"
          placeholder="Tell us how we can help..."
          required
          maxLength={3000}
          rows={6}
          style={{ ...inputStyle, resize: "vertical" }}
        />
      </label>

      <button
        type="submit"
        disabled={loading}
        style={{
          padding: "16px",
          background: "#111",
          color: "#fff",
          border: "none",
          borderRadius: "6px",
          fontWeight: 800,
          cursor: loading ? "wait" : "pointer",
          opacity: loading ? 0.6 : 1,
        }}
      >
        {loading ? "SENDING..." : "SUBMIT"}
      </button>

      {message && (
        <p
          role="status"
          style={{
            color: success ? "green" : "red",
            textAlign: "center",
            fontWeight: 600,
          }}
        >
          {message}
        </p>
      )}
    </form>
  );
}

const inputStyle: React.CSSProperties = {
  display: "block",
  width: "100%",
  marginTop: "8px",
  padding: "15px",
  border: "1px solid #ccc",
  borderRadius: "6px",
  background: "transparent",
  color: "inherit",
  font: "inherit",
  boxSizing: "border-box",
};
