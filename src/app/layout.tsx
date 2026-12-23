import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NOVARA | Congregation Connect",
  description: "A welcoming digital home for church communities."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
