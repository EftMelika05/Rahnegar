import type { Metadata } from "next";
import { Vazirmatn } from "next/font/google";
import "./globals.css";
import AppProviders from "@/providers/app-providers";

const vazir = Vazirmatn({ subsets: ["arabic", "latin"], variable: "--font-vazir" });

export const metadata: Metadata = { title: "گشتا", description: "تجربه‌های گردشگری کرمان" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" className={vazir.variable}>
      <body className="font-sans bg-white text-gray-900 antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}