"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { useTranslation } from "@/lib/hooks/use-translation";

interface NavigationProps {
  className?: string;
}

export function Navigation({ className }: NavigationProps) {
  const pathname = usePathname();
  const user = useStore((state) => state.user);
  const { t } = useTranslation();

  const navItems = [
    { href: "/farms", label: t("farms.myFarms") },
    { href: "/alerts", label: t("alerts.title") },
    { href: "/insights", label: t("insights.title") },
    { href: "/resources", label: t("resources.title") || "Help" },
  ];

  if (!user) {
    return null;
  }

  return (
    <nav className={cn("items-center gap-6", className)}>
      {navItems.map((item) => {
        const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "text-sm font-medium transition-colors hover:text-primary",
              isActive ? "text-primary" : "text-muted-foreground"
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
