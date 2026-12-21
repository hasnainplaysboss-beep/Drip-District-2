"use client";

import { useState } from "react";
import { MessageCircle, X, Send } from "lucide-react";

type Message = {
  role: "assistant" | "user";
  text: string;
};

export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      text: "Welcome to Drip Plugz AI. I'm here to help you find products, compare styles and get answers about delivery, returns and orders. What are you looking for?",
    },
  ]);
  const [busy, setBusy] = useState(false);

  async function send() {
    const q = input.trim();
    if (!q || busy) return;

    const history = messages.slice(-8).map((message) => ({
      role: message.role,
      content: message.text,
    }));

    setMessages((current) => [...current, { role: "user", text: q }]);
    setInput("");
    setBusy(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: q, history }),
      });
      const data = await response.json();

      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          text: data.reply || "Please contact our support team for further help.",
        },
      ]);
    } catch {
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          text: "Sorry, support is temporarily unavailable. Please use our Contact page.",
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        className="chat-launch"
        onClick={() => setOpen(!open)}
        aria-label="Open Drip Plugz AI"
      >
        <MessageCircle />
        <span>DRIP PLUGZ AI</span>
      </button>

      {open && (
        <aside className="chat-panel" aria-label="Drip Plugz AI chat">
          <header>
            <div>
              <b>DRIP PLUGZ AI</b>
              <small>AI shopping assistant</small>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Close chat">
              <X />
            </button>
          </header>

          <div className="chat-messages" aria-live="polite">
            {messages.map((message, index) => (
              <p className={message.role} key={index}>
                {message.text}
              </p>
            ))}
            {busy && <p className="assistant">Thinking…</p>}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void send();
            }}
          >
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask Drip Plugz AI..."
              aria-label="Message"
              maxLength={1200}
              disabled={busy}
            />
            <button disabled={busy || !input.trim()} aria-label="Send">
              <Send />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
