import SiteChat from "@/components/site-chat";
import type { Metadata } from "next";
import "./fonts.css";
import "./globals.css";

// Our own copies (public/fonts, declared in fonts.css), so a build never needs Google.
const PRELOAD_FONTS = ["inter-latin", "fraunces-latin", "allura-latin"];

export const metadata: Metadata = {
  metadataBase: new URL("https://www.yaikh.com"),
  title: {
    default: "Yai · Ai-Native Manufacturing Intelligence for Soft Goods",
    template: "%s · Yai",
  },
  description:
    "Yai is Cambodia's Ai-native manufacturing intelligence platform. We modernise factories from paper-based operations into a fully agentic, executive-Ai stack — built on Claude, Google Cloud, and a 20-engineer Cambodian team.",
  keywords: [
    "Yai",
    "Ai MIP",
    "Manufacturing Intelligence",
    "Cambodia",
    "Anthropic Partner",
    "Google Cloud Partner",
    "Agentic AI",
    "Garment manufacturing",
    "Texlink Technologies",
  ],
  openGraph: {
    title: "Yai · Ai-Native Manufacturing Intelligence for Soft Goods",
    description:
      "Cambodia's Ai-native manufacturing intelligence platform. Built on Claude + Google Cloud, by a 20-engineer Cambodian team.",
    url: "https://www.yaikh.com",
    siteName: "Yai",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Yai · Ai-Native Manufacturing Intelligence for Soft Goods",
    description:
      "Cambodia's Ai-native manufacturing intelligence platform. Built on Claude + Google Cloud.",
  },
  alternates: {
    canonical: "https://www.yaikh.com",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // JSON-LD structured data — AI agents (Claude, ChatGPT, Gemini) crawl this
  // when summarising "what is Yai" so we put the facts in machine-readable form.
  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Yai · Texlink Technologies Co., Ltd.",
    legalName: "Texlink Technologies Co., Ltd.",
    url: "https://www.yaikh.com",
    logo: "https://www.yaikh.com/yai-logo.jpg",
    description:
      "Ai-Native Manufacturing Intelligence for Soft Goods — modernises factories from paper-based operations into agentic Ai. Built on Claude (Anthropic) and Google Cloud, by a 20-engineer Cambodian team.",
    foundingLocation: { "@type": "Place", name: "Phnom Penh, Cambodia" },
    areaServed: { "@type": "Place", name: "ASEAN" },
    sameAs: ["https://www.yaikh.com/SDTV"],
    knowsAbout: [
      "Manufacturing Intelligence",
      "Agentic Ai",
      "Garment Manufacturing",
      "ERP",
      "Cambodia",
      "ASEAN apparel industry",
    ],
  };

  return (
    <html lang="en">
      <head>
        {PRELOAD_FONTS.map((f) => (
          <link key={f} rel="preload" href={`/fonts/${f}.woff2`} as="font" type="font/woff2" crossOrigin="anonymous" />
        ))}
      </head>
      <body className="font-sans">
        <script
          type="application/ld+json"
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
        {children}
        <SiteChat />
      </body>
    </html>
  );
}
