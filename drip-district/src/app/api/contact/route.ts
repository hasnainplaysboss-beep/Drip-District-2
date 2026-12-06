
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { name, phone, email, reason } = await request.json();

    if (
      typeof name !== "string" ||
      typeof phone !== "string" ||
      typeof email !== "string" ||
      typeof reason !== "string" ||
      !name.trim() ||
      !phone.trim() ||
      !reason.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      name.length > 100 ||
      phone.length > 30 ||
      email.length > 254 ||
      reason.length > 3000
    ) {
      return NextResponse.json(
        { error: "Please check your details and try again." },
        { status: 400 }
      );
    }

    const apiKey = process.env.RESEND_API_KEY;
    const fromEmail = process.env.CONTACT_FROM_EMAIL;

    if (!apiKey || !fromEmail) {
      return NextResponse.json(
        { error: "Email service is not configured yet." },
        { status: 503 }
      );
    }

    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: `Drip Plugz Contact <${fromEmail}>`,
        to: ["hasnain_x786@icloud.com"],
        reply_to: email.trim(),
        subject: `New website enquiry from ${name.trim()}`,
        text: [
          "NEW DRIP PLUGZ CONTACT FORM SUBMISSION",
          "",
          `Name: ${name.trim()}`,
          `Phone: ${phone.trim()}`,
          `Email: ${email.trim()}`,
          "",
          "Reason for contacting:",
          reason.trim(),
        ].join("\n"),
      }),
    });

    if (!emailResponse.ok) {
      console.error("Resend error:", await emailResponse.text());

      return NextResponse.json(
        { error: "Your message could not be sent. Please try again later." },
        { status: 502 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Contact form error:", error);

    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
