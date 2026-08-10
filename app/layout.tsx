import type React from "react"
import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import "./globals.css"

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
})

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
})

export const metadata: Metadata = {
  title: "SIGNAL // open stream aggregator",
  description:
    "Browse open-source live TV, news, documentaries and scrape video links from any source. A media command center for free-to-air streams.",
  generator: "v0.app",
}

export const viewport: Viewport = {
  themeColor: "#111318",
  colorScheme: "dark",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} bg-background dark`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  )
}
