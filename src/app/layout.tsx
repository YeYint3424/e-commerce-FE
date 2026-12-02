import type { Metadata } from "next";
import { FeedbackProvider } from "@/components/feedback";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Shoply - Modern Everyday Essentials", template: "%s - Shoply" },
  description: "Discover thoughtfully sourced products across every category, delivered fast.",
};

// Applies the saved/OS theme before first paint to avoid a light->dark flash.
const themeScript = `(function(){try{var s=localStorage.getItem("theme");var d=window.matchMedia("(prefers-color-scheme: dark)").matches;if(s==="dark"||(!s&&d))document.documentElement.classList.add("dark");}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased dark:bg-black dark:text-neutral-100">
        <FeedbackProvider>{children}</FeedbackProvider>
      </body>
    </html>
  );
}
