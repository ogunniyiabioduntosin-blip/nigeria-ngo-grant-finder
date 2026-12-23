import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "NGO Grant Finder | Nigeria & Africa", description: "Find verified funding opportunities for Nigerian and African nonprofit organisations." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
