"use client";

import Link from "next/link";

export default function SignInForm() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "24px", background: "#f7f6f0" }}>
      <section style={{ width: "100%", maxWidth: "480px", padding: "36px", borderRadius: "18px", background: "#fffefa", boxShadow: "0 12px 40px rgba(23,44,43,0.08)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "30px" }}>
          <div style={{ width: "42px", height: "42px", display: "grid", placeItems: "center", borderRadius: "12px", background: "#1f6861", color: "white", fontSize: "24px", fontWeight: 600 }}>N</div>
          <span style={{ color: "#172c2b", fontSize: "25px", letterSpacing: "2px" }}>NOVARA</span>
        </div>

        <p style={{ display: "inline-block", margin: "0 0 16px", padding: "7px 11px", borderRadius: "999px", background: "#e8f1ed", color: "#1f6861", fontSize: "12px", fontWeight: 700, letterSpacing: "0.06em" }}>
          COMING SOON · INVITATION-ONLY PILOT ACCESS
        </p>
        <h1 style={{ color: "#172c2b", fontSize: "30px", lineHeight: 1.2, margin: "0 0 12px" }}>Member sign-in is being prepared</h1>
        <p style={{ color: "#536663", lineHeight: 1.65, margin: "0 0 18px" }}>
          Secure member access will open when the live NOVARA membership service has been connected and tested. Pilot access will be provided by invitation through an authorised congregation administrator.
        </p>
        <p style={{ color: "#536663", lineHeight: 1.65, margin: "0 0 26px" }}>
          There is no need to enter an email address or register here. You can explore the public demonstration using fictional sample information in the meantime.
        </p>

        <Link href="/" style={{ display: "block", boxSizing: "border-box", width: "100%", padding: "14px 18px", borderRadius: "9px", background: "#1f6861", color: "white", fontSize: "16px", fontWeight: 600, textAlign: "center", textDecoration: "none" }}>
          Back to the NOVARA demonstration →
        </Link>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", marginTop: "22px", fontSize: "14px" }}>
          <Link href="/guide" style={{ color: "#1f6861", fontWeight: 600 }}>Read the quick-start guide</Link>
          <Link href="/roadmap" style={{ color: "#1f6861", fontWeight: 600 }}>View the roadmap</Link>
        </div>
      </section>
    </main>
  );
}
