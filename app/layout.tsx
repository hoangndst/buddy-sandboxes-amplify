import type { Metadata } from "next"
import { Geist_Mono, Inter } from "next/font/google"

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
    ],
    apple: "/assets/buddy-favicon-180.png",
  },
}

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" })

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
        fontMono.variable,
        "font-sans",
        inter.variable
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
