import type { Metadata, Viewport } from "next";
import { Bangers, DM_Sans, DM_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers/Providers";
import { ToastViewport } from "@/components/ui/Toast";
import { InstallAppBanner } from "@/components/pwa/InstallAppBanner";

const bangers = Bangers({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-bangers",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const dmMono = DM_Mono({
  weight: ["400", "500"],
  subsets: ["latin"],
  variable: "--font-dm-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "KraveMap — Discover Dishes, Not Just Restaurants",
    template: "%s | KraveMap",
  },
  description:
    "Find what's worth craving in any town, from people who've eaten there. Community-driven dish discovery across India.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-192.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "KraveMap",
  },
  openGraph: {
    title: "KraveMap — Discover Dishes, Not Just Restaurants",
    description:
      "Community-driven dish discovery across India — from restaurants to street carts and tea shops.",
    siteName: "KraveMap",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#EDF0EA" },
    { media: "(prefers-color-scheme: dark)", color: "#0F0F12" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${bangers.variable} ${dmSans.variable} ${dmMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="light dark" />
      </head>
      <body>
        <Providers>
          {children}
          <InstallAppBanner />
          <ToastViewport />
        </Providers>
      </body>
    </html>
  );
}
