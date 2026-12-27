import { LiveChat } from "../components/live-chat";
import { MobileDock } from "../components/mobile-dock";
import { PageLoader } from "../components/page-loader";
import { ScrollReveal } from "../components/scroll-reveal";
import { Header } from "../components/shell";
import { BotanicalBackdrop } from "../components/botanical-backdrop";
import { SignInProvider } from "../components/sign-in-dialog";
import { ThemeProvider } from "../shared/theme";
import { themeInit } from "../shared/theme-init";
import "@fontsource/instrument-sans/latin-400.css";
import "@fontsource/instrument-sans/latin-500.css";
import "@fontsource/instrument-sans/latin-600.css";
import "@fontsource/instrument-sans/latin-700.css";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/noto-sans-tamil/400.css";
import "@fontsource/noto-sans-tamil/600.css";
import type { Metadata, Viewport } from "next";
import { defaultShareImage, siteName, siteUrl } from "../lib/site";
import { SavedProvider } from "../components/saved";
import { CommerceProvider } from "../components/commerce";
import { LanguageProvider, languageInit } from "../shared/i18n";
import { VisitorTracking } from "../components/visitor-tracking";
import { InstallApp } from "../components/install-app";
import "./globals.css";
import "./commerce.css";
import "./operations.css";
import "./growth.css";
import "./experience.css";
import "../shared/theme.css";
import "./polish.css";
import "../shared/refinement.css";
import "./header.css";
import "../shared/controls.css";
import "./hero-banner.css";
import "./contemporary.css";
import "./shopping-experience.css";
import "./product-cards.css";
import "./delivery-dialog.css";
import "./brand-theme.css";
import "./catalog-workspace.css";
import "./botanical-backdrop.css";
import "./auth-dialog.css";
import "./product-rail.css";
import "./header-location.css";
import "./mobile.css";
import "./mobile-search.css";
import "./responsive-brand.css";
import "./departments.css";
import "./variety-experience.css";
import "./family-experience.css";
import "./variety-range.css";
import "./variety-lenses.css";
import "./discovery.css";
import "./mobile-app.css";
import "./header-modern.css";
import "./dialogs.css";
import "./department-circles.css";
import "./delivery-modern.css";
import "./rail-compact.css";
import "./product-page.css";
import "./scan.css";
import "../shared/seasons.css";
import "./season-theme.css";
import { SeasonFall, SeasonProvider } from "../components/season";
import { getTheme } from "../lib/api";
const siteDescription = "Explore fresh produce, groceries, health, beauty and home essentials at Dharmik Foods. Browse departments and find products for your everyday.";
// Defaults for every page; pages override title, description, canonical and share image.
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Dharmik Foods | Groceries, Health & Beauty",
  description: siteDescription,
  applicationName: siteName,
  openGraph: { type: "website", siteName, locale: "en_IN", images: [defaultShareImage] },
  twitter: { card: "summary_large_image", images: [defaultShareImage.url] },
  formatDetection: { telephone: false },
  icons: { icon: [{ url: "/icons/favicon-48.png", sizes: "48x48", type: "image/png" }, { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }], apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Dharmik", statusBarStyle: "default" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f8f8f0" };
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { const season = await getTheme(); return <html lang="en" data-theme="light" data-season={season === "default" ? undefined : season} suppressHydrationWarning><head><script id="theme-init" dangerouslySetInnerHTML={{__html:themeInit}}/><script id="language-init" dangerouslySetInnerHTML={{__html:languageInit}}/></head><body><LanguageProvider><ThemeProvider><SeasonProvider initial={season}><SavedProvider><CommerceProvider><SignInProvider><BotanicalBackdrop/><Header/><PageLoader/>{children}<MobileDock/><ScrollReveal/><SeasonFall/></SignInProvider></CommerceProvider></SavedProvider></SeasonProvider></ThemeProvider></LanguageProvider><LiveChat/><InstallApp/><VisitorTracking/></body></html>; }
