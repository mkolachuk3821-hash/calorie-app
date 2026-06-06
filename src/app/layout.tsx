import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { AppProvider } from "@/lib/app-context";
import "./globals.css";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "КБЖУ Трекер",
  description: "Підрахунок калорій і нутрієнтів",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="uk" className={`${inter.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `
          try {
            const t = localStorage.getItem('theme');
            if (t === 'dark') document.documentElement.classList.add('dark');
          } catch(e) {}
        ` }} />
      </head>
      <body className="min-h-full flex flex-col font-[var(--font-inter)]">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
