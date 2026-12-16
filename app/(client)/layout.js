import { fontVariables } from "@/app/fonts";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PreFooterCTA from "@/components/PreFooterCTA";
import MotionFX from "@/components/brand/MotionFX";
import { cookies, headers } from "next/headers";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import { MainProvider } from "@/Contexts/mainContext";
import {
  PREFERENCES_SCRIPT,
  readRequestPreferences,
} from "@/utils/preferences";
import "@/styles/globals.css";
import "@/styles/components/brand.css";
import { AuthProvider } from "@/Contexts/AuthContext";
import { CartProvider } from "@/Contexts/CartContext";
import { FavouritesProvider } from "@/Contexts/FavouritesContext";
import { NotificationProvider } from "@/Contexts/NotificationContext";
import NotificationHolder from "@/components/settings/NotificationHolder";
import GoldDust from "@/components/GoldDust";
import ScrollToTop from "@/components/ScrollToTop";
import CreditsWidget from "@/components/CreditsWidget";

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fff8f2" },
    { media: "(prefers-color-scheme: dark)", color: "#140b08" },
  ],
};

export const metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://www.m360travel.com",
  ),
  title: {
    default: "M360 - Explore Egypt | Places, Culture, Events & Marketplace",
    template: "%s | M360",
  },
  description:
    "M360 is your ultimate interactive platform to explore Egypt. Discover historic places, vibrant nightlife, authentic marketplace products, upcoming events, and cultural games.",

  alternates: {
    canonical: "/",
  },

  openGraph: {
    title: "M360 - Explore Egypt | Places, Culture, Events & Marketplace",
    description:
      "Explore hidden gems, exciting night spots, authentic crafts, and real Egyptian culture with M360. Your journey starts here — fun, local, and unforgettable.",
    url: "https://www.m360travel.com",
    siteName: "M360",
    images: [
      {
        url: "/brand/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "M360 - Explore Egypt",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "M360 - Explore Egypt | Places, Culture, Events & Marketplace",
    description:
      "Explore hidden gems, exciting night spots, authentic crafts, and real Egyptian culture with M360.",
    images: ["/brand/og-image.jpg"],
  },
  icons: {
    icon: [
      { url: "/brand/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/brand/favicon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/brand/favicon-32.png",
    apple: "/brand/favicon-180.png",
  },
};

export default async function RootLayout({ children }) {
  // language, theme and screen size from the request, so the server renders
  // the page exactly as the visitor will see it (utils/preferences.js)
  const { locale, theme, screenSize } = readRequestPreferences(
    await cookies(),
    await headers(),
  );
  return (
    <html
      lang={locale}
      dir={locale === "AR" ? "rtl" : "ltr"}
      data-theme={theme}
      className={fontVariables}
      suppressHydrationWarning
    >
      <head>
        {/* one-time move of older saved preferences into cookies */}
        <script dangerouslySetInnerHTML={{ __html: PREFERENCES_SCRIPT }} />
      </head>
      <body>
        <ScrollToTop />
        <MotionFX />
        <GoldDust />
        <AppRouterCacheProvider options={{ key: "mui" }}>
          <MainProvider
            initialLocale={locale}
            initialTheme={theme}
            initialScreenSize={screenSize}
          >
            <NotificationProvider>
              <AuthProvider>
                <CartProvider>
                  <FavouritesProvider>
                    <Header />
                    <main id="main-content">{children}</main>
                    <PreFooterCTA />
                    <Footer />
                    <CreditsWidget />
                    <NotificationHolder />
                  </FavouritesProvider>
                </CartProvider>
              </AuthProvider>
            </NotificationProvider>
          </MainProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
