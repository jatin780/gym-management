import PwaInstaller from "@/components/PwaInstaller";
import "./globals.css";

export const metadata = {
  title: "IronPulse Fitness Club — Gym Management & QR Attendance",
  description:
    "Modern Gym Management System with Member Management, Workout & Diet Plans, and Dual QR Code Attendance.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "IronPulse",
  },
  icons: {
    icon: "/icons/icon-192x192.png",
    apple: "/icons/icon-192x192.png",
  },
};

export const viewport = {
  themeColor: "#f97316",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-950 text-slate-100 font-sans">
        {children}
        <PwaInstaller />
      </body>
    </html>
  );
}
