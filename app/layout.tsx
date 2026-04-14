import type { Metadata } from "next";
import "./globals.css";
import { Outfit, Space_Grotesk } from "next/font/google";
import { cn } from "@/lib/utils";

const spaceGroteskHeading = Space_Grotesk({subsets:['latin'],variable:'--font-heading'});

const outfit = Outfit({subsets:['latin'],variable:'--font-sans'});

export const metadata: Metadata = {
  title: "Carthage Markets",
  description: "Prediction-market edge discovery"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={cn("font-sans", outfit.variable, spaceGroteskHeading.variable)}>
      <body>{children}</body>
    </html>
  );
}
