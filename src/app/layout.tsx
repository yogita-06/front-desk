import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "HomeServe AI — 24/7 AI Front Desk & Appointment Automation Platform",
  description:
    "Capture every lead, automate appointment scheduling, and deliver exceptional customer experiences 24/7 for HVAC, plumbing, electrical, cleaning, and appointment-based businesses.",
  keywords: [
    "AI Receptionist",
    "Home Service Automation",
    "AI Front Desk",
    "Appointment Scheduling",
    "HVAC AI",
    "Plumbing Lead Capture",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-background text-foreground selection:bg-blue-500/30">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
