import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TSL Live Overlay",
  description: "Minecraft TSL server live stream overlay for OBS.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
