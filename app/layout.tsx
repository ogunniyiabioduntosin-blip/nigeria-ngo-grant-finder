import type { Metadata } from "next";
import "./globals.css";
import SharedDocumentLibrary from "../components/shared-document-library";
export const metadata: Metadata = { title: "NGO Grant Finder | Nigeria & Africa", description: "Find verified funding opportunities for Nigerian and African nonprofit organisations." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}<SharedDocumentLibrary /></body></html>; }
