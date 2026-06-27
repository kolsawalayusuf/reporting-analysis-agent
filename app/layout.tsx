import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tea & Buns AI Reporting Command Center",
  description: "Private reporting foundation for Tea & Buns Cafe."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
