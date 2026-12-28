export interface NavItem {
  href: string;
  label: string;
  /** Short label for the phone tab bar. */
  short?: string;
}

/** Grouped by how often they are opened: daily, practice, evidence, you. */
export const NAV_GROUPS: NavItem[][] = [
  [
    { href: "/today", label: "Today" },
    { href: "/body", label: "Body" },
    { href: "/roadmap", label: "Journey" },
  ],
  [
    { href: "/training", label: "Training" },
    { href: "/nutrition", label: "Nutrition", short: "Food" },
    { href: "/nutrition/lab", label: "Food lab" },
    { href: "/recovery", label: "Recovery" },
    { href: "/health", label: "Health" },
  ],
  [
    { href: "/food-science", label: "Food science" },
    { href: "/supplements", label: "Supplements" },
    { href: "/research", label: "Research lab" },
  ],
  [{ href: "/profile", label: "Profile" }],
];

export const TAB_HREFS = ["/today", "/body", "/training", "/nutrition"] as const;

export function isCurrent(pathname: string, href: string): boolean {
  if (href === "/today") return pathname === "/today" || pathname === "/week";
  if (href === "/nutrition" && pathname.startsWith("/nutrition/lab")) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}
