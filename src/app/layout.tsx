import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/ui/toast";

export const metadata: Metadata = {
  title: {
    default: "KasbonKu — Catatan Kasbon & Piutang UMKM",
    template: "%s · KasbonKu",
  },
  description:
    "Catat pelanggan, kasbon, pembayaran, dan invoice usaha Anda dalam satu tempat.",
  applicationName: "KasbonKu",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f766e",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body className="antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
