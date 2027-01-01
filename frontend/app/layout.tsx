import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Dela_Gothic_One } from "next/font/google";
import "./globals.css";
import Sidebar from "./_components/Sidebar";
import RightRail from "./_components/RightRail";
import BottomNav from "./_components/BottomNav";
import MatchListener from "./_components/MatchListener";
import MobileViewport from "./_components/MobileViewport";
import Navbar from "./_components/Navbar";
import Providers from "./providers";
import Z4chatWatcher from "./_components/Z4chatWatcher";
import ImmersiveSwitch from "./_components/ImmersiveSwitch";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/next";


const body = Be_Vietnam_Pro({ subsets: ["latin", "vietnamese"], weight: ["400", "500", "600", "700"], variable: "--font-body" });
/** The Z4rum wordmark only. */
const loud = Dela_Gothic_One({ subsets: ["latin", "vietnamese"], weight: "400", variable: "--font-loud" });

export const metadata: Metadata = {
  applicationName: "Z4rum",
  appleWebApp: {
    capable: true,
    title: "Z4rum",
    statusBarStyle: "default",
  },
  title: "Z4rum",
  description: "Z4rum Social App",
  icons: {
    icon: [
      { url: "/icon.png", type: "image/png", sizes: "500x500" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#101010",
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${body.variable} ${loud.variable}`}>
      <body className="antialiased">
        <Providers>
          <Z4chatWatcher />
          <MatchListener />
          <MobileViewport />
          <ImmersiveSwitch
            page={children}
            shell={
              <div className="min-h-screen bg-ink font-sans text-fg app-shell">
                <Navbar />
                <div className="max-w-[1160px] mx-auto grid grid-cols-1 md:grid-cols-[220px_minmax(0,1fr)] lg:grid-cols-[220px_minmax(0,1fr)_280px]">
                  <div className="hidden md:block"><Sidebar /></div>

                  <main id="main-content" className="min-h-screen w-full min-w-0 border-line md:border-x">
                    {children}
                  </main>
                  <RightRail />
                </div>
                <BottomNav />
              </div>
            }
          />
        </Providers>
        <SpeedInsights />
        <Analytics />
      </body>
    </html>
  );
}
