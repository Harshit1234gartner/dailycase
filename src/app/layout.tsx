import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";
import Providers from "@/components/Providers";
import Nav from "@/components/Nav";

const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans" });
const display = Space_Grotesk({ subsets: ["latin"], variable: "--font-display" });

export const metadata: Metadata = {
  title: "DailyCase — Daily guesstimate & case practice",
  description: "One AI-graded guesstimate or case study a day for IIT students.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${sans.variable} ${display.variable} relative min-h-screen overflow-x-hidden font-sans antialiased`}>
        <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
          <div className="absolute left-[-10%] top-[-10%] h-80 w-80 rounded-full bg-brand-600/30 blur-3xl animate-blob" />
          <div className="absolute right-[-5%] top-1/4 h-72 w-72 rounded-full bg-accent-pink/25 blur-3xl animate-blob [animation-delay:3s]" />
          <div className="absolute bottom-[-10%] left-1/3 h-72 w-72 rounded-full bg-accent-cyan/20 blur-3xl animate-blob [animation-delay:6s]" />
        </div>
        <Providers>
          <Nav />
          <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
