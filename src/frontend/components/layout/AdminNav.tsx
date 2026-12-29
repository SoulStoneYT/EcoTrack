"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ADMIN_LINKS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/water-bodies", label: "Water bodies" },
  { href: "/admin/devices", label: "Devices" },
  { href: "/admin/queues", label: "Review queues" },
  { href: "/admin/broadcasts", label: "Broadcasts" },
  { href: "/admin/ingestion", label: "Ingestion" },
  { href: "/admin/analytics", label: "User analytics" },
  { href: "/admin/users", label: "Users & roles" },
  { href: "/admin/audit-log", label: "Audit log" },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <div className="border-b border-border-default bg-bg-surface">
      <nav
        aria-label="Admin navigation"
        className="mx-auto flex max-w-[1280px] items-center gap-2 overflow-x-auto px-4 py-2 md:px-6 md:py-3 xl:px-20"
      >
        <span className="mr-2 shrink-0 text-xs font-semibold uppercase tracking-[0.5px] text-text-secondary">
          EcoTrack Admin
        </span>
        {ADMIN_LINKS.map((link) => {
          const active = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={[
                "inline-flex min-h-[44px] shrink-0 items-center rounded-lg px-3 py-1.5 text-sm font-medium transition-colors md:min-h-0",
                active
                  ? "bg-bg-brand text-text-on-brand"
                  : "text-text-secondary hover:bg-bg-subtle hover:text-text-primary",
              ].join(" ")}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
