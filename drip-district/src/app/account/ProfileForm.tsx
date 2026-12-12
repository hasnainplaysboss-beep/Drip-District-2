
"use client";

import { useState, type FormEvent } from "react";

type Profile = {
  name: string | null;
  email: string;
  phone: string | null;
  address1: string | null;
  address2: string | null;
  city: string | null;
  county: string | null;
  postcode: string | null;
  country: string | null;
};

export default function ProfileForm({
  profile,
}: {
  profile: Profile;
}) {
  const [details, setDetails] = useState({
    name: profile.name ?? "",
    phone: profile.phone ?? "",
    address1: profile.address1 ?? "",
    address2: profile.address2 ?? "",
    city: profile.city ?? "",
    county: profile.county ?? "",
    postcode: profile.postcode ?? "",
    country: profile.country ?? "",
  });

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  function updateField(field: keyof typeof details, value: string) {
    setDetails((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError(false);

    try {
      const response = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(details),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to save your details.");
      }

      setMessage("Your account details have been saved.");
    } catch (err) {
      setError(true);
      setMessage(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  const inputStyle = {
    width: "100%",
    padding: "12px",
    marginTop: "7px",
    marginBottom: "16px",
    background: "#111",
    color: "#fff",
    border: "1px solid #444",
    borderRadius: "6px",
    fontSize: "15px",
  };

  const fields: {
    key: keyof typeof details;
    label: string;
  }[] = [
    { key: "name", label: "Full name" },
    { key: "phone", label: "Phone number" },
    { key: "address1", label: "Address line 1" },
    { key: "address2", label: "Address line 2 (optional)" },
    { key: "city", label: "Town / City" },
    { key: "county", label: "County" },
    { key: "postcode", label: "Postcode" },
    { key: "country", label: "Country" },
  ];

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: "550px" }}>
      <div style={{ marginBottom: "18px" }}>
        <label>Email address</label>
        <input
          value={profile.email}
          readOnly
          style={{ ...inputStyle, opacity: 0.65 }}
        />
      </div>

      {fields.map((field) => (
        <div key={field.key}>
          <label htmlFor={field.key}>{field.label}</label>
          <input
            id={field.key}
            type="text"
            value={details[field.key]}
            onChange={(event) =>
              updateField(field.key, event.target.value)
            }
            style={inputStyle}
          />
        </div>
      ))}

      {message && (
        <p
          role="status"
          style={{
            color: error ? "#ff7777" : "#8bd49b",
            marginBottom: "15px",
          }}
        >
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="outline-button"
      >
        {saving ? "SAVING..." : "SAVE ACCOUNT DETAILS"}
      </button>
    </form>
  );
}
