import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import {
  ClerkProvider,
  SignedIn,
  SignedOut,
  SignInButton,
  UserButton,
} from "@clerk/nextjs";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Inventory & Order Control",
  description: "Manage Gheller pedidos and track pending items",
};

const navigation = [
  { name: "Dashboard", href: "/", icon: "🏠" },
  { name: "Upload Note", href: "/notes/upload", icon: "📤" },
  { name: "Notes List", href: "/notes", icon: "📋" },
  { name: "Reports", href: "/reports", icon: "📊", disabled: true },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en">
        <body
          className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        >
          <div className="flex h-screen bg-gray-50">
          {/* Sidebar */}
          <aside className="w-64 bg-white border-r border-gray-200">
            <div className="flex flex-col h-full">
              {/* Logo/Title */}
              <div className="p-6 border-b border-gray-200">
                <Link href="/">
                  <h1 className="text-xl font-bold text-gray-900">
                    Order Control
                  </h1>
                  <p className="text-xs text-gray-500 mt-1">
                    Gheller Pedidos MVP
                  </p>
                </Link>
              </div>

              {/* Auth */}
              <div className="p-4 border-b border-gray-200">
                <SignedOut>
                  <div className="flex items-center gap-2">
                    <SignInButton />
                  </div>
                </SignedOut>
                <SignedIn>
                  <div className="flex items-center">
                    <UserButton />
                  </div>
                </SignedIn>
              </div>

              {/* Navigation */}
              <nav className="flex-1 p-4 space-y-1">
                {navigation.map((item) =>
                  item.disabled ? (
                    <div
                      key={item.name}
                      className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-gray-400 cursor-not-allowed bg-gray-50"
                    >
                      <span className="text-lg">{item.icon}</span>
                      {item.name}
                      <span className="ml-auto text-xs bg-gray-200 px-2 py-0.5 rounded">
                        V2
                      </span>
                    </div>
                  ) : (
                    <Link
                      key={item.name}
                      href={item.href}
                      className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-colors"
                    >
                      <span className="text-lg">{item.icon}</span>
                      {item.name}
                    </Link>
                  )
                )}
              </nav>

              {/* Footer */}
              <div className="p-4 border-t border-gray-200">
                <p className="text-xs text-gray-500 text-center">
                  V1.0 - Local MVP
                </p>
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-1 overflow-auto">
            {children}
          </main>
          </div>
        </body>
      </html>
    </ClerkProvider>
  );
}
