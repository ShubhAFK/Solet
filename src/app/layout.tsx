import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://soletai.netlify.app"),
  title: "SOLET — AI Decision Assistant",
  description:
    "Stuck between two hard choices? SOLET compares them, scores the trade-offs, and shows the biggest blind spot before you decide.",
  keywords: [
    "decision assistant",
    "AI decision helper",
    "compare options",
    "reasoning frameworks",
    "trade-off analysis",
  ],
  openGraph: {
    title: "SOLET — Reason Beyond Intuition",
    description:
      "Compare tough choices, score trade-offs across 5 reasoning frameworks, and surface the best case against your pick before you decide.",
    url: "https://soletai.netlify.app",
    siteName: "SOLET",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "SOLET — Reason Beyond Intuition",
    description:
      "Compare tough choices, score trade-offs, and see the best case against your pick before you decide.",
  },
};

export const viewport: Viewport = {
  themeColor: "#050608",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
