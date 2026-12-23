import type { Metadata } from "next";
import type { RootLayoutProps } from "./layout.types";

export const metadata: Metadata = {
  title: "Feast Planner",
};

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
