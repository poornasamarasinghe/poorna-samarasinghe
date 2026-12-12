import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });

export const metadata: Metadata = {
  title: "Poorna Samarasinghe | Full-Stack Developer",
  description:
    "Portfolio of Poorna Samarasinghe — Computer Science undergraduate and full-stack developer building modern, user-focused web applications.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${outfit.variable} dark h-full antialiased bg-[#030712] text-white`}>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
