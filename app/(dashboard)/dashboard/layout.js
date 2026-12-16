import { fontVariables } from "@/app/fonts";
import SideNav from "@/components/dashboard/SideNav";
import { cookies, headers } from "next/headers";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import { MainProvider } from "@/Contexts/mainContext";
import {
  PREFERENCES_SCRIPT,
  readRequestPreferences,
} from "@/utils/preferences";
import { DashBoardProvider } from "@/Contexts/dashboard";
import "@/styles/globals.css";
import "@/styles/components/brand.css";
import "@/styles/dashboard/globals.css";
import Head from "@/components/dashboard/Head";
import Toolbar from "@/components/dashboard/Toolbar";
import { FormsCompsProvider } from "@/Contexts/forms";
import { NotificationProvider } from "@/Contexts/NotificationContext";
import { AuthProvider } from "@/Contexts/AuthContext";
import AdminGuard from "@/components/dashboard/AdminGuard";
import NotificationHolder from "@/components/settings/NotificationHolder";

export const metadata = {
  title: "M360 DashBoard",
  description: "",

  openGraph: {
    title: "M360 DashBoard",
    description: "",
    url: "https://www.m360travel.com/dashboard",
    siteName: "M360 DashBoard",
    images: [
      {
        url: "/brand/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "M360-logo",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  icons: {
    icon: "/brand/favicon-32.png",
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
        <script dangerouslySetInnerHTML={{ __html: PREFERENCES_SCRIPT }} />
      </head>
      <body>
        <AppRouterCacheProvider options={{ key: "mui" }}>
          <MainProvider
            initialLocale={locale}
            initialTheme={theme}
            initialScreenSize={screenSize}
          >
            <NotificationProvider>
              <AuthProvider>
                <DashBoardProvider>
                  <FormsCompsProvider>
                    <AdminGuard>
                      <div className="dashboard">
                        <SideNav />

                        <div className="dash-holder">
                          <Head />
                          <Toolbar />
                          {children}
                        </div>
                      </div>
                    </AdminGuard>
                    <NotificationHolder />
                  </FormsCompsProvider>
                </DashBoardProvider>
              </AuthProvider>
            </NotificationProvider>
          </MainProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
