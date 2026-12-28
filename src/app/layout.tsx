import type { Metadata, Viewport } from "next";
import { SyncStarter } from "@/components/account/sync-starter";
import { SiteNav } from "@/components/layout/site-nav";
import { StorageNotice } from "@/components/layout/storage-notice";
import { anek, anekDevanagari } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Evolve", template: "%s | Evolve" },
  description:
    "Training, food and recovery planned as one system. Every number says how sure it is, and every recommendation links to its source.",
  applicationName: "Evolve",
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#fbf8f0",
  colorScheme: "light",
};

/*
  Runs before first paint. People who have finished the baseline do not see the introduction again,
  and it never flashes on their screen.
*/
const RETURNING = `try{var s=JSON.parse(localStorage.getItem("evolve.state.v1"));if(s&&s.baselineDone)document.documentElement.dataset.returning=""}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${anek.variable} ${anekDevanagari.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: RETURNING }} />
      </head>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <div className="lg:flex">
          <SiteNav />
          <div className="min-w-0 flex-1">
            <main id="main" tabIndex={-1} className="mx-auto max-w-[72rem] px-5 pt-8 pb-28 outline-none sm:px-8 lg:px-12 lg:pt-12 lg:pb-20">
              <StorageNotice />
              <SyncStarter />
              {children}
            </main>
          </div>
        </div>
      </body>
    </html>
  );
}
