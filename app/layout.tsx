import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/layout/AppShell";
import { getCategories } from "@/lib/content-registry";
import { specialSections } from "@/content/categories";

const inter = Inter({ variable: "--font-geist-sans", subsets: ["latin"] });
const jetbrainsMono = JetBrains_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "DevOps & SRE Engineering Journey",
  description:
    "A personal DevOps, Cloud, and SRE knowledge base for study, revision, troubleshooting, and interview prep.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const categories = getCategories();

  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable} dark h-full`}>
      <body className="min-h-full">
        <AppShell categories={categories} specialSections={specialSections}>
          {children}
        </AppShell>
      </body>
    </html>
  );
}
