import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { APPEARANCE_BOOT_SCRIPT } from "@/core/appearance";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Shop OS",
    template: "%s · Shop OS",
  },
  description:
    "Recipes, procedures, inventory, ordering and planning for your coffee shop, in one place.",
  // Lets staff add it to the iPad or phone home screen and open it full screen.
  appleWebApp: { capable: true, title: "Shop OS", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#3e261c",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        {/* Applies the person's colour theme and text size before anything is drawn.
            It sits in <body>, not <head>, because browser extensions inject their own
            scripts into <head> and React would mistake one for this. */}
        <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: APPEARANCE_BOOT_SCRIPT }} />
        {process.env.SHOP_COPY === "fresh" && (
          // `npm run dev:fresh`: an empty copy for trying the app as a new shop.
          <div className="bg-sky-100 px-4 py-1 text-center text-xs text-sky-950 lg:pl-64 print:hidden">
            Fresh copy: separate empty database. Your demo data is untouched on localhost:3000.
          </div>
        )}
        {children}
      </body>
    </html>
  );
}
