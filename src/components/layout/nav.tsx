"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconDashboard,
  IconFileText,
  IconReceipt,
  IconSettings,
  IconUsers,
} from "@/components/icons";
import { cn } from "@/lib/format";

export const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", shortLabel: "Beranda", icon: IconDashboard },
  { href: "/transactions", label: "Kasbon", shortLabel: "Kasbon", icon: IconReceipt },
  { href: "/customers", label: "Pelanggan", shortLabel: "Pelanggan", icon: IconUsers },
  { href: "/invoices", label: "Invoice", shortLabel: "Invoice", icon: IconFileText },
  { href: "/settings", label: "Pengaturan", shortLabel: "Atur", icon: IconSettings },
] as const;

export function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Navigasi utama" className="space-y-1">
      {NAV_ITEMS.map((item) => {
        const active = isActivePath(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-teal-50 text-teal-800 ring-1 ring-teal-100"
                : "text-stone-600 hover:bg-stone-100 hover:text-stone-900",
            )}
          >
            <Icon className={cn("h-[18px] w-[18px]", active ? "text-teal-700" : "text-stone-400")} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Navigasi utama mobile"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5">
        {NAV_ITEMS.map((item) => {
          const active = isActivePath(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-semibold transition-colors",
                active ? "text-teal-700" : "text-stone-500 hover:text-stone-800",
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-10 items-center justify-center rounded-full",
                  active ? "bg-teal-50" : "",
                )}
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>
              {item.shortLabel}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
