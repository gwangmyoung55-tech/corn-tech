import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "공구 관리 프로그램",
  description: "판매·재고·수입 통합 관리",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "공구관리" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1e40af" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
