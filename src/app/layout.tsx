import type { Metadata } from "next";
import { MotionProvider } from "@/components/MotionProvider";
import { ToastProvider } from "@/components/ToastProvider";
import "./globals.css";

const SITE_TITLE = "EUI Campus Hub — Egypt University of Informatics";
const SITE_DESCRIPTION =
  "Explore upcoming workshops, seminars, clubs, and student services at Egypt University of Informatics (Knowledge City).";

export const metadata: Metadata = {
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    type: "website",
    siteName: "EUI Campus Hub",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#040814] text-slate-50 font-sans selection:bg-cyan-500/30 selection:text-cyan-100">
        <MotionProvider>
          <ToastProvider>{children}</ToastProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
