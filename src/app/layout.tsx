import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mintframe — Finance Visual Framework Studio",
  description: "Turn personal finance scripts into clear, customizable diagrams for creators.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
