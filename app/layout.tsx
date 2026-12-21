import type { Metadata } from "next";
import "./globals.css";
import { Suspense } from "react";
import { RoleProvider } from "@/components/RoleProvider";
import { VisitTracker } from "@/components/VisitTracker";

export const metadata: Metadata = {
  title: "Tender Management – Prototype",
  description: "Clickable prototype: Readiness Library, AI tender bot and Tender Management Database",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <RoleProvider>{children}</RoleProvider>
        <Suspense fallback={null}><VisitTracker /></Suspense>
      </body>
    </html>
  );
}
