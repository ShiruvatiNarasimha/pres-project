import type { Metadata, Viewport } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import "@fontsource/young-serif/400.css";
import "@fontsource-variable/figtree";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Saathi: mental health support chatbot", template: "%s | Saathi" },
  description:
    "Saathi is an AI-powered mental health support chatbot offering a listening ear, self-care guidance and helpline resources.",
};

export const viewport: Viewport = { themeColor: "#3D6B5C" };

const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const page = (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
  if (DEMO_MODE) return page;
  return (
    <ClerkProvider
      appearance={{
        variables: {
          colorPrimary: "#3D6B5C",
          fontFamily: "'Figtree Variable', system-ui, sans-serif",
          borderRadius: "10px",
        },
      }}
    >
      {page}
    </ClerkProvider>
  );
}
