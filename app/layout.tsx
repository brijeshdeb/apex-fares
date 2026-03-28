import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { ThemeProvider } from "next-themes";
import "./globals.css";

// Clerk is optional — only wrap with ClerkProvider when key is configured
const hasClerk = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { ClerkProvider } = hasClerk ? require("@clerk/nextjs") : { ClerkProvider: null };

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "ApexFares — Premium Flight Deals",
    template: "%s | ApexFares",
  },
  description:
    "Discover premium flight deals in First and Business class. Real-time pricing, deal scoring, and price alerts for the savvy traveller.",
  keywords: [
    "business class flights",
    "first class deals",
    "premium economy",
    "flight deals",
    "cheap business class",
  ],
  authors: [{ name: "ApexFares" }],
  creator: "ApexFares",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
  ),
  openGraph: {
    type: "website",
    siteName: "ApexFares",
    title: "ApexFares — Premium Flight Deals",
    description: "Discover premium flight deals in First and Business class.",
  },
  twitter: {
    card: "summary_large_image",
    title: "ApexFares — Premium Flight Deals",
    description: "Discover premium flight deals in First and Business class.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#050d1f" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const content = (
    <html lang="en" suppressHydrationWarning className={inter.variable}>
      <body className="min-h-screen font-sans antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );

  return ClerkProvider ? <ClerkProvider>{content}</ClerkProvider> : content;
}
