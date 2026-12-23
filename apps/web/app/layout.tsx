import type { Metadata } from "next";
import type { RootLayoutProps } from "./layout.types";

import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Feast Planner", template: "%s · Feast Planner" },
};

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
