import "./globals.css";
import { ReactNode } from "react";
import Script from "next/script";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const metadata = {
  title: "NeighbourNest - Hotel & Vacation Stay Booking",
  description: "Discover, book, and review unique hotels, villas, and stays worldwide with NeighbourNest.",
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/logo-icon.png",
  },
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('neighbournest_theme');
    var systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var theme = saved ? saved : (systemDark ? 'dark' : 'light');
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
      document.documentElement.style.colorScheme = 'dark';
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.setAttribute('data-theme', 'light');
      document.documentElement.style.colorScheme = 'light';
    }
  } catch (e) {}

  // Suppress known Chromium DevTools Soft Navigation bug (Chromium Issue #555794190):
  // "Cannot read properties of undefined (reading 'startTime')" in injected et.reportAllChanges
  if (typeof window !== 'undefined') {
    window.addEventListener('error', function(e) {
      if (
        e &&
        e.message &&
        (e.message.indexOf("Cannot read properties of undefined (reading 'startTime')") !== -1 ||
         e.message.indexOf("reportAllChanges") !== -1)
      ) {
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        if (e.preventDefault) e.preventDefault();
        return true;
      }
    }, true);
  }
})();
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <Script
          id="theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: themeInitScript }}
        />
      </head>
      <body className="min-h-screen flex flex-col bg-white dark:bg-[#0F1115] text-slate-900 dark:text-[#F5F7FA] antialiased font-sans">
        <ThemeProvider>
          <AuthProvider>
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
