import type { Metadata } from "next";
import "./globals.css";
import { RoleProvider } from "@/components/RoleProvider";

export const metadata: Metadata = {
  title: "Tender Management – Prototype",
  description: "Clickable prototype: Readiness Library, AI tender bot and Tender Management Database",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <RoleProvider>{children}</RoleProvider>
      </body>
    </html>
  );
}
