import "./globals.css";
import ClientWrapper from "@/components/ClientWrapper";
import { Toaster } from "react-hot-toast";
import InstallButton from "@/components/InstallButton";
import type { Metadata } from "next";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.tribe-app.app"),

  title: {
    default: "Tribe | Find Your Tribe",
    template: "%s | Tribe",
  },

  description:
    "Find your tribe. Connect with people, discover shared interests, join conversations, watch reels, enjoy sports and challenges, and build meaningful relationships.",

  applicationName: "Tribe",

  manifest: "/manifest.json",

  verification: {
    google: "Z0vn2-XyN-Tn3RM6cJTq8Mezl1xD3SrUXy6KOu7MOzY",
  },

  alternates: {
    canonical: "https://www.tribe-app.app",
  },

  openGraph: {
    title: "Tribe | Find Your Tribe",

    description:
      "Discover people, connect through shared interests, enjoy sports, challenges, messaging and creator experiences on Tribe.",

    url: "https://www.tribe-app.app",

    siteName: "Tribe",

    locale: "en_NG",

    type: "website",

    images: [
      {
        url: "/advert_PWAFacebook.png",
        width: 1200,
        height: 1200,
        alt: "Tribe - Find Your Tribe",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",

    title: "Tribe | Find Your Tribe",

    description:
      "Find your tribe, connect with people and discover new experiences.",

    images: ["/advert_PWAFacebook.png"],
  },

  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="bg-gray-50 dark:bg-gray-950 scroll-smooth" suppressHydrationWarning>
      <body className="antialiased font-sans min-h-screen">
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              zIndex: 99999,
            },
          }}
        />

        <ClientWrapper>
          {children}
        </ClientWrapper>
  
        <InstallButton />

        {/*}<script src="https://cdn.jsdelivr.net/npm/eruda"></script>
        <script dangerouslySetInnerHTML={{ __html: "eruda.init();" }} />*/}

      </body>
    </html>
  );
}