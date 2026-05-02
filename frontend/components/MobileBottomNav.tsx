"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Bell, BarChart3, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUser } from "@clerk/nextjs";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { isSignedIn, isLoaded } = useUser();

  // Only show on mobile and when user is signed in
  if (!isLoaded || !isSignedIn) {
    return null;
  }

  const navItems = [
    { href: "/farms", label: "Farms", icon: Home },
    { href: "/alerts", label: "Alerts", icon: Bell },
    { href: "/insights", label: "Insights", icon: BarChart3 },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-t md:hidden safe-area-inset-bottom">
      <div className="flex items-center justify-around h-16 px-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
          
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 flex-1 h-full min-h-[44px] rounded-lg transition-colors",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className={cn("h-5 w-5", isActive && "scale-110")} />
              <span className="text-xs font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

