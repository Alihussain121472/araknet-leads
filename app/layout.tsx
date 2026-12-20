import type { Metadata } from "next";
import { Inter } from 'next/font/google';
import "./globals.css";

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL('https://araknet.tech'),
  title: "Araknet | Business Prospecting Workspace",
  description: "Search local businesses, review public details, organize your pipeline, and prepare personalized outreach drafts.",
  openGraph: {
    title: "Araknet — Business Prospecting Workspace",
    description: "Search local businesses, review prospects, and manage follow-up in one workspace.",
    images: ["/og-image.png"],
  },
  icons: {
    icon: "/favicon.svg",
  }
};

export const viewport = {
  themeColor: "#0A0F1E",
};

import { ThemeProvider } from "./theme-provider";
import { Footer } from "@/components/Footer";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body className="min-h-screen antialiased flex flex-col transition-colors duration-300">
        <ThemeProvider>
          <div className="flex-1 flex flex-col">
            {children}
          </div>
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  );
}
