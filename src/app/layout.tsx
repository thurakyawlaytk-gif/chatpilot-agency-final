import type { Metadata } from "next";
import "./globals.css";
import { PwaProvider } from "@/components/theme/pwa-provider";

export const metadata: Metadata = {
  title: "PilotHub by ChatPilot",
  description: "Myanmar Business AI Guide Platform",
  applicationName: "PilotHub by ChatPilot",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="ambient-bg">
        <PwaProvider />
        {children}
      </body>
    </html>
  );
}
