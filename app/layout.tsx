import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LLM Cost Optimizer: see what your AI bill should be",
  description: "Describe your LLM workload and see cheaper models, caching and batch savings, with sources for every price.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
