"use client";

import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function SignInForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const supabase = createSupabaseBrowserClient();

      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          shouldCreateUser: false,
        },
      });

      if (error) throw error;

      setMessage("If this email belongs to an invited NOVARA user, a sign-in link has been sent.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to request a sign-in link. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "24px", background: "#f7f6f0" }}>
      <section style={{ width: "100%", maxWidth: "440px", padding: "36px", borderRadius: "18px", background: "#fffefa", boxShadow: "0 12px 40px rgba(23,44,43,0.08)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "30px" }}>
          <div style={{ width: "42px", height: "42px", display: "grid", placeItems: "center", borderRadius: "12px", background: "#1f6861", color: "white", fontSize: "24px", fontWeight: 600 }}>N</div>
          <span style={{ color: "#172c2b", fontSize: "25px", letterSpacing: "2px" }}>NOVARA</span>
        </div>

        <h1 style={{ color: "#172c2b", fontSize: "30px", marginBottom: "10px" }}>Welcome back</h1>
        <p style={{ color: "#657674", lineHeight: 1.6, marginBottom: "26px" }}>
          Enter your invited email address. We’ll send you a secure sign-in link.
        </p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="email" style={{ display: "block", marginBottom: "8px", color: "#172c2b", fontWeight: 600 }}>Email address</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            style={{ boxSizing: "border-box", width: "100%", padding: "14px", border: "1px solid #d8dfda", borderRadius: "9px", fontSize: "16px", marginBottom: "18px" }}
          />

          <button
            type="submit"
            disabled={loading}
            style={{ width: "100%", padding: "14px", border: 0, borderRadius: "9px", background: loading ? "#657674" : "#1f6861", color: "white", fontSize: "16px", fontWeight: 600, cursor: loading ? "wait" : "pointer" }}
          >
            {loading ? "Sending…" : "Send sign-in link"}
          </button>
        </form>

        {message && (
          <p role="status" style={{ marginTop: "20px", color: "#174c48", lineHeight: 1.5 }}>
            {message}
          </p>
        )}

        <p style={{ marginTop: "28px", color: "#657674", fontSize: "13px", lineHeight: 1.5 }}>
          Access is by invitation. If you need access, contact your congregation administrator.
        </p>
      </section>
    </main>
  );
}
