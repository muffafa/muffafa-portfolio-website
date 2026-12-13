"use client";

import { usePathname } from "next/navigation";
import Header from "@/components/header";
import Footer from "@/components/footer";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import ThemeSwitch from "@/components/theme-switch";
import { Toaster } from "react-hot-toast";

export default function LayoutWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isRedirectPage = pathname === '/ai' || pathname.startsWith('/go/');

  if (isRedirectPage) {
    return (
      <>
        {children}
        <Analytics />
        <SpeedInsights />
        <Toaster position="top-right" />
        <ThemeSwitch />
      </>
    );
  }

  return (
    <div className="bg-gray-50 text-gray-950 relative pt-28 sm:pt-36 dark:bg-gray-900 dark:text-gray-50/90">
      <div className="bg-[#fbe2e3] absolute -top-24 -z-10 right-44 h-125 w-125 rounded-full blur-[10rem] sm:w-275 dark:bg-[#946263]"></div>
      <div className="bg-[#dbd7fb] absolute -top-4 -z-10 -left-140 h-125 w-200 rounded-full blur-[10rem] sm:w-275 md:-left-132 lg:-left-112 xl:-left-60 2xl:-left-20 dark:bg-[#676394]"></div>
      <Header />
      {children}
      <Footer />
      <Analytics />
      <SpeedInsights />
      <Toaster position="top-right" />
      <ThemeSwitch />
    </div>
  );
} 