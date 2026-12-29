import type { Metadata } from "next"
import { Geist, Geist_Mono, Inter } from "next/font/google"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/toast"
import { TooltipProvider } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: { default: "Buddy Sandboxes", template: "%s | Buddy Sandboxes" },
  description: "Operate isolated agent sandboxes.",
  icons: {
    icon: [
      { url: "/assets/buddy-favicon.svg", type: "image/svg+xml" },
      {
        url: "/assets/buddy-favicon-32.png",
        type: "image/png",
        sizes: "32x32",
      },
      {
        url: "/assets/buddy-favicon-512.png",
        type: "image/png",
        sizes: "512x512",
      },
      { url: "/assets/buddy-favicon.ico", type: "image/x-icon" },
    ],
    shortcut: "/assets/buddy-favicon.ico",
    apple: "/assets/buddy-favicon-180.png",
  },
}

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" })

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "min-h-full",
        "antialiased",
        inter.variable,
        geist.variable,
        fontMono.variable,
        "font-sans"
      )}
    >
      <body className="flex min-h-full flex-col" suppressHydrationWarning>
        <ThemeProvider>
          <TooltipProvider>
            {children}
            <Toaster />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
