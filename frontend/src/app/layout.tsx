import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Link from "next/link";
import { Kanban } from "lucide-react";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Trello Board - Assessment",
  description: "A premium, modular Project Management Application built with Next.js, React, Prisma, SQLite, and Vanilla CSS.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <header className="navbar">
          <div className="container navbar-container">
            <Link href="/" className="logo-link">
              <Kanban className="logo-icon" size={24} />
              <span>Agile Board</span>
            </Link>
            <nav className="nav-links">
              <Link href="/" className="btn btn-secondary">
                Dashboard
              </Link>
            </nav>
          </div>
        </header>
        <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          {children}
        </main>
      </body>
    </html>
  );
}
