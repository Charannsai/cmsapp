import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GitCMS — Autonomous Git-Native CMS",
  description:
    "Connect your GitHub repository. We detect your frontend content architecture and generate a CMS automatically. Your frontend already has a CMS — we uncover it.",
  keywords: [
    "CMS",
    "GitHub",
    "content management",
    "headless CMS",
    "git-native",
    "automatic CMS",
    "React CMS",
    "Next.js CMS",
  ],
  openGraph: {
    title: "GitCMS — Autonomous Git-Native CMS",
    description:
      "Connect your GitHub repository. We detect your frontend content architecture and generate a CMS automatically.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
