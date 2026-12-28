"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { cx } from "@/components/ui/cx";
import { isCurrent, NAV_GROUPS, TAB_HREFS } from "./nav-items";
import { Wordmark } from "./wordmark";

const ICONS: Record<string, React.ReactNode> = {
  "/": (
    <>
      <path d="M2 15h20" />
      <path d="M4 19c3-1 4-9 8-12 4 3 5 11 8 12" />
    </>
  ),
  "/training": <path d="M7 7v10M4 9v6M17 7v10M20 9v6M7 12h10" />,
  "/nutrition": (
    <>
      <path d="M3 11h18a9 9 0 0 1-18 0Z" />
      <path d="M9 7c0-2 2-2 2-4M14 7c0-2 2-2 2-4" />
    </>
  ),
  "/body": <path d="M12 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM5 9.500c4 1 10 1 14 0M12 10v5M12 15l-3 6M12 15l3 6" />,
  more: <path d="M4 7h16M4 12h16M4 17h16" />,
};

function Icon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.700" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

export function SiteNav() {
  const pathname = usePathname();
  const sheet = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    sheet.current?.close();
  }, [pathname]);

  const all = NAV_GROUPS.flat();
  const tabs = TAB_HREFS.map((href) => all.find((item) => item.href === href)!);
  const inMore = !tabs.some((tab) => isCurrent(pathname, tab.href));

  // The landing page has its own header.
  if (pathname === "/welcome") return null;
  return (
    <>
      {/* Desktop rail */}
      <header className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col overflow-y-auto border-r border-line py-8 pr-4 pl-7 lg:flex">
        <Wordmark />
        <nav aria-label="Main" className="mt-10">
          {NAV_GROUPS.map((group, i) => (
            <ul key={i} className={cx(i > 0 && "mt-4 border-t border-line pt-4")}>
              {group.map((item) => {
                const current = isCurrent(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={current ? "page" : undefined}
                      className={cx(
                        "relative flex min-h-10 items-center rounded-sm pl-4 transition-colors",
                        current ? "font-semibold text-forest" : "text-ink-soft hover:text-ink",
                      )}
                    >
                      {current && <span className="absolute left-0 size-2 rounded-full bg-forest" aria-hidden="true" />}
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          ))}
        </nav>
      </header>

      {/* Phone and tablet top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-ivory px-5 lg:hidden">
        <Wordmark />
        <Link href="/profile" className="link min-h-10 py-2 text-sm">
          Profile
        </Link>
      </header>

      {/* Phone and tablet tab bar */}
      <nav aria-label="Main" className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="mx-auto grid max-w-xl grid-cols-5">
          {tabs.map((item) => {
            const current = isCurrent(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={current ? "page" : undefined}
                  className={cx("flex min-h-15 flex-col items-center justify-center gap-0.5 text-xs", current ? "font-semibold text-forest" : "text-ink-soft")}
                >
                  <Icon name={item.href} />
                  {item.short ?? item.label}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => sheet.current?.showModal()}
              className={cx("flex min-h-15 w-full flex-col items-center justify-center gap-0.5 text-xs", inMore ? "font-semibold text-forest" : "text-ink-soft")}
            >
              <Icon name="more" />
              More
            </button>
          </li>
        </ul>
      </nav>

      <dialog
        ref={sheet}
        aria-label="All pages"
        onClick={(event) => {
          if (event.target === sheet.current) sheet.current?.close();
        }}
        className="m-0 mt-auto w-full max-w-none rounded-t-lg bg-paper p-0 text-ink backdrop:bg-ink/35 open:block lg:hidden"
      >
        <div className="mx-auto max-w-xl px-5 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between">
            <p className="type-subheading">All pages</p>
            <button type="button" onClick={() => sheet.current?.close()} className="min-h-11 px-2 text-sm text-forest underline underline-offset-4">
              Close
            </button>
          </div>
          {NAV_GROUPS.map((group, i) => (
            <ul key={i} className="border-t border-line py-2">
              {group.map((item) => {
                const current = isCurrent(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={current ? "page" : undefined}
                      onClick={() => sheet.current?.close()}
                      className={cx("flex min-h-12 items-center justify-between", current && "font-semibold text-forest")}
                    >
                      {item.label}
                      {current && <span className="size-2 rounded-full bg-forest" aria-hidden="true" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          ))}
        </div>
      </dialog>
    </>
  );
}
